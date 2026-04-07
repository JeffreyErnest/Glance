'use client';

import { useState } from 'react';
import { AuditResult } from '@glance/shared';
import { IssueCard } from '@/components/IssueCard';
import { motion, AnimatePresence } from 'framer-motion';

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
      const response = await fetch(`http://localhost:3001/api/audit?url=${encodeURIComponent(url)}`);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to complete audit');
      }

      setResult(data);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
      >
        <h1>Glance</h1>
        <p className="subtitle">Instant accessibility insights with human-readable guidance.</p>
      </motion.div>

      <section className="glass-card">
        <form onSubmit={handleAudit} className="input-group">
          <input
            type="url"
            placeholder="Paste a URL (e.g., https://example.com)"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            disabled={loading}
            required
          />
          <button type="submit" disabled={loading || !url}>
            {loading ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <div className="loader"></div>
                Analyzing...
              </div>
            ) : (
              'Run audit'
            )}
          </button>
        </form>

        <AnimatePresence>
          {error && (
            <motion.div 
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              style={{ color: '#ef4444', marginBottom: '1rem', padding: '1rem', background: 'rgba(239, 68, 68, 0.1)', borderRadius: '0.5rem' }}
            >
              Error: {error}
            </motion.div>
          )}

          {result && (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              key="results"
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h2 style={{ fontSize: '1.5rem', fontWeight: 700 }}>Results</h2>
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <span className="priority-badge badge-High">{result.metrics.high} High</span>
                  <span className="priority-badge badge-Medium">{result.metrics.medium} Medium</span>
                  <span className="priority-badge badge-Low">{result.metrics.low} Low</span>
                </div>
              </div>

              {result.issues.length === 0 ? (
                <p style={{ textAlign: 'center', padding: '3rem', color: '#10b981', fontWeight: 600 }}>
                  ✓ No accessibility violations found!
                </p>
              ) : (
                <div className="issue-list">
                  {result.issues.map((issue, idx) => (
                    <IssueCard key={`${issue.id}-${idx}`} issue={issue} index={idx} />
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </section>

      <footer style={{ marginTop: '4rem', textAlign: 'center', color: '#475569', fontSize: '0.875rem' }}>
        Built with Axe-core, Playwright, and Premium Aesthetics.
      </footer>
    </main>
  );
}
