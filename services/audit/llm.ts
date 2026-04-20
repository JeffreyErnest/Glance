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
import { summarizeIssues } from '@glance/shared';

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
    'gemini-1.5-flash',
    'gemini-flash-latest',
    'gemini-2.0-flash',
    'gemini-1.5-pro',
    'gemini-2.5-pro',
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
  model?: string;
}): Promise<ValidatedAudit> {
  const { apiKey, pageUrl, chunks, truncationNotes, axeContextJson } = options;
  const genAI = new GoogleGenerativeAI(apiKey);
  const systemInstruction = getSystemInstruction();
  const base = defaultModelOrder();
  const modelsToTry = options.model
    ? [options.model, ...base.filter((m) => m !== options.model)]
    : base;

  if (chunks.length === 1) {
    return callModelWithRetries(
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
      truncationNotes.join(' ')
    );
  }

  // Process all chunks in parallel for performance.
  const perChunk = await Promise.all(
    chunks.map(async (chunk) => {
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
        ''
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
  const summary = summarizeIssues(mergedIssues, captureNotes);
  return { issues: mergedIssues, summary };
}

async function callModelWithRetries(
  genAI: GoogleGenerativeAI,
  modelNames: string[],
  systemInstruction: string,
  userPrompt: string,
  pageUrl: string,
  captureNotesForMerge: string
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
          captureNotesForMerge || undefined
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

  throw lastError || new Error('LLM audit failed');
}
