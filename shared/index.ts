export type Priority = 'High' | 'Medium' | 'Low';

export interface AuditIssue {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  suggestion: string;
  html: string;
  target: any;
}

export interface AuditResult {
  url: string;
  issues: AuditIssue[];
  error?: string;
  metrics: {
    totalIssues: number;
    high: number;
    medium: number;
    low: number;
  };
}

export function calculatePriority(impact?: 'minor' | 'moderate' | 'serious' | 'critical' | null): Priority {
  if (impact === 'critical') return 'High';
  if (impact === 'serious') return 'Medium';
  return 'Low';
}
