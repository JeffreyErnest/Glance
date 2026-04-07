import express from 'express';
import cors from 'cors';
import { chromium, Page } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { AuditResult, AuditIssue, calculatePriority, calculateScore } from '@glance/shared';
import { enrichIssuesWithAI } from './gemini';

const app = express();
app.use(cors());
app.use(express.json());

// Set Gemini API Key from provided value if not in env
process.env.GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'AIzaSyDHVgTDeWCrAJKNpSCfIPOQSbP1gxycn2k';

app.post('/api/audit', async (req, res) => {
  const { url: targetUrl } = req.body;

  if (!targetUrl || !targetUrl.startsWith('http')) {
    return res.status(400).json({ error: 'Valid URL is required (http/https)' });
  }

  try {
    console.log(`Starting audit for: ${targetUrl}`);
    const browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 }
    });
    const page = await context.newPage();

    // Go to URL and wait for network to be mostly idle.
    await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30000 });

    // Run axe-core
    const results = await new AxeBuilder({ page }).analyze();
    await browser.close();

    // Process violations for the UI
    const issues: AuditIssue[] = results.violations.map(violation => {
      const nodes = violation.nodes;
      const { score, level } = calculateScore(violation.impact || null, violation.tags, nodes.length);
      const priority = calculatePriority(score);
      
      return {
        id: violation.id,
        title: violation.help,
        description: violation.description,
        priority,
        suggestion: nodes[0]?.failureSummary || violation.help,
        html: nodes[0]?.html || '',
        target: (nodes[0]?.target as any) || [],
        score,
        level,
        nodesCount: nodes.length,
        nodes: nodes.map(node => ({
          html: node.html,
          target: node.target,
          failureSummary: node.failureSummary
        }))
      };
    });

    // Sort issues by score descending (high score first)
    issues.sort((a, b) => b.score - a.score);

    // AI Enrichment
    const enrichedIssues = await enrichIssuesWithAI(issues);

    const parsedResult: AuditResult = {
      url: targetUrl,
      issues: enrichedIssues,
      metrics: {
        totalIssues: enrichedIssues.length,
        high: enrichedIssues.filter(i => i.priority === 'High').length,
        medium: enrichedIssues.filter(i => i.priority === 'Medium').length,
        low: enrichedIssues.filter(i => i.priority === 'Low').length
      }
    };

    console.log(`Audit complete for ${targetUrl}: found ${issues.length} issues.`);
    res.json(parsedResult);

  } catch (error: any) {
    console.error('Audit failed:', error);
    res.status(500).json({ error: error.message || 'Failed to complete audit' });
  }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`Audit service running on port ${PORT}`);
});
