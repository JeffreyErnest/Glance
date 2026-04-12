import { describe, it, expect } from 'vitest';
import { chunkText, buildAuditPayload } from './chunk';
import type { JsHints } from './capture';

const minimalHints: JsHints = {
  elementsWithOnclick: 0,
  elementsWithOnclickSampleSelectors: [],
  elementsWithOnkeydown: 0,
  roleButtonWithoutKeyboardSample: [],
  tabindexPositiveCount: 0,
  tabindexPositiveSample: [],
};

describe('chunkText', () => {
  it('returns one chunk when under limit', () => {
    const chunks = chunkText('hello', 100, 'https://example.com');
    expect(chunks).toHaveLength(1);
    expect(chunks[0].chunkIndex).toBe(0);
    expect(chunks[0].totalChunks).toBe(1);
    expect(chunks[0].content).toContain('pageUrl=https://example.com');
    expect(chunks[0].content).toContain('hello');
  });

  it('splits into multiple chunks with stable indices', () => {
    const payload = 'abcdefghij';
    const chunks = chunkText(payload, 4, 'https://x.test');
    expect(chunks.length).toBeGreaterThanOrEqual(3);
    expect(chunks[0].totalChunks).toBe(chunks.length);
    chunks.forEach((c, i) => {
      expect(c.chunkIndex).toBe(i);
      expect(c.content).toContain('pageUrl=https://x.test');
    });
  });
});

describe('buildAuditPayload', () => {
  it('includes html, css, and js hints sections', () => {
    const text = buildAuditPayload({
      html: '<body></body>',
      htmlTruncated: false,
      cssText: 'a { color: red; }',
      cssTruncated: false,
      cssBlockedHrefs: [],
      jsHints: minimalHints,
    });
    expect(text).toContain('## HTML');
    expect(text).toContain('<body></body>');
    expect(text).toContain('## CSS');
    expect(text).toContain('color: red');
    expect(text).toContain('## JS / keyboard hints');
    expect(text).toContain('"elementsWithOnclick"');
  });

  it('notes truncation and blocked stylesheets in limitations', () => {
    const text = buildAuditPayload({
      html: 'x',
      htmlTruncated: true,
      cssText: '',
      cssTruncated: true,
      cssBlockedHrefs: ['https://cdn.example.com/s.css'],
      jsHints: minimalHints,
    });
    expect(text).toContain('HTML was truncated');
    expect(text).toContain('CSS rules were truncated');
    expect(text).toContain('https://cdn.example.com/s.css');
  });
});
