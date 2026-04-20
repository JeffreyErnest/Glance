import path from 'path';
import { config as loadEnv } from 'dotenv';

loadEnv({ path: path.resolve(__dirname, '../../.env') });

import express from 'express';
import cors from 'cors';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { capturePageContent } from './capture';
import { buildAuditPayload, chunkText } from './chunk';
import { buildAxeContextForPrompt } from './axeToIssues';
import { runAccessibilityAuditWithGemini } from './llm';
import { buildAuditResult } from './validate';
import { summarizeIssues } from '@glance/shared';

const app = express();
app.use(
  cors({
    origin: true,
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type'],
  })
);
app.use(express.json());

const HTML_MAX = parseInt(process.env.AUDIT_HTML_MAX_CHARS || '200000', 10);
const CSS_MAX = parseInt(process.env.AUDIT_CSS_MAX_CHARS || '80000', 10);
const CHUNK_MAX = parseInt(process.env.AUDIT_CHUNK_MAX_CHARS || '120000', 10);
const GOTO_TIMEOUT_MS = parseInt(
  process.env.AUDIT_GOTO_TIMEOUT_MS || '30000',
  10
);

app.post('/api/audit', async (req, res) => {
  const { url: targetUrl } = req.body as { url?: string };

  if (!targetUrl || typeof targetUrl !== 'string' || !/^https?:\/\//i.test(targetUrl.trim())) {
    return res
      .status(400)
      .json({ error: 'Valid URL is required (http or https)' });
  }

  const url = targetUrl.trim();
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return res.status(503).json({
      error:
        'GEMINI_API_KEY is not set. Add it to the environment to run AI audits.',
    });
  }

  let browser: Awaited<ReturnType<typeof chromium.launch>> | undefined;
  try {
    console.log(`Starting audit for: ${url}`);
    
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
    });
    const page = await context.newPage();

    console.log('Navigating to page...');
    await page.goto(url, {
      waitUntil: 'networkidle',
      timeout: GOTO_TIMEOUT_MS,
    });

    console.log('Running Axe analysis...');
    const axeResults = await new AxeBuilder({ page }).analyze();
    const axeContextJson = buildAxeContextForPrompt(axeResults);

    console.log('Capturing page content (HTML/CSS)...');
    const capture = await capturePageContent(page, {
      htmlMaxChars: HTML_MAX,
      cssMaxChars: CSS_MAX,
    });

    const truncationNotes: string[] = [];
    if (capture.htmlTruncated) {
      truncationNotes.push(`HTML truncated to ${HTML_MAX} characters.`);
    }
    if (capture.cssTruncated) {
      truncationNotes.push(`CSS truncated to ${CSS_MAX} characters.`);
    }
    if (capture.cssBlockedHrefs.length > 0) {
      truncationNotes.push(
        `${capture.cssBlockedHrefs.length} stylesheet(s) could not be inlined (CORS or security).`
      );
    }

    console.log('Creating payload and chunks...');
    const payload = buildAuditPayload(capture);
    const chunks = chunkText(payload, CHUNK_MAX, url);

    console.log(`Sending ${chunks.length} chunk(s) to Gemini API (parallel)...`);
    const validated = await runAccessibilityAuditWithGemini({
      apiKey,
      pageUrl: url,
      chunks,
      truncationNotes,
      axeContextJson,
      passesCount: axeResults.passes.length,
    });
    console.log('Audit complete.');

    const notesExtra = `Axe reported ${axeResults.violations.length} violation(s); report text is AI-generated from axe + page snapshot.`;
    const summary = summarizeIssues(validated.issues, [
      validated.summary.notes,
      notesExtra,
    ]
      .filter(Boolean)
      .join(' ')
      .trim() || undefined,
      axeResults.passes.length);

    res.json(
      buildAuditResult(url, {
        issues: validated.issues,
        summary,
      })
    );
  } catch (error: unknown) {
    const message =
      error instanceof Error ? error.message : 'Failed to complete audit';
    console.error('Audit failed:', error);
    res.status(500).json({ error: message });
  } finally {
    if (browser) {
      await browser.close().catch(() => undefined);
    }
  }
});

const PORT = process.env.PORT || 3002;
const server = app.listen(PORT, () => {
  console.log(`Audit service running on port ${PORT}`);
});
// Long-running Playwright + LLM work; avoid default socket timeouts closing the response.
server.setTimeout(0);
