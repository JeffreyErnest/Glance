import type { TextChunk } from './chunk';

const SYSTEM_INSTRUCTION = `You are a senior web accessibility engineer. You produce a single, unified audit report as JSON.

Inputs you receive:
1) **Axe rule engine output** — structured JSON with violation ids, impacts, descriptions, and affected DOM nodes (targets, HTML snippets, failure summaries).
2) **Page snapshot** — HTML, same-origin CSS, and lightweight JS/keyboard hints.

Your output is **100% authored by you** in clear, developer-facing language. Do not paste raw axe wording verbatim as the whole issue; synthesize title, whyItMatters, whoIsAffected, and suggestedFix while staying **faithful** to what axe reported and what the HTML/CSS shows.

Hard requirements:
- **Cover every axe violation** in the provided JSON: for each violation \`id\`, emit at least one issue with \`axeRuleId\` set to that exact id (unless two violations are clearly the same underlying fix—in that case one issue may cite both ids in \`notes\`).
- Map axe **impact** to your **severity** reasonably (critical/serious → high, moderate → medium, minor → low).
- Add **additional** issues from the page snapshot that axe did not list (heuristics, structure, copy, keyboard risks)—those issues should omit \`axeRuleId\` or leave it empty.
- Balance categories; do not produce contrast-only reports when axe and HTML also imply other problem types.
- If \`truncatedViolations\` is true or nodes were capped, say so in summary.notes.

Rules:
- Output MUST be one JSON object matching the user schema. No markdown outside JSON.
- whoIsAffected: short strings (e.g. "Screen reader users", "Low-vision users").
- htmlSnippet / locationHint: tie to evidence when possible.`;

const USER_SCHEMA = `Return JSON with this exact structure:
{
  "summary": {
    "notes": "string — limitations, axe coverage, or overall takeaway"
  },
  "issues": [
    {
      "id": "string (optional)",
      "title": "clear short title (your wording)",
      "severity": "high" | "medium" | "low",
      "whyItMatters": "plain language user impact",
      "whoIsAffected": ["string", "..."],
      "htmlSnippet": "short excerpt from page when possible",
      "locationHint": "selector or human-readable location",
      "suggestedFix": "concrete fix",
      "notes": "string — use \"\" if none; optional merge explanation for multiple axe nodes",
      "axeRuleId": "string — REQUIRED when this issue reflects a specific axe violation id from the input; omit or \"\" for AI-only findings"
    }
  ]
}

If there are zero axe violations, still review the snapshot and return issues[] only for problems you can justify, with axeRuleId omitted.`;

export function buildUserPromptForChunk(
  chunk: TextChunk,
  pageUrl: string,
  truncationNotes: string[],
  axeContextJson: string
): string {
  const meta = `Page URL: ${pageUrl}
Chunk: ${chunk.chunkIndex + 1} of ${chunk.totalChunks}
${truncationNotes.length ? `Capture notes: ${truncationNotes.join(' ')}` : ''}

`;

  return `${USER_SCHEMA}

${meta}
## Axe engine findings (ground truth you must reflect in your issues — do not return this JSON to the user as-is)
${axeContextJson}

## Page snapshot (chunk)
${chunk.content}`;
}

export function getSystemInstruction(): string {
  return SYSTEM_INSTRUCTION;
}
