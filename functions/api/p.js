import handler from "../../api/p.js";
import { run } from "../../lib/run.js";
export const onRequest = c => run(handler, c);
