import { describe, it, expect } from 'vitest';
import { mergeAxeAndAiIssues, mergeAuditIssues } from './merge';
import type { AuditIssue } from '@glance/shared';

function issue(partial: Partial<AuditIssue> & Pick<AuditIssue, 'title'>): AuditIssue {
  const {
    title,
    severity = 'medium',
    whyItMatters = '',
    whoIsAffected = ['Users'],
    htmlSnippet = '',
    locationHint = '',
    suggestedFix = '',
    notes = '',
    id = 'id',
    ...rest
  } = partial;
  return {
    id,
    title,
    severity,
    whyItMatters,
    whoIsAffected,
    htmlSnippet,
    locationHint,
    suggestedFix,
    notes,
    ...rest,
  };
}

describe('mergeAxeAndAiIssues', () => {
  it('keeps all axe issues and tags source axe', () => {
    const axe = [
      issue({
        id: 'axe-a',
        title: 'Images must have alternative text',
        locationHint: 'img.hero',
        source: 'axe',
        axeRuleId: 'image-alt',
      }),
    ];
    const merged = mergeAxeAndAiIssues(axe, []);
    expect(merged).toHaveLength(1);
    expect(merged[0].source).toBe('axe');
    expect(merged[0].axeRuleId).toBe('image-alt');
  });

  it('drops AI issue that duplicates axe title', () => {
    const axe = [
      issue({
        title: 'Images must have alternative text',
        locationHint: 'img',
      }),
    ];
    const ai = [
      issue({
        title: 'Images must have alternative text',
        locationHint: 'other',
      }),
    ];
    const merged = mergeAxeAndAiIssues(axe, ai);
    expect(merged).toHaveLength(1);
  });

  it('appends AI-only issue with source ai', () => {
    const axe = [issue({ title: 'Axe only', locationHint: 'x' })];
    const ai = [
      issue({
        title: 'Confusing heading order in marketing section',
        locationHint: 'main h3 before h1',
      }),
    ];
    const merged = mergeAxeAndAiIssues(axe, ai);
    expect(merged).toHaveLength(2);
    expect(merged[1].source).toBe('ai');
    expect(merged[1].title).toContain('heading');
  });
});

describe('mergeAuditIssues', () => {
  it('dedupes by title and location', () => {
    const a = issue({ title: 'Same', locationHint: 'here' });
    const merged = mergeAuditIssues([[a], [a]]);
    expect(merged).toHaveLength(1);
  });
});
