/* Small square JPG for the WhatsApp preview. The build makes them (/pv/<file>.jpg);
   for a photo added after the last build, the original photo is used. */
const BASE = "https://duqhkbfgcjtgehsfgthm.supabase.co/storage/v1/object/public/";
export async function onRequestGet({ request, env }) {
  const f = new URL(request.url).searchParams.get("f") || "";
  let u; try { u = new URL(f, BASE); } catch (e) {}
  if (!f || !u || !u.href.startsWith(BASE)) return new Response("bad request", { status: 400 });
  const name = u.pathname.split("/").pop();
  const r = await env.ASSETS.fetch(new URL(`/pv/${name}.jpg`, request.url));
  if (r.ok && /^image\//.test(r.headers.get("content-type") || "")) return r;
  return Response.redirect(u.href, 302);
}
