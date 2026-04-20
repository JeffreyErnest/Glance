import { GoogleGenerativeAI } from '@google/generative-ai';
import { ZodError } from 'zod';
import type { TextChunk } from './chunk';
import {
  buildUserPromptForChunk,
  getSystemInstruction,
} from './prompt';
import {
  parseModelJson,
  validateAndNormalizeAuditResult,
  type ValidatedAudit,
} from './validate';
import { mergeAuditIssues } from './merge';
import { summarizeIssues, type AuditIssue, type AuditResult } from '@glance/shared';
import { runAccessibilityAuditWithOllama } from './ollamaProvider';
import { randomUUID } from 'crypto';

/**
 * Fallback chain uses current stable IDs. Avoid gemini-1.5-* and *-latest
 * aliases that often 404 on v1beta as Google deprecates names.
 * Override with GEMINI_MODEL (e.g. gemini-2.5-flash).
 */
function defaultModelOrder(): string[] {
  const raw = [
    process.env.GEMINI_MODEL,
    'gemini-2.5-flash',
    'gemini-2.5-flash-lite',
    'gemini-2.0-flash',
    'gemini-1.5-flash',
    'gemini-flash-latest',
    'gemini-2.5-pro',
    'gemini-2.0-pro-exp',
  ].filter(Boolean) as string[];
  return [...new Set(raw)];
}

function httpStatus(e: unknown): number | undefined {
  if (e && typeof e === 'object' && 'status' in e) {
    const s = (e as { status?: number }).status;
    return typeof s === 'number' ? s : undefined;
  }
  return undefined;
}

function isJsonOrSchemaError(e: unknown, message: string): boolean {
  if (e instanceof ZodError) return true;
  if (e instanceof SyntaxError) return true;
  return /unexpected token|json\.parse|invalid json/i.test(message);
}

export async function runAccessibilityAuditWithGemini(options: {
  apiKey: string;
  pageUrl: string;
  chunks: TextChunk[];
  truncationNotes: string[];
  axeContextJson: string;
  passesCount?: number;
  model?: string;
}): Promise<ValidatedAudit> {
  const { apiKey, pageUrl, chunks, truncationNotes, axeContextJson, passesCount = 0 } = options;
  const genAI = new GoogleGenerativeAI(apiKey);
  const systemInstruction = getSystemInstruction();
  const base = defaultModelOrder();
  const modelsToTry = options.model
    ? [options.model, ...base.filter((m) => m !== options.model)]
    : base;

  try {
    if (chunks.length === 1) {
      return await callModelWithRetries(
        genAI,
        modelsToTry,
        systemInstruction,
        buildUserPromptForChunk(
          chunks[0],
          pageUrl,
          truncationNotes,
          axeContextJson
        ),
        pageUrl,
        truncationNotes.join(' '),
        passesCount,
        axeContextJson
      );
    }

    // Process all chunks with a tiny stagger to avoid RPM limits.
    const perChunk = await Promise.all(
      chunks.map(async (chunk, index) => {
        // Stagger the start of each chunk to avoid slamming the API rate limit
        if (index > 0) await new Promise((r) => setTimeout(r, index * 600));

        const userPrompt = buildUserPromptForChunk(
          chunk,
          pageUrl,
          [...truncationNotes, 'Only report issues evidenced in this chunk.'],
          axeContextJson
        );
        return callModelWithRetries(
          genAI,
          modelsToTry,
          systemInstruction,
          userPrompt,
          pageUrl,
          '',
          0, // Per-chunk passes don't aggregate cleanly here; aggregated below
          axeContextJson
        );
      })
    );

    const mergedIssues = mergeAuditIssues(perChunk.map((p) => p.issues));
    const captureNotes = [
      truncationNotes.join(' '),
      'Merged results from multiple page chunks; duplicates removed by title+location.',
    ]
      .filter(Boolean)
      .join(' ');
    const summary = summarizeIssues(mergedIssues, captureNotes, passesCount);
    return { issues: mergedIssues, summary };
  } catch (error: unknown) {
    console.warn('[LLM] Cloud and local LLM options exhausted. Falling back to Technical Mode (Axe).');
    
    // FINAL FALLBACK: Technical Mode (Axe only)
    // If we are here, Gemini failed AND potentially Ollama or a major infra issue.
    // We parse the axeContextJson to return basic issues.
    try {
      const axeData = JSON.parse(axeContextJson);
      const rawIssues: AuditIssue[] = (axeData.violations || []).map((v: any) => ({
        id: randomUUID(),
        title: v.help || v.id,
        severity: v.impact === 'critical' || v.impact === 'serious' ? 'high' : v.impact === 'moderate' ? 'medium' : 'low',
        whyItMatters: v.description || '',
        htmlSnippet: v.nodes?.[0]?.html || '',
        suggestedFix: v.nodes?.[0]?.failureSummary || 'Consult WCAG guidelines for this violation.',
        locationHint: v.nodes?.[0]?.target?.join(' > ') || '',
        axeRuleId: v.id,
        notes: 'Generated via Technical Fallback (Axe-core) as AI was unavailable.',
      }));

      return {
        issues: rawIssues,
        summary: summarizeIssues(rawIssues, 'Technical Mode (Axe Only) - AI Remediation Unavailable', passesCount)
      };
    } catch {
      throw error; // If even axe parsing fails, something is very wrong.
    }
  }
}

async function callModelWithRetries(
  genAI: GoogleGenerativeAI,
  modelNames: string[],
  systemInstruction: string,
  userPrompt: string,
  pageUrl: string,
  captureNotesForMerge: string,
  passesCount: number = 0,
  axeContextJson: string = '{}'
): Promise<ValidatedAudit> {
  let lastError: Error | null = null;
  const jsonFixPrefix =
    'Your previous reply was invalid JSON or did not match the schema. Reply with ONLY valid JSON (no markdown fences).\n\n';

  for (const modelName of modelNames) {
    let followUpJsonFix = false;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const model = genAI.getGenerativeModel({
          model: modelName,
          systemInstruction,
          generationConfig: {
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        });

        const prompt =
          followUpJsonFix && attempt > 0
            ? jsonFixPrefix + userPrompt
            : userPrompt;

        const result = await model.generateContent(prompt);
        const text = result.response.text();
        const data = parseModelJson(text);
        return validateAndNormalizeAuditResult(
          data,
          pageUrl,
          captureNotesForMerge || undefined,
          passesCount
        );
      } catch (e: unknown) {
        lastError = e instanceof Error ? e : new Error(String(e));
        const status = httpStatus(e);

        console.warn(
          `Gemini ${modelName} attempt ${attempt + 1} failed:`,
          lastError.message
        );

        // Wrong model id or overloaded / rate-limited: try next model immediately.
        if (status === 404 || status === 429 || status === 503) {
          console.warn(
            `Gemini ${modelName}: HTTP ${status} — switching to next model in fallback list.`
          );
          break;
        }

        if (attempt === 0 && isJsonOrSchemaError(e, lastError.message)) {
          followUpJsonFix = true;
          continue;
        }

        if (attempt === 0) {
          continue;
        }

        break;
      }
    }
  }

  // GEMINI FAILED OR QUOTA EXCEEDED -> TRY LOCAL OLLAMA
  try {
    console.log('[LLM] Attempting local fallback via Ollama (Gemma 4)...');
    return await runAccessibilityAuditWithOllama({
      pageUrl,
      axeContextJson,
      passesCount
    });
  } catch (ollamaError) {
    console.error('[LLM] Local Ollama fallback also failed.', ollamaError);
    throw lastError || new Error('All audit models (Gemini + local Gemma 4) failed.');
  }
}
