import { z } from 'zod';
import type { AuditIssue, AuditResult, AuditSummary } from '@glance/shared';
import { summarizeIssues } from '@glance/shared';
import { randomUUID } from 'crypto';

const severitySchema = z.enum(['high', 'medium', 'low', 'critical', 'moderate']);

/** LLMs often omit optional-looking fields; default empty strings so parsing succeeds. */
const auditIssueSchema = z.object({
  id: z.string().optional(),
  title: z.string(),
  severity: severitySchema,
  whyItMatters: z.string().optional().default(''),
  whoIsAffected: z.array(z.string()).optional().default([]),
  htmlSnippet: z.string().optional().default(''),
  locationHint: z.string().optional().default(''),
  suggestedFix: z.string().optional().default(''),
  notes: z.string().optional().default(''),
  axeRuleId: z.string().optional(),
});

const auditSummarySchema = z.object({
  totalIssues: z.number().optional(),
  highSeverityCount: z.number().optional(),
  mediumSeverityCount: z.number().optional(),
  lowSeverityCount: z.number().optional(),
  notes: z.string().optional(),
});

const auditResultSchema = z.object({
  summary: auditSummarySchema.optional(),
  issues: z.array(auditIssueSchema).default([]),
});

export function stripJsonFences(raw: string): string {
  let s = raw.trim();
  
  // 1. Strip <|think|>...<|think|> or similar reasoning blocks if they exist
  s = s.replace(/<\|think\|>[\s\S]*?<\/\|think\|>/gi, '').trim();
  
  // 2. Strip standard markdown code fences
  if (s.includes('```')) {
    s = s.replace(/^```(?:json)?\s*/im, '');
    s = s.replace(/\s*```\s*$/im, '');
  }

  // 3. Find the first '{' and last '}' to extract the core JSON object.
  const start = s.indexOf('{');
  const end = s.lastIndexOf('}');
  if (start !== -1 && end !== -1 && end > start) {
    s = s.substring(start, end + 1);
  }

  // 4. HYPER-RESILIENT: Remove trailing commas before closing braces/brackets
  // This is the #1 cause of LLM JSON parse errors.
  s = s.replace(/,\s*([\]}])/g, '$1');

  return s.trim();
}

export function parseModelJson(raw: string): unknown {
  const cleaned = stripJsonFences(raw);
  try {
    return JSON.parse(cleaned);
  } catch (e) {
    console.warn('[Validation] Standard parse failed, attempting aggressive repair...');
    try {
      // Final attempt: sometimes local models produce non-escaped newlines in strings
      const repaired = cleaned.replace(/\n/g, '\\n').replace(/\r/g, '\\r');
      return JSON.parse(repaired);
    } catch {
      console.error('[Validation] Failed to parse JSON from LLM output. Raw snippet:', raw.slice(0, 500));
      console.error('[Validation] Cleaned snippet:', cleaned.slice(0, 500));
      throw e;
    }
  }
}

export interface ValidatedAudit {
  issues: AuditIssue[];
  summary: AuditSummary;
}

/**
 * Validates LLM output shape and normalizes IDs + summary counts from actual issues.
 */
export function validateAndNormalizeAuditResult(
  data: unknown,
  url: string,
  captureNotes?: string,
  passesCount: number = 0
): ValidatedAudit {
  // Robustness: If model returns the array directly instead of { issues: [...] }
  const normalizedData = Array.isArray(data) ? { issues: data } : data;
  const parsed = auditResultSchema.parse(normalizedData);
  const issues: AuditIssue[] = parsed.issues.map((row) => {
    // Map non-standard model severities to standard ones
    let severity: AuditIssue['severity'] = 'low';
    if (row.severity === 'high' || row.severity === 'critical') severity = 'high';
    else if (row.severity === 'medium' || row.severity === 'moderate') severity = 'medium';
    else severity = 'low';

    return {
      id: row.id?.trim() || randomUUID(),
      title: row.title,
      severity,
      whyItMatters: row.whyItMatters,
      whoIsAffected: row.whoIsAffected,
      htmlSnippet: row.htmlSnippet,
      locationHint: row.locationHint,
      suggestedFix: row.suggestedFix,
      notes: row.notes,
      ...(row.axeRuleId?.trim()
        ? { axeRuleId: row.axeRuleId.trim() }
        : {}),
    };
  });

  const modelNotes = parsed.summary?.notes?.trim() || '';
  const combinedNotes = [captureNotes, modelNotes].filter(Boolean).join(' ').trim();
  const summary = summarizeIssues(issues, combinedNotes || undefined, passesCount);

  return { issues, summary };
}

export function buildAuditResult(
  url: string,
  validated: ValidatedAudit,
  error?: string
): AuditResult {
  return {
    url,
    summary: validated.summary,
    issues: validated.issues,
    ...(error ? { error } : {}),
  };
}

export { auditResultSchema };
