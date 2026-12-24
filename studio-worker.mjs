// studio.yoguild.com: the Hushi creator studio (apps/creator-web in the app repo). It has an address of its own on purpose: the player
// web app at hushi.yoguild.com offers no Explicit worlds, and the server tells the two apart by address (migration 0235).
// Files: studio-dist/ (not in git), made by build-studio.mjs. Pages of the studio are #/..., so there is one page.
import { closed, inEea } from './eea.mjs';

const HEADERS = {
  'x-robots-tag': 'noindex, nofollow',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
};

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const { pathname } = url;
    const page = (path) => env.ASSETS.fetch(new Request(new URL(path, url), { method: req.method === 'HEAD' ? 'HEAD' : 'GET' }));
    // The closed page's styles, fonts and logo are the site's, under /assets/.
    if (inEea(req) && !pathname.startsWith('/assets/')) return closed(await page('/eu'));

    const res = await env.ASSETS.fetch(req);
    const headers = new Headers(res.headers);
    for (const [name, value] of Object.entries(HEADERS)) headers.set(name, value);
    // no-transform: Cloudflare must not add its visitor counter (addresses carry sign-in codes).
    headers.set('cache-control', res.ok && pathname.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : /\.[^/]+$/.test(pathname) ? 'public, max-age=3600' : 'no-store, no-transform');
    return new Response(res.body, { status: res.status, headers });
  },
};
