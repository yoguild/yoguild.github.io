// Builds the pages of hushi.yoguild.com from hushi/ into dist-hushi/: /hushi/terms/ becomes /terms/, and so on.
// The player app comes from app-dist/ (not in git) and goes to dist-hushi/_app/, which only the private link opens (hushi-worker.mjs).
// Make it in the app repo, apps/mobile: npx expo export -p web --output-dir <this folder>/app-dist
// Publish: node build-hushi.mjs, then npx wrangler deploy -c wrangler.hushi.jsonc
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const OUT = 'dist-hushi';
const PAGES = { 'hushi/index.html': 'index.html', '404.html': '404.html' };
for (const p of ['creators', 'privacy', 'terms', 'delete-account']) PAGES[`hushi/${p}/index.html`] = `${p}/index.html`;

// The studio runs on its old address until it moves to /studio/ here.
const STUDIO = 'https://yoguild.github.io/hushi/creators/online/';

if (!existsSync('app-dist/index.html')) throw new Error('app-dist/ is missing: publishing now would take the player app offline');
const js = 'app-dist/_expo/static/js/web';
if (readdirSync(js).some((f) => /127\.0\.0\.1:55330/.test(readFileSync(`${js}/${f}`, 'utf8')))) throw new Error('app-dist/ is a build for the local test copy');

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT);
cpSync('assets', `${OUT}/assets`, { recursive: true });
cpSync('app-ads.txt', `${OUT}/app-ads.txt`);
for (const [from, to] of Object.entries(PAGES)) {
  const html = readFileSync(from, 'utf8')
    .replace(/<script>if \(location\.hostname.*?<\/script>\n/, '')
    .replaceAll('href="/"', 'href="https://yoguild.com/"')
    .replaceAll('"/hushi/creators/online/"', `"${STUDIO}"`)
    .replaceAll('https://yoguild.com/hushi/', 'https://hushi.yoguild.com/')
    .replaceAll('https://yoguild.com/assets/', 'https://hushi.yoguild.com/assets/')
    .replaceAll('https://yoguild.com/404.html', 'https://hushi.yoguild.com/404.html')
    .replaceAll('"/hushi/', '"/');
  if (/\/hushi\/(?!creators\/online)/.test(html)) throw new Error(`${from} still has a /hushi/ link`);
  mkdirSync(`${OUT}/${to}`.replace(/\/[^/]+$/, ''), { recursive: true });
  writeFileSync(`${OUT}/${to}`, html);
}
const urls = Object.values(PAGES).filter((p) => p !== '404.html').map((p) => `  <url><loc>https://hushi.yoguild.com/${p.replace('index.html', '')}</loc></url>`);
writeFileSync(`${OUT}/sitemap.xml`, `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`);
writeFileSync(`${OUT}/robots.txt`, 'User-agent: *\nAllow: /\nDisallow: /try/\n\nSitemap: https://hushi.yoguild.com/sitemap.xml\n');
cpSync('app-dist', `${OUT}/_app`, { recursive: true });
console.log(`${OUT}: ${Object.keys(PAGES).length} pages`);
