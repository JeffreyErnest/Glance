import type { JsHints } from './capture';

/**
 * Split a large payload into ordered chunks for multi-pass LLM analysis.
 * Pure function for straightforward unit testing.
 */
export interface TextChunk {
  chunkIndex: number;
  totalChunks: number;
  content: string;
}

export function chunkText(
  text: string,
  maxChunkLength: number,
  pageUrl: string
): TextChunk[] {
  const header = `[pageUrl=${pageUrl}]\n`;
  const withHeader = (body: string) => header + body;

  if (maxChunkLength <= 0) {
    return [{ chunkIndex: 0, totalChunks: 1, content: withHeader(text) }];
  }
  if (text.length <= maxChunkLength) {
    return [{ chunkIndex: 0, totalChunks: 1, content: withHeader(text) }];
  }

  const chunks: string[] = [];
  for (let i = 0; i < text.length; i += maxChunkLength) {
    chunks.push(text.slice(i, i + maxChunkLength));
  }

  return chunks.map((content, idx) => ({
    chunkIndex: idx,
    totalChunks: chunks.length,
    content: withHeader(content),
  }));
}

/** Build one prompt payload string from HTML + CSS + JSON hints */
export function buildAuditPayload(capture: {
  html: string;
  htmlTruncated: boolean;
  cssText: string;
  cssTruncated: boolean;
  cssBlockedHrefs: string[];
  jsHints: JsHints;
}): string {
  const flags: string[] = [];
  if (capture.htmlTruncated) flags.push('HTML was truncated for size limits.');
  if (capture.cssTruncated) flags.push('CSS rules were truncated.');
  if (capture.cssBlockedHrefs.length > 0) {
    flags.push(
      `Some stylesheets were not readable (CORS or security); hrefs: ${capture.cssBlockedHrefs.slice(0, 20).join(', ')}`
    );
  }

  const parts = [
    '## Limitations',
    flags.length ? flags.join(' ') : 'Full HTML/CSS snapshot as captured (subject to browser security).',
    '',
    '## HTML',
    capture.html,
    '',
    '## CSS (same-origin rules only, best-effort)',
    capture.cssText || '(none extracted)',
    '',
    '## JS / keyboard hints (not a full script dump)',
    JSON.stringify(capture.jsHints, null, 2),
  ];
  return parts.join('\n');
}
