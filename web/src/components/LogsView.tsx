'use client';

import { motion } from 'framer-motion';
import { History, CheckCircle, ArrowRight, AlertTriangle, Info } from 'lucide-react';
import { useState } from 'react';
import type { AuditIssue, Severity } from '@glance/shared';

interface LogsViewProps {
  issues: AuditIssue[];
  searchQuery: string;
}

export function LogsView({ issues, searchQuery }: LogsViewProps) {
  const [resolvedIds, setResolvedIds] = useState<Set<string>>(new Set());

  const filtered = issues.filter((issue) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      issue.title.toLowerCase().includes(q) ||
      issue.suggestedFix.toLowerCase().includes(q)
    );
  });

  const toggleResolved = (id: string) => {
    setResolvedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const resolvedCount = resolvedIds.size;
  const totalCount = issues.length;
  const progress = totalCount > 0 ? (resolvedCount / totalCount) * 100 : 0;

  const severityIcon = (s: Severity) => {
    switch (s) {
      case 'high': return <AlertTriangle className="w-3.5 h-3.5 text-error" />;
      case 'medium': return <Info className="w-3.5 h-3.5 text-primary" />;
      default: return <Info className="w-3.5 h-3.5 text-secondary" />;
    }
  };

  return (
    <div className="flex-1 min-w-0 p-8 lg:p-12">
      <div className="mb-10">
        <span className="font-label text-[10px] text-primary tracking-widest">Remediation Tracker</span>
        <h2 className="font-headline text-4xl font-bold text-on-surface mt-1">Remediation Logs</h2>
        <p className="font-body text-secondary text-sm mt-3 max-w-xl">
          Track your progress fixing accessibility issues. Mark items as resolved to update your remediation score.
        </p>
      </div>

      {/* Progress Bar */}
      {totalCount > 0 && (
        <div className="mb-10 p-6 bg-surface-container-lowest border border-outline-variant">
          <div className="flex justify-between items-center mb-3">
            <span className="font-label text-[10px] text-secondary tracking-widest">Remediation Progress</span>
            <span className="font-headline text-lg font-bold text-on-surface">
              {resolvedCount}/{totalCount} <span className="text-secondary text-sm font-normal">resolved</span>
            </span>
          </div>
          <div className="h-2 bg-surface-container-highest overflow-hidden">
            <motion.div
              className="h-full bg-primary-container"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
        </div>
      )}

      {filtered.length === 0 ? (
        <div className="text-center py-20 text-secondary opacity-50">
          <History className="w-12 h-12 mx-auto mb-4" />
          <p className="font-headline text-2xl">No remediation data</p>
          <p className="font-body text-sm mt-2">Run an audit to populate your remediation log.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((issue, idx) => {
            const id = issue.id || `log-${idx}`;
            const isResolved = resolvedIds.has(id);

            return (
              <motion.div
                key={id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: idx * 0.02 }}
              >
                <div
                  className={`border transition-all duration-200 cursor-pointer group ${
                    isResolved
                      ? 'bg-surface-container-low/50 border-outline-variant/30 opacity-60'
                      : 'bg-surface-container-lowest border-outline-variant hover:border-outline'
                  }`}
                  onClick={() => toggleResolved(id)}
                >
                  <div className="p-5 flex items-start gap-4">
                    {/* Checkbox */}
                    <div className={`mt-0.5 w-5 h-5 border-2 flex items-center justify-center shrink-0 transition-colors ${
                      isResolved
                        ? 'bg-primary-container border-primary-container'
                        : 'border-outline-variant group-hover:border-outline'
                    }`}>
                      {isResolved && <CheckCircle className="w-3.5 h-3.5 text-on-primary-fixed" />}
                    </div>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        {severityIcon(issue.severity)}
                        <span className={`font-headline text-base font-bold tracking-tight ${
                          isResolved ? 'line-through text-secondary' : 'text-on-surface'
                        }`}>
                          {issue.title}
                        </span>
                      </div>
                      <div className="flex items-start gap-2 mt-2">
                        <ArrowRight className="w-3 h-3 mt-0.5 text-primary shrink-0" />
                        <p className={`font-body text-sm leading-relaxed ${isResolved ? 'text-secondary/50' : 'text-secondary'}`}>
                          {issue.suggestedFix}
                        </p>
                      </div>
                    </div>

                    {/* Rule Tag */}
                    {issue.axeRuleId && (
                      <span className="font-code text-[10px] text-secondary/50 bg-surface-container px-2 py-0.5 shrink-0 mt-1">
                        {issue.axeRuleId}
                      </span>
                    )}
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>
      )}
    </div>
  );
}
