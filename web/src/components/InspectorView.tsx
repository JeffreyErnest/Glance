'use client';

import { motion } from 'framer-motion';
import { Code, Copy, Check } from 'lucide-react';
import { useState } from 'react';
import type { AuditIssue } from '@glance/shared';

interface InspectorViewProps {
  issues: AuditIssue[];
  searchQuery: string;
}

export function InspectorView({ issues, searchQuery }: InspectorViewProps) {
  const snippets = issues
    .filter((issue) => issue.htmlSnippet || issue.locationHint)
    .filter((issue) => {
      if (!searchQuery) return true;
      const q = searchQuery.toLowerCase();
      return (
        issue.title.toLowerCase().includes(q) ||
        (issue.htmlSnippet?.toLowerCase().includes(q) ?? false) ||
        (issue.locationHint?.toLowerCase().includes(q) ?? false) ||
        (issue.axeRuleId?.toLowerCase().includes(q) ?? false)
      );
    });

  return (
    <div className="flex-1 min-w-0 p-8 lg:p-12">
      <div className="mb-10">
        <span className="font-label text-[10px] text-primary tracking-widest">Source Analysis</span>
        <h2 className="font-headline text-4xl font-bold text-on-surface mt-1">Code Inspector</h2>
        <p className="font-body text-secondary text-sm mt-3 max-w-xl">
          DOM references and source snippets from the most recent audit. Click any snippet to copy it to your clipboard.
        </p>
      </div>

      {snippets.length === 0 ? (
        <div className="text-center py-20 text-secondary opacity-50">
          <Code className="w-12 h-12 mx-auto mb-4" />
          <p className="font-headline text-2xl">No code artifacts</p>
          <p className="font-body text-sm mt-2">Run an audit to inspect source DOM nodes.</p>
        </div>
      ) : (
        <div className="grid gap-6">
          {snippets.map((issue, idx) => (
            <motion.div
              key={issue.id || `snippet-${idx}`}
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.04 }}
            >
              <SnippetCard issue={issue} />
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
}

function SnippetCard({ issue }: { issue: AuditIssue }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isCritical = issue.severity === 'high';

  return (
    <article className="bg-surface-container-lowest border border-outline-variant relative group">
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${isCritical ? 'bg-error-container' : 'bg-primary-container'}`} />

      <div className="p-6 pl-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-4">
          <div className="flex items-center gap-3 flex-wrap">
            <span className={`${
              isCritical ? 'bg-error-container text-on-error-container' : 'bg-primary-container text-on-primary-fixed'
            } font-label text-[9px] uppercase tracking-widest px-2 py-0.5 font-bold`}>
              {issue.severity}
            </span>
            {issue.axeRuleId && (
              <span className="font-code text-[11px] text-secondary bg-surface-container px-2 py-0.5">
                {issue.axeRuleId}
              </span>
            )}
            <span className="font-headline text-base font-bold text-on-surface truncate">
              {issue.title}
            </span>
          </div>

          <button
            onClick={() => handleCopy(issue.htmlSnippet || issue.locationHint || '')}
            className="text-secondary hover:text-on-surface transition-colors shrink-0 p-1"
            title="Copy to clipboard"
          >
            {copied ? <Check className="w-4 h-4 text-primary" /> : <Copy className="w-4 h-4" />}
          </button>
        </div>

        {/* Code Blocks */}
        <div className="grid md:grid-cols-2 gap-4">
          {issue.locationHint && (
            <div className="bg-surface-dim border border-outline-variant p-4 font-code text-[11px] overflow-x-auto group-hover:border-outline transition-colors">
              <div className="text-secondary/50 mb-2 uppercase text-[9px] tracking-widest font-label">
                DOM Path
              </div>
              <code className="text-primary/90 break-all leading-relaxed">{issue.locationHint}</code>
            </div>
          )}

          {issue.htmlSnippet && (
            <div className="bg-surface-dim border border-outline-variant p-4 font-code text-[11px] overflow-x-auto group-hover:border-outline transition-colors">
              <div className="text-secondary/50 mb-2 uppercase text-[9px] tracking-widest font-label">
                Source Fragment
              </div>
              <div className="max-h-[160px] overflow-y-auto scrollbar-thin scrollbar-thumb-outline-variant">
                <code className="whitespace-pre text-secondary leading-relaxed">{issue.htmlSnippet}</code>
              </div>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
