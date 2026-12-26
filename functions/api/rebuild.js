/* The admin panel calls this after new photos or videos are uploaded: Cloudflare builds the site again
   and the new files are copied to Cloudflare. Needs the secret DEPLOY_HOOK (Pages → Settings → Deploy hooks). */
const SB_URL = "https://duqhkbfgcjtgehsfgthm.supabase.co";
const SB_KEY = "sb_publishable_bkM7lqcagvs31WlbuVvbiQ_mADjd4Up"; // public key, same as the website's
export async function onRequestPost({ request, env }) {
  const token = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!token) return Response.json({ error: "login" }, { status: 401 });
  const a = await fetch(`${SB_URL}/rest/v1/rpc/is_admin`, { method: "POST", body: "{}",
    headers: { apikey: SB_KEY, Authorization: "Bearer " + token, "Content-Type": "application/json" } });
  if (!a.ok || (await a.json()) !== true) return Response.json({ error: "admin only" }, { status: 403 });
  if (!env.DEPLOY_HOOK) return Response.json({ error: "DEPLOY_HOOK is not set" }, { status: 500 });
  const r = await fetch(env.DEPLOY_HOOK, { method: "POST" });
  return Response.json({ ok: r.ok }, { status: r.ok ? 200 : 502 });
}
