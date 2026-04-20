'use client';

import { Search, Bell, HelpCircle, Download } from 'lucide-react';
import React from 'react';
import type { AuditResult } from '@glance/shared';

interface TopAppBarProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  auditResult: AuditResult | null;
}

export function TopAppBar({ searchQuery, onSearchChange, auditResult }: TopAppBarProps) {

  const handleExport = () => {
    if (!auditResult) return;

    const lines: string[] = [
      `GLANCE AUDIT REPORT`,
      `URL: ${auditResult.url}`,
      `Generated: ${new Date().toISOString()}`,
      `──────────────────────────────────────`,
      ``,
      `SUMMARY`,
      `  Total Issues: ${auditResult.summary.totalIssues}`,
      `  Critical:     ${auditResult.summary.highSeverityCount}`,
      `  Medium:       ${auditResult.summary.mediumSeverityCount}`,
      `  Low:          ${auditResult.summary.lowSeverityCount}`,
      ``,
    ];

    if (auditResult.summary.notes) {
      lines.push(`NOTES: ${auditResult.summary.notes}`, ``);
    }

    lines.push(`──────────────────────────────────────`, ``);

    auditResult.issues.forEach((issue, idx) => {
      lines.push(
        `[${idx + 1}] ${issue.severity.toUpperCase()} — ${issue.title}`,
        `    Rule: ${issue.axeRuleId || 'N/A'}`,
        `    Impact: ${issue.whyItMatters}`,
        `    Fix: ${issue.suggestedFix}`,
        issue.locationHint ? `    Location: ${issue.locationHint}` : '',
        issue.htmlSnippet ? `    Snippet: ${issue.htmlSnippet.slice(0, 200)}` : '',
        ``
      );
    });

    const blob = new Blob([lines.join('\n')], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `glance-audit-${auditResult.url.replace(/[^a-z0-9]/gi, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <header className="flex justify-between items-center px-8 h-16 w-full sticky top-0 z-50 bg-surface/80 backdrop-blur-xl border-b border-outline-variant">
      <div className="flex items-center">
        <span className="font-headline font-black text-on-surface text-lg tracking-tight">Glance</span>
      </div>

      <div className="flex items-center space-x-6">
        {/* Search */}
        <div className="relative hidden sm:block">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-secondary w-4 h-4" />
          <input
            className="bg-surface-container-highest border-0 border-b-2 border-outline-variant focus:border-primary focus:ring-0 text-sm font-label px-9 py-2 w-48 transition-colors text-on-surface placeholder-secondary"
            placeholder="Search issues..."
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>

        <div className="flex items-center space-x-4 border-l border-outline-variant pl-6">
          <button aria-label="Notifications" className="text-secondary hover:text-on-surface transition-colors active:scale-[0.99]">
            <Bell className="w-5 h-5" strokeWidth={1.5} />
          </button>
          <button aria-label="Help" className="text-secondary hover:text-on-surface transition-colors active:scale-[0.99]">
            <HelpCircle className="w-5 h-5" strokeWidth={1.5} />
          </button>
          <button
            onClick={handleExport}
            disabled={!auditResult}
            className="font-label uppercase tracking-widest text-[10px] text-primary border border-outline px-4 py-2 hover:bg-surface-bright transition-colors active:scale-[0.98] disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-2"
          >
            <Download className="w-3 h-3" />
            Export Report
          </button>
        </div>
      </div>
    </header>
  );
}
