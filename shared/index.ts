export type Priority = 'High' | 'Medium' | 'Low';

export interface AuditNode {
  html: string;
  target: any;
  failureSummary?: string;
}

export interface AuditIssue {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  suggestion: string;
  html: string; // Keep first node for quick preview
  target: any;  // Keep first node for quick preview
  score: number;
  level: string;
  nodesCount: number;
  nodes: AuditNode[];
  aiExplanation?: {
    whyItMatters: string;
    whoIsAffected: string;
    howToFix: string;
  };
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

export function calculatePriority(score: number): Priority {
  if (score >= 10) return 'High';
  if (score >= 4) return 'Medium';
  return 'Low';
}

export function calculateScore(
  impact: string | null,
  tags: string[],
  occurrenceCount: number
): { score: number; level: string } {
  // Map impact: critical = 4, serious = 3, moderate = 2, minor = 1
  const impactMap: Record<string, number> = {
    critical: 4,
    serious: 3,
    moderate: 2,
    minor: 1,
  };
  const impactScore = impactMap[impact || 'minor'] || 1;

  // Map WCAG level: A = 3, AA = 2, AAA = 1
  let level = 'N/A';
  let levelScore = 1;
  if (tags.includes('wcag2a') || tags.includes('wcag21a')) {
    level = 'A';
    levelScore = 3;
  } else if (tags.includes('wcag2aa') || tags.includes('wcag21aa')) {
    level = 'AA';
    levelScore = 2;
  } else if (tags.includes('wcag2aaa')) {
    level = 'AAA';
    levelScore = 1;
  }

  // Score = impact_score × level_score × log(1 + occurrence_count)
  const score = impactScore * levelScore * Math.log1p(occurrenceCount);

  return { score: Number(score.toFixed(2)), level };
}
