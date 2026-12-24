// Builds studio.yoguild.com into studio-dist/ from the creator studio's build in studio-app/ (neither is in git).
// Make it in the app repo: pnpm --dir apps/creator-web exec vite build --outDir <this folder>/studio-app --emptyOutDir
// Publish: node build-studio.mjs, then npx wrangler deploy -c wrangler.studio.jsonc
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';

const OUT = 'studio-dist';
if (!existsSync('studio-app/index.html')) throw new Error('studio-app/ is missing: build the studio first');
const html = readFileSync('studio-app/index.html', 'utf8');
if (/\/hushi\/creators\/online/.test(html)) throw new Error('studio-app/ is a build for the old address');
const code = readdirSync('studio-app/assets').filter((f) => f.endsWith('.js')).map((f) => readFileSync(`studio-app/assets/${f}`, 'utf8'));
if (!code.some((c) => /https:\/\/[a-z0-9]{20}\.supabase\.co/.test(c))) throw new Error('studio-app/ is not a build for the live server');

rmSync(OUT, { recursive: true, force: true });
cpSync('studio-app', OUT, { recursive: true });

// The closed page, shown to visitors in the EU: the site's styles, and links to the pages at hushi.yoguild.com.
for (const f of ['site.css', 'fonts', 'yoguild-logo.svg', 'favicon.svg', 'apple-touch-icon.png']) cpSync(`assets/${f}`, `${OUT}/assets/${f}`, { recursive: true });
const eu = readFileSync('hushi/eu.html', 'utf8')
  .replace(/<script>if \(location\.hostname.*?<\/script>\n/, '')
  .replaceAll('href="/"', 'href="https://yoguild.com/"')
  .replaceAll('"/hushi/', '"https://hushi.yoguild.com/')
  .replaceAll('https://yoguild.com/hushi/', 'https://hushi.yoguild.com/');
writeFileSync(`${OUT}/eu.html`, eu);
writeFileSync(`${OUT}/404.html`, html);
writeFileSync(`${OUT}/robots.txt`, 'User-agent: *\nDisallow: /\n');
console.log(`${OUT}: ready`);
