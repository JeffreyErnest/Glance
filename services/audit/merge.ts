import type { AuditIssue } from '@glance/shared';
import { randomUUID } from 'crypto';

function normalizeKey(title: string, locationHint: string): string {
  return `${title.trim().toLowerCase()}|${locationHint.trim().toLowerCase()}`;
}

function titlesLikelyDuplicate(axeTitle: string, aiTitle: string): boolean {
  const a = axeTitle.trim().toLowerCase();
  const b = aiTitle.trim().toLowerCase();
  if (a === b) return true;
  const minLen = 12;
  if (a.length >= minLen && b.length >= minLen) {
    if (a.includes(b.slice(0, minLen)) || b.includes(a.slice(0, minLen)))
      return true;
  }
  return false;
}

/**
 * Axe rows are the baseline; append AI-only findings that do not duplicate axe.
 */
export function mergeAxeAndAiIssues(
  axeIssues: AuditIssue[],
  aiIssues: AuditIssue[]
): AuditIssue[] {
  const keys = new Set<string>();
  const titleOnly = new Set<string>();

  const out: AuditIssue[] = axeIssues.map((issue) => {
    keys.add(normalizeKey(issue.title, issue.locationHint));
    titleOnly.add(issue.title.trim().toLowerCase());
    return {
      ...issue,
      id: issue.id?.trim() || randomUUID(),
      source: 'axe' as const,
    };
  });

  for (const issue of aiIssues) {
    const key = normalizeKey(issue.title, issue.locationHint);
    const t = issue.title.trim().toLowerCase();
    if (keys.has(key) || titleOnly.has(t)) continue;

    let duplicate = false;
    for (const ax of axeIssues) {
      if (titlesLikelyDuplicate(ax.title, issue.title)) {
        duplicate = true;
        break;
      }
    }
    if (duplicate) continue;

    keys.add(key);
    titleOnly.add(t);
    out.push({
      ...issue,
      id: issue.id?.trim() || randomUUID(),
      source: 'ai',
    });
  }

  return out;
}

/**
 * Dedupe issues from multiple chunk runs; keeps first occurrence; ensures every issue has an id.
 */
export function mergeAuditIssues(issueLists: AuditIssue[][]): AuditIssue[] {
  const seen = new Set<string>();
  const out: AuditIssue[] = [];

  for (const list of issueLists) {
    for (const issue of list) {
      const key = normalizeKey(issue.title, issue.locationHint);
      if (seen.has(key)) continue;
      seen.add(key);
      out.push({
        ...issue,
        id: issue.id?.trim() || randomUUID(),
      });
    }
  }

  return out;
}
