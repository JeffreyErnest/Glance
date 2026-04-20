import { parseModelJson, validateAndNormalizeAuditResult, type ValidatedAudit } from './validate';

const OLLAMA_URL = process.env.OLLAMA_URL || 'http://localhost:11434/api/generate';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'gemma4:e2b';
const OLLAMA_TIMEOUT_MS = 120_000; // 120 seconds for model load + generation

/**
 * Serial execution queue for Ollama.
 * Prevents multiple local generations from running in parallel and overwhelming the RAM.
 */
let ollamaQueue: Promise<any> = Promise.resolve();

/**
 * Build a high-quality prompt with few-shot examples and WCAG 2.1 instructions.
 * This "patterns" the small local model to output professional-grade remediation.
 */
function buildCompactPrompt(pageUrl: string, axeContextJson: string): string {
  let truncatedAxeData = '';
  try {
    const raw = JSON.parse(axeContextJson);
    const summary = (raw.violations || []).map((v: any) => {
      const nodes = (v.nodes || []).map((n: any) => `  - Snippet: ${n.html}\n    Path: ${n.target.join(' > ')}\n    Issue: ${n.failureSummary}`).join('\n');
      return `Violation: ${v.help} (Impact: ${v.impact})\n${nodes}`;
    }).join('\n\n');
    truncatedAxeData = summary.slice(0, 6000);
  } catch {
    truncatedAxeData = axeContextJson.slice(0, 3000);
  }

  const examples = `
Example 1:
Input: Missing alt text on <img src="logo.png">
Output: {"title":"Missing Image Description","severity":"medium","whyItMatters":"Users who rely on screen readers will not know the purpose of this image.","suggestedFix":"Add an 'alt' attribute, e.g., alt='Company Logo'.","htmlSnippet":"<img src='logo.png'>","locationHint":".header > img"}

Example 2:
Input: Low contrast on <button class="btn-cancel">Cancel</button> (Ratio: 2.1)
Output: {"title":"Insufficient Color Contrast","severity":"high","whyItMatters":"Users with low vision may find this text unreadable against the background.","suggestedFix":"Change the text color or background color to achieve a contrast ratio of at least 4.5:1.","htmlSnippet":"<button class='btn-cancel'>Cancel</button>","locationHint":".footer > .btn-cancel"}
`;

  return `You are a professional accessibility auditor for ${pageUrl}. 
Analyze the top 15 most critical violations below. Follow the patterns shown in the examples. 
Be concise. Use WCAG 2.1 Level AA standards.

${examples}

Return ONLY a JSON object in this format:
{"issues":[{"title":"...","severity":"high|medium|low","whyItMatters":"...","suggestedFix":"...","htmlSnippet":"...","locationHint":"..."}]}

Violations to fix (prioritize top 15):
${truncatedAxeData}`;
}

export async function runAccessibilityAuditWithOllama(options: {
  pageUrl: string;
  axeContextJson: string;
  passesCount: number;
}): Promise<ValidatedAudit> {
  // We wrap the entire fetch logic in a promise that waits for the previous one to finish.
  // This forces sequential execution for local models.
  const result = await (ollamaQueue = ollamaQueue.then(() => executeOllamaRequest(options)).catch(() => executeOllamaRequest(options)));
  return result;
}

async function executeOllamaRequest(options: {
  pageUrl: string;
  axeContextJson: string;
  passesCount: number;
}): Promise<ValidatedAudit> {
  const { pageUrl, axeContextJson, passesCount } = options;

  console.log(`[Ollama] Requesting local fallback using model: ${OLLAMA_MODEL}`);

  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), OLLAMA_TIMEOUT_MS);

    const response = await fetch(OLLAMA_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt: buildCompactPrompt(pageUrl, axeContextJson),
        stream: false,
        format: 'json',
        options: {
          temperature: 0.1,
          num_ctx: 8192,
          num_predict: 4096, // Increased to prevent mid-JSON cutoff
        },
      }),
    });

    clearTimeout(timeout);

    if (!response.ok) {
      throw new Error(`Ollama API error: ${response.status} ${response.statusText}`);
    }

    const result = await response.json() as { response: string };
    console.log(`[Ollama] Got response (${result.response.length} chars)`);
    const data = parseModelJson(result.response);

    return validateAndNormalizeAuditResult(
      data,
      pageUrl,
      'Local Gemma 4 Fallback (Ollama)',
      passesCount
    );
  } catch (error: unknown) {
    if (error instanceof Error && error.name === 'AbortError') {
      console.error(`[Ollama] Request timed out after ${OLLAMA_TIMEOUT_MS / 1000}s`);
      throw new Error('Ollama timed out — model may be too slow on this hardware.');
    }
    console.error('[Ollama] Local generation failed:', error);
    throw error;
  }
}
