/* Needs the secrets SHIPROCKET_EMAIL and SHIPROCKET_PASSWORD in the Cloudflare Pages project. */
import handler from "../../api/shiprocket.js";
import { run } from "../../lib/run.js";
export const onRequest = c => run(handler, c);
