import { describe, it, expect } from 'vitest';
import { stripJsonFences, validateAndNormalizeAuditResult } from './validate';

describe('stripJsonFences', () => {
  it('removes json code fence', () => {
    const raw = '```json\n{"issues":[]}\n```';
    expect(stripJsonFences(raw)).toBe('{"issues":[]}');
  });

  it('trims plain json', () => {
    expect(stripJsonFences('  {"a":1}  ')).toBe('{"a":1}');
  });
});

describe('validateAndNormalizeAuditResult', () => {
  it('assigns ids, merges notes, and recomputes severity counts', () => {
    const validated = validateAndNormalizeAuditResult(
      {
        summary: { notes: 'Model note.' },
        issues: [
          {
            title: 'Missing main landmark',
            severity: 'high',
            whyItMatters: 'Users need a main skip target.',
            whoIsAffected: ['Screen reader users'],
            htmlSnippet: '<div>',
            locationHint: 'body',
            suggestedFix: 'Add <main>.',
            notes: '',
          },
          {
            id: 'preset-id',
            title: 'Low contrast',
            severity: 'low',
            whyItMatters: 'Hard to read.',
            whoIsAffected: ['Low-vision users'],
            htmlSnippet: '',
            locationHint: '.hero',
            suggestedFix: 'Darken text.',
            notes: 'Approximate from CSS only.',
          },
        ],
      },
      'https://example.com',
      'HTML truncated.'
    );

    expect(validated.issues).toHaveLength(2);
    expect(validated.issues[0].id).toBeTruthy();
    expect(validated.issues[1].id).toBe('preset-id');
    expect(validated.summary.totalIssues).toBe(2);
    expect(validated.summary.highSeverityCount).toBe(1);
    expect(validated.summary.lowSeverityCount).toBe(1);
    expect(validated.summary.mediumSeverityCount).toBe(0);
    expect(validated.summary.notes).toContain('HTML truncated.');
    expect(validated.summary.notes).toContain('Model note.');
  });

  it('defaults missing issues array to empty', () => {
    const validated = validateAndNormalizeAuditResult({}, 'https://x.com');
    expect(validated.issues).toHaveLength(0);
    expect(validated.summary.totalIssues).toBe(0);
  });
});
