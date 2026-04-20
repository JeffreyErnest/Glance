'use client';

import { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Loader2,
  ArrowRight,
  AlertTriangle,
} from 'lucide-react';
import { AuditResult } from '@glance/shared';
import { IssueCard } from '@/components/IssueCard';
import { SideNavBar, ViewId } from '@/components/SideNavBar';
import { TopAppBar } from '@/components/TopAppBar';
import { StatsGrid } from '@/components/StatsGrid';
import { AuditsView } from '@/components/AuditsView';
import { InspectorView } from '@/components/InspectorView';
import { LogsView } from '@/components/LogsView';
import { SettingsView } from '@/components/SettingsView';

function parseAuditJson(response: Response, raw: string): AuditResult & { error?: string } {
  const trimmed = raw.trim();
  if (!trimmed) throw new Error(`Audit service disconnected (HTTP ${response.status}). Check backend terminal.`);
  try {
    return JSON.parse(trimmed) as AuditResult & { error?: string };
  } catch {
    throw new Error(response.status >= 502 ? 'Audit API timeout. The page might be too large.' : 'Invalid response from server.');
  }
}

export default function Home() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AuditResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [activeView, setActiveView] = useState<ViewId>('overview');
  const [searchQuery, setSearchQuery] = useState('');
  const [severityFilter, setSeverityFilter] = useState<'all' | 'high' | 'medium' | 'low'>('all');
  const [apiUrl, setApiUrl] = useState('');

  const urlInputRef = useRef<HTMLInputElement>(null);

  function auditEndpoint(): string {
    if (apiUrl) return `${apiUrl.replace(/\/$/, '')}/api/audit`;
    const direct = process.env.NEXT_PUBLIC_AUDIT_API_URL?.trim();
    return direct ? `${direct.replace(/\/$/, '')}/api/audit` : '/api/audit';
  }

  const handleAudit = async (e?: React.FormEvent) => {
    e?.preventDefault();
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
      const data = parseAuditJson(response, await response.text());
      if (!response.ok) throw new Error((data as { error?: string }).error || 'Audit failed');
      setResult(data);
      setActiveView('overview');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  };

  const handleRunAudit = () => {
    setActiveView('overview');
    setTimeout(() => urlInputRef.current?.focus(), 100);
  };

  // Filter issues for overview inline filter
  const filteredIssues = result?.issues.filter((issue) => {
    if (severityFilter !== 'all' && issue.severity !== severityFilter) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return (
        issue.title.toLowerCase().includes(q) ||
        issue.whyItMatters.toLowerCase().includes(q) ||
        issue.suggestedFix.toLowerCase().includes(q) ||
        (issue.axeRuleId?.toLowerCase().includes(q) ?? false)
      );
    }
    return true;
  }) ?? [];

  return (
    <div className="flex min-h-screen bg-surface">
      <SideNavBar
        activeView={activeView}
        onNavigate={setActiveView}
        onRunAudit={handleRunAudit}
      />

      <div className="flex-1 flex flex-col min-h-screen relative">
        <TopAppBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          auditResult={result}
        />

        {/* View Router */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeView}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="flex-1 flex flex-col lg:flex-row"
          >
            {activeView === 'overview' && (
              <main className="flex-1 flex flex-col lg:flex-row w-full max-w-[1600px] mx-auto">
                {/* Left Column: Context & Stats */}
                <aside className="w-full lg:w-[400px] xl:w-[480px] p-8 lg:p-12 lg:sticky lg:top-16 lg:h-[calc(100vh-4rem)] border-b lg:border-b-0 lg:border-r border-outline-variant bg-surface flex flex-col">
                  <div className="mb-12">
                    <h2 className="font-headline text-5xl md:text-[64px] leading-[0.9] font-black text-on-surface mb-6 tracking-tight">
                      Audit<br/>Overview
                    </h2>
                    <p className="font-body text-secondary text-base leading-relaxed max-w-sm">
                      Real-time accessibility diagnostics for digital products. Professional-grade axe-core implementation.
                    </p>
                  </div>

                  <div className="mt-auto">
                    <StatsGrid
                      critical={result?.summary.highSeverityCount || 0}
                      warnings={result?.summary.mediumSeverityCount || 0}
                      passed={result?.summary.passesCount || 0}
                      coverage={
                        result 
                          ? Math.round(
                              (result.summary.passesCount / 
                                Math.max(
                                  result.summary.passesCount + 
                                  (result.summary.highSeverityCount * 10) + 
                                  (result.summary.mediumSeverityCount * 3) + 
                                  result.summary.lowSeverityCount, 
                                  1
                                )
                              ) * 100
                            )
                          : 0
                      }
                    />
                  </div>
                </aside>

                {/* Right Column: Interaction & Results */}
                <section className="flex-1 flex flex-col min-w-0 bg-surface">
                  {/* Search Input Area */}
                  <div className="p-8 lg:p-12 border-b border-outline-variant bg-surface-container-lowest/30">
                    <form onSubmit={handleAudit} className="max-w-3xl">
                      <div className="flex gap-4">
                        <div className="flex-1 relative">
                          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary" />
                          <input
                            ref={urlInputRef}
                            type="url"
                            placeholder="Inspect source domain (e.g. apple.com)"
                            value={url}
                            onChange={(e) => setUrl(e.target.value)}
                            disabled={loading}
                            required
                            className="w-full bg-surface-container border-0 border-b-2 border-outline-variant focus:border-primary focus:ring-0 text-lg font-body px-12 py-5 transition-all text-on-surface placeholder-secondary/50 font-medium"
                          />
                        </div>
                        <button
                          type="submit"
                          disabled={loading}
                          className="bg-primary-container text-on-primary-fixed font-label text-sm font-bold tracking-widest px-8 hover:bg-primary transition-all active:scale-[0.98] disabled:opacity-50"
                        >
                          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <ArrowRight className="w-5 h-5" />}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Results Area */}
                  <div className="flex-1 overflow-y-auto">
                    {/* Error state */}
                    {error && (
                      <motion.div
                        key="error"
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-12"
                      >
                        <div className="bg-error-container/10 border border-error-container/30 p-8 flex gap-5 items-start">
                          <div className="bg-error-container text-on-error-container p-2">
                            <AlertTriangle className="w-5 h-5" />
                          </div>
                          <div>
                            <h3 className="font-headline text-2xl font-bold text-error">Diagnostic Error</h3>
                            <p className="font-body text-secondary mt-2">{error}</p>
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {/* Empty state */}
                    {!result && !loading && !error && (
                      <div className="h-[400px] flex flex-col items-center justify-center text-center p-12 opacity-30">
                        <div className="mb-6 border-2 border-dashed border-outline-variant rounded-full p-8">
                          <Search className="w-12 h-12 text-secondary" />
                        </div>
                        <p className="font-headline text-2xl">Awaiting Domain Analysis</p>
                        <p className="font-body text-sm mt-2 max-w-xs">Enter a valid URL above to begin the high-contrast accessibility diagnostic.</p>
                      </div>
                    )}

                    {/* Loading state */}
                    {loading && (
                      <div className="h-[400px] flex items-center justify-center opacity-40">
                        <Loader2 className="w-8 h-8 animate-spin text-primary" />
                      </div>
                    )}
                    {/* Results */}
                    {result && !loading && (
                      <div className="p-8 lg:p-12 space-y-4">
                        <div className="pb-8 mb-8 border-b border-outline-variant flex flex-wrap justify-between items-end gap-4">
                          <div className="space-y-1">
                            <div className="flex items-center gap-3 mb-1">
                              <span className="font-label text-[10px] text-primary font-bold tracking-widest uppercase">Analysis Result</span>
                              {result.summary.notes.includes('Fallback') && (
                                <span className="bg-primary/10 text-primary text-[9px] font-bold px-2 py-0.5 border border-primary/20 rounded-full flex items-center gap-1.5">
                                  <span className="w-1 h-1 rounded-full bg-primary animate-pulse" />
                                  Local Fallback
                                </span>
                              )}
                              {result.summary.notes.includes('Technical Mode') && (
                                <span className="bg-error/10 text-error text-[9px] font-bold px-2 py-0.5 border border-error/20 rounded-full flex items-center gap-1.5">
                                  <AlertTriangle className="w-2.5 h-2.5" />
                                  Technical Only
                                </span>
                              )}
                            </div>
                            <h2 className="font-headline text-3xl font-bold">
                              Detected Violations
                              {(searchQuery || severityFilter !== 'all') && (
                                <span className="text-secondary text-lg font-normal ml-3">
                                  ({filteredIssues.length} shown)
                                </span>
                              )}
                            </h2>
                          </div>
                          <div className="flex gap-2 flex-wrap items-center">
                            {(['all', 'high', 'medium', 'low'] as const).map((sev) => (
                              <button
                                key={sev}
                                onClick={() => setSeverityFilter(sev)}
                                className={`font-label text-[10px] px-3 py-1.5 border flex items-center gap-2 transition-all ${
                                  severityFilter === sev
                                    ? 'border-outline bg-surface-container-high text-on-surface scale-[1.02]'
                                    : 'border-outline-variant text-secondary hover:text-on-surface hover:border-outline'
                                }`}
                              >
                                {sev === 'high' && <span className="w-1.5 h-1.5 rounded-full bg-error" />}
                                {sev === 'medium' && <span className="w-1.5 h-1.5 rounded-full bg-primary" />}
                                {sev === 'low' && <span className="w-1.5 h-1.5 rounded-full bg-secondary" />}
                                {sev === 'all'
                                  ? `All (${result.issues.length})`
                                  : `${sev} (${result.issues.filter(i => i.severity === sev).length})`}
                              </button>
                            ))}
                            {(searchQuery || severityFilter !== 'all') && (
                              <button
                                onClick={() => { setSeverityFilter('all'); setSearchQuery(''); }}
                                className="font-label text-[10px] text-error border border-error/30 px-3 py-1.5 hover:bg-error/10 transition-colors"
                              >
                                Clear ×
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="grid gap-8">
                          {filteredIssues.length > 0 ? (
                            filteredIssues.map((issue, idx) => (
                              <motion.div
                                key={issue.id || `issue-${idx}`}
                                initial={{ opacity: 0, y: 10 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ duration: 0.15, delay: Math.min(idx * 0.04, 0.3) }}
                              >
                                <IssueCard issue={issue} rowIndex={idx} />
                              </motion.div>
                            ))
                          ) : (
                            <div className="text-center py-20 border border-dashed border-outline-variant/50">
                              <p className="font-headline text-2xl text-secondary opacity-50">No issues match</p>
                              <p className="font-body text-sm text-secondary/40 mt-2">
                                {searchQuery ? `No results for "${searchQuery}"` : 'Try clearing the severity filter.'}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              </main>
            )}

            {activeView === 'audits' && (
              <AuditsView issues={result?.issues ?? []} searchQuery={searchQuery} />
            )}

            {activeView === 'inspector' && (
              <InspectorView issues={result?.issues ?? []} searchQuery={searchQuery} />
            )}

            {activeView === 'logs' && (
              <LogsView issues={result?.issues ?? []} searchQuery={searchQuery} />
            )}

            {activeView === 'settings' && (
              <SettingsView apiUrl={apiUrl} onApiUrlChange={setApiUrl} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}
