import express from 'express';
import cors from 'cors';
import { chromium, Page } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { AuditResult, AuditIssue, calculatePriority } from '@glance/shared';

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/audit', async (req, res) => {
  const targetUrl = req.query.url as string;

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

    // Process violations
    let high = 0;
    let medium = 0;
    let low = 0;
    const issues: AuditIssue[] = [];

    results.violations.forEach((violation) => {
      const priority = calculatePriority(violation.impact);
      if (priority === 'High') high++;
      if (priority === 'Medium') medium++;
      if (priority === 'Low') low++;

      // We extract a representative node for the suggestion or use the failure summary
      const nodes = violation.nodes;
      const htmlSnippet = nodes[0]?.html || '';
      const suggestion = nodes[0]?.failureSummary || violation.help;

      issues.push({
        id: violation.id,
        title: violation.help,
        description: violation.description,
        priority,
        suggestion,
        html: htmlSnippet,
        target: (nodes[0]?.target as any) || []
      });
    });

    // Sort issues by priority
    issues.sort((a, b) => {
      const order = { High: 3, Medium: 2, Low: 1 };
      return order[b.priority] - order[a.priority];
    });

    const parsedResult: AuditResult = {
      url: targetUrl,
      issues,
      metrics: {
        totalIssues: issues.length,
        high,
        medium,
        low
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
