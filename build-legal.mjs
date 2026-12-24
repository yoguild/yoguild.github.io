// Puts the legal texts of the app repo (docs/legal/*.md) into the pages here: the article, its contents list and the date.
// Run: node build-legal.mjs <app repo>/docs/legal 12/24/2026
import { readFileSync, writeFileSync } from 'node:fs';

const [dir, date] = process.argv.slice(2);
if (!dir || !/^\d\d\/\d\d\/\d{4}$/.test(date ?? '')) throw new Error('usage: node build-legal.mjs <docs/legal> MM/DD/YYYY');

const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const inline = (t) =>
  t
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/https:\/\/[^\s)]+[^\s).,]/g, '<a href="$&">$&</a>')
    .replace(/[\w.]+@yoguild\.com/g, '<a href="mailto:$&">$&</a>');

/** Headings, paragraphs, and lists (bullets or numbers, one level of bullets inside). Anything else stops the build. */
function article(md) {
  const out = [];
  const toc = [];
  let open = [];
  const close = (to = 0) => {
    while (open.length > to) out.push(`</li></${open.pop()}>`);
  };
  let para = [];
  const flush = () => {
    if (para.length) out.push(`<p>${para.map(inline).join('<br>')}</p>`);
    para = [];
  };
  for (const line of md.split('\n')) {
    const h = /^(##|###) (.+)$/.exec(line);
    const li = /^( {0,3})(-|\d+\.) (.+)$/.exec(line);
    if (h) {
      flush(), close();
      const tag = h[1].length === 2 ? 'h2' : 'h3';
      out.push(`<${tag} id="${slug(h[2])}">${inline(h[2])}</${tag}>`);
      if (tag === 'h2') toc.push(`<li><a href="#${slug(h[2])}">${inline(h[2])}</a></li>`);
    } else if (li) {
      flush();
      const depth = li[1].length >= 2 ? 2 : 1;
      close(depth);
      if (open.length < depth) {
        open.push(li[2] === '-' ? 'ul' : 'ol');
        out.push(`<${open.at(-1)}><li>${inline(li[3])}`);
      } else out.push(`</li><li>${inline(li[3])}`);
    } else if (line.trim() === '') flush(), close();
    else if (/^[#>|`*]/.test(line) && !line.startsWith('**')) throw new Error(`not handled: ${line}`);
    else close(), para.push(line);
  }
  flush(), close();
  return { html: out.join('\n').replace(/\n(<\/?(li|ul|ol)>)/g, '$1'), toc: toc.join('') };
}

for (const name of ['privacy', 'terms', 'delete-account']) {
  const md = readFileSync(`${dir}/${name}.md`, 'utf8').replace(/\r\n/g, '\n').replace(/<!--[\s\S]*?-->/g, '');
  const body = md.slice(md.indexOf('\n', md.indexOf('\n# ') + 1)).replace(/^Last updated:.*\n/m, '');
  if (/\[[A-Z][A-Z ]+\]/.test(body)) throw new Error(`${name}.md still has a [PLACEHOLDER]`);
  const { html, toc } = article(body);
  const file = `hushi/${name}/index.html`;
  let page = readFileSync(file, 'utf8');
  const put = (re, text) => {
    if (!re.test(page)) throw new Error(`${file}: ${re} not found`);
    page = page.replace(re, () => text);
  };
  put(/(?<=<article class="prose">\n)[\s\S]*?(?=\n\s*<\/article>)/, html);
  put(/(?<=<details id="toc"><summary>On this page<\/summary><ol>)[\s\S]*?(?=<\/ol>)/, toc);
  if (/Last updated: /.test(page)) put(/(?<=Last updated: )[\d/]+/, date);
  writeFileSync(file, page);
  console.log(file);
}
