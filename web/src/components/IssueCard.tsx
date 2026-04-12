'use client';

import { AuditIssue } from '@glance/shared';

interface IssueCardProps {
  issue: AuditIssue;
}

function severityClass(severity: AuditIssue['severity']): string {
  switch (severity) {
    case 'high':
      return 'high';
    case 'medium':
      return 'medium';
    default:
      return 'low';
  }
}

export function IssueCard({ issue }: IssueCardProps) {
  const sev = severityClass(issue.severity);

  return (
    <article
      className={`issue-row ${sev}`}
      aria-labelledby={`issue-title-${issue.id}`}
    >
      <div className="issue-main">
        <div className="issue-header">
          <div className="issue-title-group">
            <h2 id={`issue-title-${issue.id}`} className="issue-title">
              {issue.title}
            </h2>
            <div className="issue-meta">
              <span className="meta-tag">{issue.locationHint}</span>
              {issue.axeRuleId ? (
                <span className="meta-tag meta-tag-axe" title="Grounded in this axe rule id">
                  Axe: {issue.axeRuleId}
                </span>
              ) : null}
            </div>
          </div>
          <div className="issue-badges">
            <span className={`priority-badge badge-${sev}`}>
              {issue.severity}
            </span>
          </div>
        </div>

        <section className="insight-section" aria-label="Why this matters">
          <span className="insight-label">Why this matters</span>
          <p className="insight-text">{issue.whyItMatters}</p>
        </section>

        <section className="insight-section" aria-label="Who is affected">
          <span className="insight-label">Who is affected</span>
          <ul className="affected-list">
            {issue.whoIsAffected.map((group) => (
              <li key={group}>{group}</li>
            ))}
          </ul>
        </section>

        <div className="suggestion-box">
          <div className="suggestion-label">Suggested fix</div>
          <div className="suggestion-text">{issue.suggestedFix}</div>
        </div>

        {issue.htmlSnippet?.trim() ? (
          <details className="nodes-details">
            <summary className="nodes-summary">HTML snippet</summary>
            <pre className="node-code">
              <code>{issue.htmlSnippet}</code>
            </pre>
          </details>
        ) : null}

        {issue.notes?.trim() ? (
          <p className="issue-notes">
            <span className="insight-label">Notes</span>
            {issue.notes}
          </p>
        ) : null}
      </div>
    </article>
  );
}
