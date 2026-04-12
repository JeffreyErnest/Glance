'use client';

import { useState } from 'react';
import { AuditResult } from '@glance/shared';
import { IssueCard } from '@/components/IssueCard';

/**
 * Same-origin `/api/audit` (proxied by Next → AUDIT_SERVICE_URL) avoids CORS and
 * “NetworkError” when the app is opened via a LAN URL instead of localhost.
 * Set NEXT_PUBLIC_AUDIT_API_URL only if you must call the audit API directly.
 */
function auditEndpoint(): string {
  const direct = process.env.NEXT_PUBLIC_AUDIT_API_URL?.trim();
  if (direct) {
    return `${direct.replace(/\/$/, '')}/api/audit`;
  }
  return '/api/audit';
}

/** Next’s proxy can return HTML or an empty body when the audit service drops (ECONNRESET); `response.json()` then throws a confusing JSON.parse error. */
function parseAuditJson(
  response: Response,
  raw: string
): AuditResult & { error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error(
      `Empty response (HTTP ${response.status}). The audit service on port 3001 may have crashed, timed out, or disconnected during the audit. Check that terminal for errors.`
    );
  }
  try {
    return JSON.parse(trimmed) as AuditResult & { error?: string };
  } catch {
    const proxyLikely =
      response.status >= 502 ||
      trimmed.startsWith('<') ||
      trimmed.startsWith('<!');
    throw new Error(
      proxyLikely
        ? `Audit API unreachable or returned non-JSON (HTTP ${response.status}). Keep the audit backend running (npm run dev from repo root) and wait for long audits to finish.`
        : `Invalid JSON from server (HTTP ${response.status}).`
    );
  }
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch(auditEndpoint(), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const raw = await response.text();
      const data = parseAuditJson(response, raw);

      if (!response.ok) {
        throw new Error(
          (data as { error?: string }).error || 'Failed to complete audit'
        );
      }

      setResult(data);
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : 'Something went wrong';
      const networkHint =
        /network|fetch|failed to load|load failed|networkerror|json|unreachable|empty response|ECONNRESET/i.test(
          msg
        )
          ? ' Is the audit service running (port 3001) and `npm run dev` from the repo root (frontend + backend)?'
          : '';
      setError(`${msg}${networkHint}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <header className="site-header">
        <div className="container site-header-inner">
          <p className="site-brand">Glance</p>
          <p className="subtitle site-tagline">
            One AI-written report per run, using live HTML/CSS hints and axe
            rule results as inputs.
          </p>
        </div>
      </header>

      <main id="main-content" className="container" tabIndex={-1}>
        <section
          className="glass-card"
          aria-labelledby="audit-heading"
        >
          <h1 id="audit-heading" className="visually-hidden">
            Run accessibility audit
          </h1>
          <form
            onSubmit={handleAudit}
            className="input-group"
            aria-describedby="audit-disclaimer"
          >
            <div className="field-grow">
              <label htmlFor="audit-url" className="field-label">
                Page URL
              </label>
              <input
                id="audit-url"
                name="url"
                type="url"
                placeholder="https://example.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                disabled={loading}
                required
                autoComplete="url"
                aria-required="true"
              />
            </div>
            <div className="submit-wrap">
              <button
                type="submit"
                disabled={loading}
                aria-busy={loading}
              >
                {loading ? (
                  <span className="button-loading">
                    <span className="loader" aria-hidden="true" />
                    Analyzing
                  </span>
                ) : (
                  'Run audit'
                )}
              </button>
            </div>
          </form>

          <p id="audit-disclaimer" className="audit-disclaimer">
            Results are model-generated from a snapshot: truncated markup,
            cross-origin CSS, and dynamic behavior may be incomplete. Use
            alongside manual testing.
          </p>

          <div aria-live="polite" aria-atomic="true" className="live-region">
            <>
              {error && (
                <div role="alert" className="alert alert-error">
                  {error}
                </div>
              )}

              {result && (
                <div key="results">
                  {result.summary.notes ? (
                    <p className="summary-notes">{result.summary.notes}</p>
                  ) : null}

                  <div className="dashboard-stats">
                    <div className="stat-card">
                      <span className="stat-value">
                        {result.summary.totalIssues}
                      </span>
                      <span className="stat-label">Total issues</span>
                    </div>
                    <div
                      className="stat-card stat-high"
                    >
                      <span className="stat-value stat-high-text">
                        {result.summary.highSeverityCount}
                      </span>
                      <span className="stat-label">High</span>
                    </div>
                    <div
                      className="stat-card stat-medium"
                    >
                      <span className="stat-value stat-medium-text">
                        {result.summary.mediumSeverityCount}
                      </span>
                      <span className="stat-label">Medium</span>
                    </div>
                    <div
                      className="stat-card stat-low"
                    >
                      <span className="stat-value stat-low-text">
                        {result.summary.lowSeverityCount}
                      </span>
                      <span className="stat-label">Low</span>
                    </div>
                  </div>

                  {result.issues.length === 0 ? (
                    <div className="empty-state glass-card">
                      <h2 className="empty-state-title">No issues reported</h2>
                      <p className="empty-state-text">
                        The model did not flag problems in this snapshot, or
                        evidence was insufficient. Verify critical flows
                        manually.
                      </p>
                    </div>
                  ) : (
                    <ul className="issue-list plain-list" aria-label="Accessibility issues">
                      {result.issues.map((issue, idx) => (
                        <li key={`issue-row-${idx}`} className="issue-list-item">
                          <IssueCard issue={issue} rowIndex={idx} />
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </>
          </div>
        </section>

        <footer className="site-footer">
          Playwright + axe-core feed an LLM (Gemini); all issue text is model-generated.
        </footer>
      </main>
    </>
  );
}
