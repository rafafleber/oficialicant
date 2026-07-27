import { withVercelContext } from './_lib/context.js';
import { ok, storageConfigured } from './_lib/core.js';
async function handler() { return ok({service:'ICANT Master',time:new Date().toISOString(),storageConfigured:storageConfigured()}); }

export default { fetch: (request) => withVercelContext(request, handler) };
