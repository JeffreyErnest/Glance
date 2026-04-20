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
  if (s.startsWith('```')) {
    s = s.replace(/^```(?:json)?\s*/i, '');
    s = s.replace(/\s*```\s*$/i, '');
  }
  return s.trim();
}

export function parseModelJson(raw: string): unknown {
  const cleaned = stripJsonFences(raw);
  return JSON.parse(cleaned);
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
  captureNotes?: string
): ValidatedAudit {
  const parsed = auditResultSchema.parse(data);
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
  const summary = summarizeIssues(issues, combinedNotes || undefined);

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
