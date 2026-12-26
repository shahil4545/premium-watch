/* Runs one of the api/*.js handlers (written for Vercel) on Cloudflare Pages. */
export async function run(handler, context, query) {
  const { request, env } = context;
  if (!globalThis.process) globalThis.process = { env: {} };
  for (const [k, v] of Object.entries(env)) if (typeof v === "string") process.env[k] = v; /* the handlers read process.env */
  const req = {
    method: request.method,
    headers: Object.fromEntries(request.headers),
    query: { ...Object.fromEntries(new URL(request.url).searchParams), ...(query || {}) },
    body: ["GET", "HEAD"].includes(request.method) ? undefined : await request.text()
  };
  const headers = new Headers(); let status = 200, body = null;
  const res = {
    setHeader(k, v) { headers.set(k, v); return res; },
    status(n) { status = n; return res; },
    send(b) { body = b; return res; },
    json(o) { headers.set("Content-Type", "application/json; charset=utf-8"); body = JSON.stringify(o); return res; },
    end(b) { if (b !== undefined) body = b; return res; }
  };
  await handler(req, res);
  return new Response(body, { status, headers });
}
