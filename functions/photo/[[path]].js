/* /photo/<watch id> or /photo/<watch id>/<colour>: the photo link in the WhatsApp order message */
import handler from "../../api/w.js";
import { run } from "../../lib/run.js";
export const onRequest = c => {
  const [id = "", color = ""] = (c.params.path || []).map(x => { try { return decodeURIComponent(x); } catch (e) { return x; } });
  return run(handler, c, { id, color });
};
