'use client';

import { AuditIssue } from '@glance/shared';
import { motion } from 'framer-motion';

interface IssueCardProps {
  issue: AuditIssue;
  index: number;
}

export function IssueCard({ issue, index }: IssueCardProps) {
  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1 }}
      className={`issue-card ${issue.priority}`}
    >
      <div className="issue-header">
        <span className="issue-title">{issue.title}</span>
        <span className={`priority-badge badge-${issue.priority}`}>
          {issue.priority}
        </span>
      </div>
      
      <p className="issue-desc">{issue.description}</p>
      
      <div className="suggestion-box">
        <div className="suggestion-label">Action Item</div>
        <div className="suggestion-text">{issue.suggestion}</div>
        {issue.html && (
           <code style={{display: 'block', padding: '0.5rem', background: '#000', borderRadius: '4px', fontSize: '11px', marginTop: '10px', color: '#94a3b8', overflowX: 'auto'}}>
             {issue.html}
           </code>
        )}
      </div>
    </motion.div>
  );
}
