'use client';

import { motion } from 'framer-motion';
import { 
  AlertCircle, 
  Info, 
  Users, 
  Wrench, 
  Code2, 
  ChevronRight,
  ExternalLink
} from 'lucide-react';
import { AuditIssue } from '@glance/shared';

interface IssueCardProps {
  issue: AuditIssue;
  rowIndex: number;
}

function getSeverityStyles(severity: AuditIssue['severity']) {
  switch (severity) {
    case 'high':
      return {
        border: 'border-l-red-500',
        bg: 'bg-red-500/5',
        badge: 'bg-red-500/10 text-red-400 border-red-500/20',
        icon: <AlertCircle className="w-5 h-5 text-red-400" />
      };
    case 'medium':
      return {
        border: 'border-l-amber-500',
        bg: 'bg-amber-500/5',
        badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20',
        icon: <AlertCircle className="w-5 h-5 text-amber-400" />
      };
    default:
      return {
        border: 'border-l-blue-500',
        bg: 'bg-blue-500/5',
        badge: 'bg-blue-500/10 text-blue-400 border-blue-500/20',
        icon: <AlertCircle className="w-5 h-5 text-blue-400" />
      };
  }
}

export function IssueCard({ issue, rowIndex }: IssueCardProps) {
  const styles = getSeverityStyles(issue.severity);
  const titleId = `issue-title-${rowIndex}-${issue.id}`;

  return (
    <motion.article
      whileHover={{ y: -2, backgroundColor: 'rgba(30, 41, 59, 0.6)' }}
      className={`glass-dark border-l-4 ${styles.border} rounded-2xl overflow-hidden transition-all duration-300 group`}
      aria-labelledby={titleId}
    >
      <div className="p-6 md:p-8">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start gap-4 mb-8">
          <div className="flex-1 space-y-2">
            <h2 id={titleId} className="text-xl md:text-2xl font-black tracking-tight text-white group-hover:text-blue-400 transition-colors">
              {issue.title}
            </h2>
            <div className="flex flex-wrap gap-4 text-xs font-bold uppercase tracking-widest text-slate-500">
              <span className="flex items-center gap-1.5">
                <ChevronRight className="w-3 h-3 text-slate-600" />
                {issue.locationHint}
              </span>
              {issue.axeRuleId && (
                <span className="flex items-center gap-1.5 text-emerald-500/80">
                  <ExternalLink className="w-3 h-3" />
                  AXE: {issue.axeRuleId}
                </span>
              )}
            </div>
          </div>
          <div className="flex-shrink-0">
            <span className={`px-3 py-1.5 rounded-lg border text-[10px] font-black uppercase tracking-widest ${styles.badge}`}>
              {issue.severity} Severity
            </span>
          </div>
        </div>

        {/* Content Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
          {/* Why it matters */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-indigo-400 text-xs font-black uppercase tracking-widest">
              <Info className="w-4 h-4" />
              Impact
            </div>
            <p className="text-slate-400 text-sm leading-relaxed">
              {issue.whyItMatters}
            </p>
          </div>

          {/* Who is affected */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-purple-400 text-xs font-black uppercase tracking-widest">
              <Users className="w-4 h-4" />
              User Groups
            </div>
            <div className="flex flex-wrap gap-2">
              {issue.whoIsAffected.map((group, i) => (
                <span 
                  key={`${titleId}-who-${i}`}
                  className="bg-purple-500/10 border border-purple-500/20 text-purple-300 text-[10px] px-2.5 py-1 rounded-full"
                >
                  {group}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Suggested Fix */}
        <div className="bg-emerald-500/5 border border-emerald-500/10 rounded-2xl p-6 mb-6">
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-black uppercase tracking-widest mb-3">
            <Wrench className="w-4 h-4" />
            Remediation
          </div>
          <p className="text-slate-300 text-sm leading-relaxed font-medium">
            {issue.suggestedFix}
          </p>
        </div>

        {/* Snippet Details */}
        {issue.htmlSnippet?.trim() && (
          <details className="mt-6 border-t border-white/5 pt-6 group/details">
            <summary className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-slate-500 cursor-pointer hover:text-blue-400 transition-colors list-none">
              <Code2 className="w-4 h-4" />
              Technical Evidence
              <ChevronRight className="w-3 h-3 group-open/details:rotate-90 transition-transform" />
            </summary>
            <div className="mt-4 p-4 bg-black/40 rounded-xl border border-white/5 overflow-x-auto">
              <code className="text-blue-300 text-xs font-mono leading-relaxed whitespace-pre whitespace-pre-wrap break-all">
                {issue.htmlSnippet}
              </code>
            </div>
          </details>
        )}

        {/* Additional Notes */}
        {issue.notes?.trim() && (
          <div className="mt-6 text-[11px] text-slate-500 flex items-start gap-2 border-t border-white/5 pt-6">
            <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
            <p className="leading-relaxed">{issue.notes}</p>
          </div>
        )}
      </div>
    </motion.article>
  );
}
