import type { Page } from 'playwright';

/** Same-origin CSS only; cross-origin stylesheets are listed but not inlined. */
export interface PageCapture {
  html: string;
  htmlTruncated: boolean;
  /** Concatenated CSS text from accessible rules, capped */
  cssText: string;
  cssTruncated: boolean;
  /** hrefs of stylesheets we could not read (e.g. CORS) */
  cssBlockedHrefs: string[];
  /** Lightweight hints for keyboard / scripting (not full JS bundles) */
  jsHints: JsHints;
}

export interface JsHints {
  elementsWithOnclick: number;
  elementsWithOnclickSampleSelectors: string[];
  elementsWithOnkeydown: number;
  roleButtonWithoutKeyboardSample: string[];
  tabindexPositiveCount: number;
  tabindexPositiveSample: string[];
}

const DEFAULT_HTML_MAX = 200_000;
const DEFAULT_CSS_MAX = 80_000;
const SAMPLE_LIMIT = 8;

/**
 * Loads `url` with Playwright (caller owns browser/page), returns serialized DOM and best-effort CSS/JS hints.
 * Truncation flags indicate incomplete input for the model; callers should mention this in prompts or summary.notes.
 */
export async function capturePageContent(
  page: Page,
  options?: { htmlMaxChars?: number; cssMaxChars?: number }
): Promise<PageCapture> {
  const htmlMax = options?.htmlMaxChars ?? DEFAULT_HTML_MAX;
  const cssMax = options?.cssMaxChars ?? DEFAULT_CSS_MAX;

  const rawHtml = await page.evaluate(() => document.documentElement.outerHTML);
  const htmlTruncated = rawHtml.length > htmlMax;
  const html = htmlTruncated ? rawHtml.slice(0, htmlMax) : rawHtml;

  const { cssText, cssTruncated, cssBlockedHrefs } = await extractCssContext(
    page,
    cssMax
  );
  const jsHints = await extractJsHints(page);

  return {
    html,
    htmlTruncated,
    cssText,
    cssTruncated,
    cssBlockedHrefs,
    jsHints,
  };
}

async function extractCssContext(
  page: Page,
  maxChars: number
): Promise<{
  cssText: string;
  cssTruncated: boolean;
  cssBlockedHrefs: string[];
}> {
  return page.evaluate(
    ({ maxChars: cap }) => {
      const blocked: string[] = [];
      const chunks: string[] = [];
      let total = 0;
      let truncated = false;

      for (let i = 0; i < document.styleSheets.length; i++) {
        const sheet = document.styleSheets[i];
        try {
          const rules = sheet.cssRules;
          if (!rules) continue;
          for (let j = 0; j < rules.length; j++) {
            const text = rules[j].cssText;
            if (total + text.length > cap) {
              const rest = cap - total;
              if (rest > 0) chunks.push(text.slice(0, rest));
              truncated = true;
              return {
                cssText: chunks.join('\n'),
                cssTruncated: truncated,
                cssBlockedHrefs: blocked,
              };
            }
            chunks.push(text);
            total += text.length;
          }
        } catch {
          const href = sheet.href;
          if (href) blocked.push(href);
        }
      }
      return {
        cssText: chunks.join('\n'),
        cssTruncated: truncated,
        cssBlockedHrefs: blocked,
      };
    },
    { maxChars }
  );
}

async function extractJsHints(page: Page): Promise<JsHints> {
  return page.evaluate(
    ({ sampleLimit }) => {
      const onclickEls = Array.from(
        document.querySelectorAll('[onclick]')
      ) as HTMLElement[];
      const onkeydownEls = Array.from(
        document.querySelectorAll('[onkeydown]')
      ) as HTMLElement[];

      function selectorFor(el: HTMLElement): string {
        if (el.id) return `#${CSS.escape(el.id)}`;
        const tag = el.tagName.toLowerCase();
        const cls = el.className && typeof el.className === 'string'
          ? '.' + el.className.trim().split(/\s+/).slice(0, 2).map((c) => CSS.escape(c)).join('.')
          : '';
        return `${tag}${cls}` || tag;
      }

      const roleButtonWithoutKeyboard: HTMLElement[] = [];
      document.querySelectorAll('[role="button"]').forEach((n) => {
        const el = n as HTMLElement;
        const tag = el.tagName.toLowerCase();
        const nativelyActivatable =
          tag === 'button' || tag === 'a' || tag === 'input';
        const hasKey =
          el.hasAttribute('onkeydown') ||
          el.hasAttribute('onkeyup') ||
          el.hasAttribute('onkeypress');
        if (!nativelyActivatable && !hasKey) roleButtonWithoutKeyboard.push(el);
      });

      const tabindexPositive: HTMLElement[] = [];
      document.querySelectorAll('[tabindex]').forEach((n) => {
        const v = parseInt((n as HTMLElement).getAttribute('tabindex') || '0', 10);
        if (v > 0) tabindexPositive.push(n as HTMLElement);
      });

      return {
        elementsWithOnclick: onclickEls.length,
        elementsWithOnclickSampleSelectors: onclickEls
          .slice(0, sampleLimit)
          .map(selectorFor),
        elementsWithOnkeydown: onkeydownEls.length,
        roleButtonWithoutKeyboardSample: roleButtonWithoutKeyboard
          .slice(0, sampleLimit)
          .map(selectorFor),
        tabindexPositiveCount: tabindexPositive.length,
        tabindexPositiveSample: tabindexPositive
          .slice(0, sampleLimit)
          .map(selectorFor),
      };
    },
    { sampleLimit: SAMPLE_LIMIT }
  );
}
