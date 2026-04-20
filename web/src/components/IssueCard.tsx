'use client';

import { motion } from 'framer-motion';
import { 
  AlertTriangle, 
  Info, 
  ExternalLink,
  Code
} from 'lucide-react';
import type { AuditIssue } from '@glance/shared';

interface IssueCardProps {
  issue: AuditIssue;
  rowIndex?: number;
}

export function IssueCard({ issue, rowIndex = 0 }: IssueCardProps) {
  const isCritical = issue.severity === 'high';
  
  return (
    <article className="bg-surface-container-lowest border border-outline-variant relative group min-h-[300px]">
      {/* Visual Accent */}
      <div className={`absolute left-0 top-0 bottom-0 w-1 ${isCritical ? 'bg-error-container' : 'bg-primary-container'}`}></div>
      
      <div className="p-6 md:p-10 pl-8 md:pl-12">
        <header className="flex flex-wrap gap-4 justify-between items-start mb-8">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <span className={`${
                isCritical ? 'bg-error-container text-on-error-container' : 'bg-primary-container text-on-primary-fixed'
              } font-label text-[10px] uppercase tracking-widest px-2.5 py-1 font-bold`}>
                {issue.severity}
              </span>
              {issue.axeRuleId && (
                <span className="font-code text-xs text-secondary bg-surface-container px-2 py-1 border border-outline-variant/30">
                  {issue.axeRuleId}
                </span>
              )}
            </div>
            <h3 className="font-headline text-3xl md:text-4xl font-bold text-on-surface tracking-tighter leading-tight">
              {issue.title}
            </h3>
          </div>
          <span className="font-label text-xs text-secondary border border-outline-variant px-3 py-1 bg-surface-container-low/50">
            WCAG A11Y
          </span>
        </header>

        <div className="grid lg:grid-cols-2 gap-10">
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-primary font-label text-[10px] tracking-widest">
                <Info className="w-3.5 h-3.5" /> Impact Analysis
              </div>
              <p className="font-body text-secondary text-sm leading-relaxed">
                {issue.whyItMatters}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center gap-2 text-primary font-label text-[10px] tracking-widest">
                <ExternalLink className="w-3.5 h-3.5" /> Remediation Path
              </div>
              <p className="font-body text-on-surface text-sm font-medium leading-relaxed bg-surface-container-high/30 p-4 border-l border-primary-container">
                {issue.suggestedFix}
              </p>
            </div>

            {issue.whoIsAffected && issue.whoIsAffected.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {issue.whoIsAffected.map((user, i) => (
                  <span key={i} className="font-label text-[9px] px-2 py-1 bg-surface-container-highest text-secondary border border-outline-variant/50">
                    {user}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-6">
            {issue.locationHint && (
              <div className="bg-surface-dim border border-outline-variant p-5 font-code text-[11px] text-secondary overflow-x-auto relative group-hover:border-outline transition-colors">
                <div className="text-secondary opacity-50 mb-3 uppercase text-[9px] tracking-widest font-label flex justify-between">
                  DOM Point <Code className="w-3 h-3" />
                </div>
                <code className="text-primary/90 break-all">
                  {issue.locationHint}
                </code>
              </div>
            )}

            {issue.htmlSnippet && (
              <div className="bg-surface-dim border border-outline-variant p-5 font-code text-[11px] text-tertiary overflow-x-auto relative group-hover:border-outline transition-colors">
                <div className="text-secondary opacity-50 mb-3 uppercase text-[9px] tracking-widest font-label">
                  Source Artifact
                </div>
                <div className="max-h-[120px] overflow-y-auto scrollbar-thin scrollbar-thumb-outline-variant">
                  <code className="whitespace-pre text-secondary">
                    {issue.htmlSnippet}
                  </code>
                </div>
              </div>
            )}

            {issue.notes && (
              <div className="p-4 bg-surface-container-low/30 border-l-2 border-outline-variant italic text-secondary/80 text-xs">
                {issue.notes}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
