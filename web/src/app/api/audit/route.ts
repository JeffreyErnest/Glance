import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

/**
 * Dev rewrites use a short-lived proxy and can ECONNRESET on long Playwright+LLM audits.
 * This route forwards with an explicit timeout (default 20 minutes).
 */
const AUDIT_PROXY_TIMEOUT_MS = Number(
  process.env.AUDIT_PROXY_TIMEOUT_MS ?? 20 * 60 * 1000
);

export async function POST(request: Request) {
  const base = (
    process.env.AUDIT_SERVICE_URL ?? 'http://127.0.0.1:3002'
  ).replace(/\/$/, '');
  const body = await request.text();

  try {
    const res = await fetch(`${base}/api/audit`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      signal: AbortSignal.timeout(AUDIT_PROXY_TIMEOUT_MS),
    });
    const text = await res.text();
    const ct = res.headers.get('content-type') ?? 'application/json; charset=utf-8';
    return new NextResponse(text, {
      status: res.status,
      headers: { 'Content-Type': ct },
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : 'Proxy failed';
    return NextResponse.json(
      {
        error: `Audit proxy: ${msg}. Ensure the audit service is running on ${base} (e.g. npm run dev from repo root).`,
      },
      { status: 502 }
    );
  }
}
