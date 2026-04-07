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
      className={`issue-row ${issue.priority}`}
    >
      <div className="issue-main">
        <div className="issue-header">
          <div className="issue-title-group">
            <h3 className="issue-title">{issue.title}</h3>
            <div className="issue-meta">
              <span className="meta-tag">Level: {issue.level}</span>
              <span className="meta-tag">{issue.nodesCount} affected elements</span>
            </div>
          </div>
          <div className="issue-badges">
            <div className="score-badge">
              Score: {issue.score}
            </div>
            <span className={`priority-badge badge-${issue.priority}`}>
              {issue.priority}
            </span>
          </div>
        </div>
        
        <p className="issue-desc">{issue.description}</p>
        
        <div className="suggestion-box">
          <div className="suggestion-label">Action Item</div>
          <div className="suggestion-text">{issue.suggestion}</div>
        </div>

        {issue.aiExplanation && (
          <div className="ai-insight">
            <div className="ai-badge">AI INSIGHT</div>
            
            <div className="insight-section">
              <span className="insight-label">WHY THIS MATTERS</span>
              <p className="insight-text">{issue.aiExplanation.whyItMatters}</p>
            </div>

            <div className="insight-section">
              <span className="insight-label">WHO IS AFFECTED</span>
              <p className="insight-text">{issue.aiExplanation.whoIsAffected}</p>
            </div>

            <div className="insight-section">
              <span className="insight-label">AI RECOMMENDED FIX</span>
              <p className="insight-text" style={{ color: '#e2e8f0', background: 'rgba(0,0,0,0.3)', padding: '0.75rem', borderRadius: '0.5rem', borderLeft: '2px solid #8b5cf6' }}>
                {issue.aiExplanation.howToFix}
              </p>
            </div>
          </div>
        )}

        {issue.nodes.length > 0 && (
          <details className="nodes-details">
            <summary className="nodes-summary">
              View all {issue.nodesCount} affected elements
            </summary>
            <div className="nodes-list">
              {issue.nodes.map((node, i) => (
                <div key={i} className="node-item">
                  <div className="node-selector">
                    <code>{Array.isArray(node.target) ? node.target.join(' > ') : node.target}</code>
                  </div>
                  <pre className="node-code">
                    <code>{node.html}</code>
                  </pre>
                  {node.failureSummary && (
                    <div className="node-failure">{node.failureSummary}</div>
                  )}
                </div>
              ))}
            </div>
          </details>
        )}
      </div>
    </motion.div>
  );
}
