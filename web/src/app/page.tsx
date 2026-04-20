'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Search, 
  AlertCircle, 
  CheckCircle2, 
  BarChart3, 
  ShieldAlert, 
  ShieldCheck, 
  Info,
  ExternalLink,
  Loader2,
  ScanSearch
} from 'lucide-react';
import { AuditResult } from '@glance/shared';
import { IssueCard } from '@/components/IssueCard';

/**
 * Same-origin `/api/audit` (proxied by Next → AUDIT_SERVICE_URL) avoids CORS.
 */
function auditEndpoint(): string {
  const direct = process.env.NEXT_PUBLIC_AUDIT_API_URL?.trim();
  if (direct) {
    return `${direct.replace(/\/$/, '')}/api/audit`;
  }
  return '/api/audit';
}

function parseAuditJson(
  response: Response,
  raw: string
): AuditResult & { error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new Error(
      `Empty response (HTTP ${response.status}). The audit service on port 3001 may have crashed or timed out.`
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
        ? `Audit API unreachable or timed out (HTTP ${response.status}). This often happens with large pages.`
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
      const msg = err instanceof Error ? err.message : 'Something went wrong';
      const networkHint =
        /network|fetch|failed to load|load failed|networkerror|json|unreachable|empty response|ECONNRESET/i.test(msg)
          ? '. Check if the audit service is running on port 3002.'
          : '';
      setError(`${msg}${networkHint}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen py-12 px-6 lg:px-8">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>

      {/* Header Section */}
      <motion.header 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-4xl mx-auto text-center mb-16"
      >
        <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-bold uppercase tracking-widest mb-6">
          <ScanSearch className="w-4 h-4" />
          AI-Powered Accessibility
        </div>
        <h1 className="text-5xl md:text-6xl font-black mb-6 bg-gradient-to-r from-blue-400 via-indigo-400 to-purple-400 bg-clip-text text-transparent text-glow-blue tracking-tight">
          Glance Audit
        </h1>
        <p className="text-slate-400 text-lg md:text-xl max-w-2xl mx-auto leading-relaxed">
          Get a professional accessibility report in seconds. We use Playwright and axe-core grounded LLM analysis to identify critical issues.
        </p>
      </motion.header>

      <main id="main-content" className="max-w-4xl mx-auto relative z-10">
        {/* Search Section */}
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="glass-dark rounded-3xl p-8 md:p-10 mb-12"
        >
          <form onSubmit={handleAudit} className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative group">
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-500 group-focus-within:text-blue-400 transition-colors">
                <Search className="w-5 h-5" />
              </div>
              <input
                id="audit-url"
                type="url"
                placeholder="https://example.com"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                disabled={loading}
                required
                className="w-full bg-slate-900/50 border border-white/10 rounded-2xl py-4 pl-12 pr-4 text-white placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all text-lg"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="md:w-48 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold py-4 px-8 rounded-2xl shadow-lg shadow-blue-500/20 active:scale-95 transition-all text-lg flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin" />
                  Analyzing
                </>
              ) : (
                'Run audit'
              )}
            </button>
          </form>
          <p className="mt-6 text-sm text-slate-500 flex items-center gap-2 justify-center italic">
            <Info className="w-4 h-4" />
            Note: Results are generated from a snapshot and model-interpreted.
          </p>
        </motion.div>

        {/* Results Section */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="bg-red-500/10 border border-red-500/20 text-red-400 p-6 rounded-2xl flex items-start gap-4 mb-12"
            >
              <AlertCircle className="w-6 h-6 flex-shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-lg mb-1">Audit Failed</h3>
                <p className="leading-relaxed opacity-90">{error}</p>
              </div>
            </motion.div>
          )}

          {result && (
            <motion.div 
              key="results-wrapper"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-12"
            >
              {/* Summary Header */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard 
                  label="Total Issues" 
                  value={result.summary.totalIssues} 
                  icon={<BarChart3 className="w-5 h-5" />}
                />
                <StatCard 
                  label="High Gravity" 
                  value={result.summary.highSeverityCount} 
                  variant="high"
                  icon={<ShieldAlert className="w-5 h-5" />}
                />
                <StatCard 
                  label="Medium" 
                  value={result.summary.mediumSeverityCount} 
                  variant="medium"
                  icon={<AlertCircle className="w-5 h-5" />}
                />
                <StatCard 
                  label="Low" 
                  value={result.summary.lowSeverityCount} 
                  variant="low"
                  icon={<ShieldCheck className="w-5 h-5" />}
                />
              </div>

              {result.summary.notes && (
                <motion.div 
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="bg-indigo-500/5 border border-indigo-500/10 p-6 rounded-2xl text-slate-300 text-sm italic"
                >
                  <p>{result.summary.notes}</p>
                </motion.div>
              )}

              {/* Issue List */}
              <div className="space-y-6">
                <h2 className="text-2xl font-bold flex items-center gap-3 px-2">
                  <CheckCircle2 className="w-6 h-6 text-emerald-400" />
                  Issue Breakdown
                </h2>
                {result.issues.length === 0 ? (
                  <div className="glass-dark border-slate-800 rounded-3xl p-12 text-center">
                    <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto mb-4" />
                    <h3 className="text-xl font-bold mb-2">No critical issues found</h3>
                    <p className="text-slate-500 max-w-sm mx-auto">
                      Our automated analysis didn't flag any major problems. Always verify critical flows manually.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {result.issues.map((issue, idx) => (
                      <motion.div
                        key={`issue-${idx}`}
                        initial={{ opacity: 0, x: -20 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: idx * 0.1 }}
                      >
                        <IssueCard issue={issue} rowIndex={idx} />
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <footer className="mt-20 py-10 border-t border-white/5 text-center text-slate-500 text-sm">
          <p>© 2026 Glance. Powered by Playwright, axe-core, and Gemini AI.</p>
        </footer>
      </main>
    </div>
  );
}

function StatCard({ label, value, icon, variant = 'default' }: { 
  label: string; 
  value: number; 
  icon: React.ReactNode;
  variant?: 'default' | 'high' | 'medium' | 'low';
}) {
  const styles = {
    default: 'text-slate-400 border-white/5',
    high: 'text-red-400 border-red-500/20 bg-red-500/5',
    medium: 'text-amber-400 border-amber-500/20 bg-amber-500/5',
    low: 'text-blue-400 border-blue-500/20 bg-blue-500/5',
  };

  return (
    <div className={`${styles[variant]} border p-6 rounded-3xl flex flex-col items-center text-center transition-transform hover:scale-105 duration-300`}>
      <div className="mb-2 opacity-70">{icon}</div>
      <div className="text-3xl font-black mb-1">{value}</div>
      <div className="text-[10px] font-bold uppercase tracking-wider opacity-60">
        {label}
      </div>
    </div>
  );
}
