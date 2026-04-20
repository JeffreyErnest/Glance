'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Filter, ChevronDown } from 'lucide-react';
import { useState } from 'react';
import type { AuditIssue, Severity } from '@glance/shared';
import { IssueCard } from './IssueCard';

interface AuditsViewProps {
  issues: AuditIssue[];
  searchQuery: string;
}

const SEVERITY_ORDER: Severity[] = ['high', 'medium', 'low'];

export function AuditsView({ issues, searchQuery }: AuditsViewProps) {
  const [activeSeverity, setActiveSeverity] = useState<Severity | 'all'>('all');
  const [sortBy, setSortBy] = useState<'severity' | 'title'>('severity');

  const filtered = issues
    .filter((issue) => {
      if (activeSeverity !== 'all' && issue.severity !== activeSeverity) return false;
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
    })
    .sort((a, b) => {
      if (sortBy === 'severity') {
        return SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity);
      }
      return a.title.localeCompare(b.title);
    });

  const counts = {
    all: issues.length,
    high: issues.filter((i) => i.severity === 'high').length,
    medium: issues.filter((i) => i.severity === 'medium').length,
    low: issues.filter((i) => i.severity === 'low').length,
  };

  return (
    <div className="flex-1 flex flex-col min-w-0">
      {/* Sticky Filter Bar */}
      <div className="sticky top-16 z-30 bg-surface-dim/90 backdrop-blur-md border-b border-outline-variant px-8 py-4 flex flex-wrap gap-4 items-center justify-between">
        <div className="flex gap-2">
          <FilterPill
            label={`All Issues (${counts.all})`}
            active={activeSeverity === 'all'}
            onClick={() => setActiveSeverity('all')}
          />
          <FilterPill
            label={`Critical (${counts.high})`}
            active={activeSeverity === 'high'}
            onClick={() => setActiveSeverity('high')}
            dotColor="bg-error"
          />
          <FilterPill
            label={`Warning (${counts.medium})`}
            active={activeSeverity === 'medium'}
            onClick={() => setActiveSeverity('medium')}
            dotColor="bg-primary"
          />
          <FilterPill
            label={`Low (${counts.low})`}
            active={activeSeverity === 'low'}
            onClick={() => setActiveSeverity('low')}
            dotColor="bg-secondary"
          />
        </div>

        <div className="flex items-center text-secondary">
          <span className="font-label text-[10px] mr-2">Sort By:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'severity' | 'title')}
            className="bg-transparent border-0 border-b border-outline-variant text-sm font-body focus:ring-0 focus:border-primary py-1 pr-8 text-on-surface cursor-pointer"
          >
            <option value="severity">Severity (High to Low)</option>
            <option value="title">Title (A-Z)</option>
          </select>
        </div>
      </div>

      {/* Issues List */}
      <div className="flex flex-col p-8 lg:p-12 gap-8">
        <AnimatePresence mode="popLayout">
          {filtered.length > 0 ? (
            filtered.map((issue, idx) => (
              <motion.div
                key={issue.id || `issue-${idx}`}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: idx * 0.03 }}
                layout
              >
                <IssueCard issue={issue} rowIndex={idx} />
              </motion.div>
            ))
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20 text-secondary"
            >
              <p className="font-headline text-2xl mb-2">No matching issues</p>
              <p className="font-body text-sm opacity-60">
                {searchQuery ? `No results for "${searchQuery}"` : 'Try changing your filter criteria.'}
              </p>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Pagination Info */}
        {filtered.length > 0 && (
          <div className="mt-4 pt-8 border-t border-outline-variant flex justify-between items-center">
            <span className="font-label text-[10px] text-secondary uppercase tracking-widest">
              Showing {filtered.length} of {issues.length}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

function FilterPill({
  label,
  active,
  onClick,
  dotColor,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  dotColor?: string;
}) {
  return (
    <button
      onClick={onClick}
      className={`font-label text-[10px] uppercase tracking-widest px-4 py-2 transition-colors flex items-center gap-2 ${
        active
          ? 'bg-surface-container-high text-on-surface border border-outline-variant/50'
          : 'bg-transparent text-secondary border border-transparent hover:border-outline-variant'
      }`}
    >
      {dotColor && <span className={`w-2 h-2 rounded-full ${dotColor}`} />}
      {label}
    </button>
  );
}
