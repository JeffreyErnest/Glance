import type { AxeResults } from 'axe-core';

function targetString(target: unknown): string {
  if (Array.isArray(target)) return target.map(String).join(' > ');
  return target != null ? String(target) : '';
}

/**
 * Rich axe JSON for the LLM: full violation context so the model can write the
 * entire report (not raw axe rows returned to the client).
 */
export function buildAxeContextForPrompt(
  results: AxeResults,
  options?: {
    maxViolations?: number;
    maxNodesPerViolation?: number;
    maxHtmlChars?: number;
  }
): string {
  const maxV = options?.maxViolations ?? 45;
  const maxN = options?.maxNodesPerViolation ?? 4;
  const maxH = options?.maxHtmlChars ?? 450;

  const slice = results.violations.slice(0, maxV);
  const violations = slice.map((v) => ({
    id: v.id,
    impact: v.impact,
    tags: v.tags,
    help: v.help,
    description: v.description,
    nodes: v.nodes.slice(0, maxN).map((n) => ({
      target: Array.isArray(n.target)
        ? n.target.map(String)
        : n.target != null
          ? [String(n.target)]
          : [],
      html: (n.html ?? '').slice(0, maxH),
      failureSummary: n.failureSummary ?? '',
    })),
    totalNodes: v.nodes.length,
  }));

  return JSON.stringify({
    violations,
    totalViolationCount: results.violations.length,
    includedViolationCount: violations.length,
    truncatedViolations: results.violations.length > maxV,
  });
}
