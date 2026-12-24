// hushi.yoguild.com: the site's pages and the player app (_app/), open to everyone outside the EEA. The front page is the site's until a
// browser has opened the app (/play, or any page of it): a cookie remembers that, and "/" is the app from then on.
import { closed, inEea } from './eea.mjs';

const COOKIE = 'hushi_app';
const APP = '/_app';
const NINETY_DAYS = 90 * 24 * 60 * 60;
/** Pages of the site that stay the site's own inside the app too. */
const SITE_PAGE = /^\/(terms|privacy|delete-account|creators)(\/|$)/;
const STUDIO = /^\/creators\/online(?:\/(.*))?$/;

const PRIVATE = {
  'x-robots-tag': 'noindex, nofollow',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'x-content-type-options': 'nosniff',
  'x-frame-options': 'DENY',
};

function redirect(to, cookie) {
  return new Response(null, { status: 302, headers: { ...PRIVATE, location: to, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'set-cookie': cookie } });
}

/** An address that could reach the app's folder directly, however it is written; one that cannot be read counts too. */
function hidden(pathname) {
  try {
    return /^\/+_app(\/|$)/i.test(decodeURIComponent(decodeURIComponent(pathname)));
  } catch {
    return true;
  }
}

const ATTRIBUTES = 'Path=/; HttpOnly; Secure; SameSite=Lax';
const OPENED = `${COOKIE}=1; Max-Age=${NINETY_DAYS}; ${ATTRIBUTES}`;
const opened = (req) => (req.headers.get('cookie') ?? '').split(/;\s*/).includes(`${COOKIE}=1`);

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    const { pathname } = url;
    const asset = (path) => {
      const to = new URL(url);
      to.pathname = path;
      return env.ASSETS.fetch(new Request(to, req));
    };
    // Cloudflare redirects a name with "@" in it to its own spelling (%40), under /_app/: followed here, or the fonts are lost.
    const appFile = async (path) => {
      const res = await asset(APP + path);
      const to = res.status >= 300 && res.status < 400 && res.status !== 304 && res.headers.get('location');
      return to ? asset(new URL(to, url).pathname) : res;
    };

    // The way in from the front page, and from the links of the private trial.
    if (/^\/(play|try)(\/|$)/.test(pathname)) return redirect('/', OPENED);

    // The creator studio has an address of its own (studio-worker.mjs).
    const studio = pathname.match(STUDIO);
    if (studio) return Response.redirect(`https://studio.yoguild.com/${url.search}`, 302);

    // The app's files have no address of their own.
    if (hidden(pathname)) return asset('/no-such-page');
    if (SITE_PAGE.test(pathname) || (pathname === '/' && !opened(req))) return asset(pathname);
    const file = /\.[^/]+$/.test(pathname);
    if (inEea(req)) return file && !pathname.startsWith('/_expo/') ? asset(pathname) : closed(await asset('/eu'));

    if (file) {
      const own = await appFile(pathname);
      if (own.status !== 404) return answer(own, /^\/(_expo\/static|assets)\//.test(pathname) ? 'private, max-age=31536000, immutable' : 'no-cache');
      // The site's own pictures and styles, for its pages. A missing file of the app stays missing: its error page handles that.
      const site = await asset(pathname);
      if (site.status !== 404 || pathname.startsWith('/_expo/') || pathname.startsWith('/assets/')) return site;
    }
    // no-transform: Cloudflare must not add its visitor counter to the app's page (addresses carry sign-in codes).
    const page = answer(await asset(`${APP}/`), 'no-store, no-transform');
    if (!opened(req)) page.headers.append('set-cookie', OPENED);
    return page;
  },
};

function answer(res, cache) {
  const headers = new Headers(res.headers);
  for (const [name, value] of Object.entries({ ...PRIVATE, 'cache-control': res.ok || res.status === 304 ? cache : 'no-store' })) headers.set(name, value);
  return new Response(res.body, { status: res.status, headers });
}
