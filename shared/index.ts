export type Severity = 'high' | 'medium' | 'low';

export type IssueSource = 'axe' | 'ai' | 'both';

export interface AuditIssue {
  id: string;
  title: string;
  severity: Severity;
  whyItMatters: string;
  whoIsAffected: string[];
  htmlSnippet: string;
  locationHint: string;
  suggestedFix: string;
  notes: string;
  /** How this row was produced (hybrid audit). */
  source?: IssueSource;
  /** Present when source includes axe (dequelabs rule id). */
  axeRuleId?: string;
}

export interface AuditSummary {
  totalIssues: number;
  highSeverityCount: number;
  mediumSeverityCount: number;
  lowSeverityCount: number;
  passesCount: number;
  notes: string;
}

export interface AuditResult {
  url: string;
  summary: AuditSummary;
  issues: AuditIssue[];
  error?: string;
}

export function summarizeIssues(
  issues: AuditIssue[],
  extraNotes?: string,
  passesCount: number = 0
): AuditSummary {
  const highSeverityCount = issues.filter((i) => i.severity === 'high').length;
  const mediumSeverityCount = issues.filter((i) => i.severity === 'medium').length;
  const lowSeverityCount = issues.filter((i) => i.severity === 'low').length;
  const parts = [extraNotes].filter(Boolean) as string[];
  return {
    totalIssues: issues.length,
    highSeverityCount,
    mediumSeverityCount,
    lowSeverityCount,
    passesCount,
    notes: parts.join(' ').trim(),
  };
}
