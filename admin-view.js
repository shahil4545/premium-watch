/* 💻 Computer / 📱 Phone preview bar — ADMINS ONLY.
   shop.js loads this file only on a device where an admin login is saved, and the bar
   appears only after the database confirms is_admin(). Customers never load it. */
(async () => {
  const load = src => new Promise((ok, bad) => { const s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = bad; document.head.append(s); });
  try {
    if (!window.supabase) await load("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2");
    const sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { detectSessionInUrl: false } });
    const { data: { session } } = await sb.auth.getSession();
    if (!session) return;
    const { data: ok } = await sb.rpc("is_admin");
    if (ok !== true) return;
  } catch (e) { return; }

  const css = document.createElement("style");
  css.textContent = `
    .av-bar{display:flex;align-items:center;justify-content:center;gap:8px;padding:7px 10px;background:#000;border-bottom:1px solid #3a2b33;font:600 13px/1.2 system-ui,sans-serif;color:#b9a7af}
    .av-bar button{font:inherit;color:#f4efe9;background:#241b20;border:1px solid #3a2b33;border-radius:999px;padding:8px 14px;cursor:pointer}
    .av-bar button[aria-pressed=true]{background:#d4a84b;border-color:#d4a84b;color:#1a1317}
    .av-over{position:fixed;inset:0;z-index:9999;background:#0b080a;display:flex;flex-direction:column}
    .av-stage{flex:1;min-height:0;position:relative;overflow:hidden;display:flex;justify-content:center;align-items:center}
    .av-stage iframe{border:0;background:#1a1317;display:block;flex:none}
    .av-stage.phone iframe{width:390px;height:min(844px,calc(100% - 24px));border-radius:28px;box-shadow:0 0 0 8px #2b2227,0 20px 60px rgba(0,0,0,.7)}
    .av-stage.computer iframe{position:absolute;left:0;top:0;width:1280px;transform-origin:0 0}`;
  document.head.append(css);

  const own = () => innerWidth <= 700 ? "phone" : "computer"; /* what this device shows by itself */
  let over = null, frame = null, stage = null, mode = "";

  const makeBar = () => {
    const bar = document.createElement("div"); bar.className = "av-bar";
    bar.innerHTML = `<span>Admin</span><button type="button" data-v="computer">💻 Computer</button><button type="button" data-v="phone">📱 Phone</button>`;
    bar.onclick = e => { const b = e.target.closest("[data-v]"); if (b) show(b.dataset.v); };
    return bar;
  };
  const mark = () => document.querySelectorAll(".av-bar [data-v]").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === (mode || own())));
  const fit = () => {
    if (!over) return;
    if (mode === "computer") { const k = stage.clientWidth / 1280; frame.style.transform = `scale(${k})`; frame.style.height = stage.clientHeight / k + "px"; }
    else { frame.style.transform = ""; frame.style.height = ""; }
  };
  function show(v) {
    if (v === (mode || own())) return;
    if (v === own()) { /* back to the normal page, staying on whatever was opened in the preview */
      let at = ""; try { at = frame.contentWindow.location.href; } catch (e) {}
      over.remove(); over = frame = stage = null; mode = ""; document.documentElement.style.overflow = "";
      const samePage = at.split("#")[0] === location.href.split("#")[0];
      if (at.startsWith(location.origin) && at !== location.href) { location.href = at; if (!samePage) return; }
      dispatchEvent(new Event("av:back")); /* the admin page loads fresh data */
    } else {
      mode = v;
      if (!over) {
        over = document.createElement("div"); over.className = "av-over";
        stage = document.createElement("div"); frame = document.createElement("iframe"); frame.title = "Preview";
        frame.onload = () => { try { const s = frame.contentDocument.createElement("style"); s.textContent = "html{scrollbar-width:none}"; frame.contentDocument.head.append(s); } catch (e) {} };
        frame.src = location.href; stage.append(frame); over.append(makeBar(), stage); document.body.append(over);
        document.documentElement.style.overflow = "hidden";
      }
      stage.className = "av-stage " + v; fit();
    }
    mark();
  }
  document.body.prepend(makeBar()); mark();
  addEventListener("resize", () => { fit(); mark(); });
})();
