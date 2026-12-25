// yoguild.com is plain files; this runs only for the contact form (/contact/send). It sends the message to the studio's inbox by email
// and keeps nothing. The inbox's address is the secret CONTACT_TO (this repo is public):
//   npx wrangler secret put CONTACT_TO
// It must be a verified destination address of Cloudflare Email Routing, which is also what makes sending free.

export const REASONS = { bug: 'Bug', billing: 'Gems or billing', account: 'Account', idea: 'Idea', other: 'Something else' };
const MIN = 10;
const MAX = 2000;
const FILES = 3;
const BYTES = 2 * 1024 * 1024; // all files together. Measured live 2026-12-25: 2 MB takes 18 s, 3 MB 21 s, and the mail service hangs up at 30 s (4 MB)
const EMAIL = /^[^@\s<>(),;:"\\[\]]+@[^@\s<>(),;:"\\[\]]+\.[^@\s<>(),;:"\\[\]]+$/;

/** The form's fields as a letter, or null when something is missing or odd (the page checks the same before it sends). */
export function readLetter(form) {
  const field = (name) => (typeof form.get(name) === 'string' ? form.get(name).trim() : '');
  // Browsers send line breaks as two characters and count them as one.
  const [about, email, text] = [field('about'), field('email'), field('message').replace(/\r\n?/g, '\n')];
  if (!Object.hasOwn(REASONS, about) || email.length > 254 || !EMAIL.test(email) || text.length < MIN || text.length > MAX) return null;
  return { about: REASONS[about], email, text };
}

/** What a file really is, by its first bytes: its name and the browser's word for it prove nothing. */
const KINDS = [
  ['jpg', 'image/jpeg', (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  ['png', 'image/png', (b) => b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47],
  ['webp', 'image/webp', (b) => String.fromCharCode(...b.subarray(0, 4), ...b.subarray(8, 12)) === 'RIFFWEBP'],
  ['pdf', 'application/pdf', (b) => String.fromCharCode(...b.subarray(0, 5)) === '%PDF-'],
];

/** Text has no such mark: it must be named .txt or .md and read as plain text (the first 64 KB, to stay quick). It leaves as text, whatever is in it. */
function textKind(name, bytes) {
  const ext = /\.(txt|md)$/i.exec(name)?.[1].toLowerCase();
  if (!ext) return null;
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(0, 65536), { stream: true });
    return /[\x00-\x08\x0e-\x1f]/.test(text) ? null : [ext, 'text/plain'];
  } catch {
    return null;
  }
}

/** The form's files, ready for the email, or null when one may not come along. */
export async function readFiles(form) {
  const files = form.getAll('files').filter((f) => typeof f !== 'string' && f.size > 0); // an empty picker sends one file of 0 bytes
  if (files.length > FILES || files.reduce((n, f) => n + f.size, 0) > BYTES) return null;
  const out = [];
  for (const f of files) {
    const content = await f.arrayBuffer();
    const bytes = new Uint8Array(content);
    const kind = KINDS.find(([, , is]) => is(bytes.subarray(0, 12))) ?? textKind(f.name, bytes);
    if (!kind) return null;
    const name = f.name.replace(/\.[^.]*$/, '').replace(/[^\p{L}\p{N} _-]+/gu, ' ').trim().slice(0, 60) || 'file';
    out.push({ filename: `${out.length + 1} ${name}.${kind[0]}`, type: kind[1], disposition: 'attachment', content });
  }
  return out;
}

const PAGE = { invalid: ['Check the form.', 'Something is missing: what it is about, a message of 10 to 2,000 characters, or your email address.'], files: ['Those files cannot come along.', 'Add up to 3 files, 2 MB together: pictures (JPG, PNG or WebP), PDF, TXT or MD.'], busy: ['Too many messages at once.', 'Wait a minute, then send it again.'], failed: ['Your message was not sent.', 'Something went wrong on our side. Try again, or write to support@yoguild.com.'] };
const STATUS = { sent: 200, invalid: 400, files: 400, busy: 429, failed: 502 };

/** The page's script reads the code; a browser without scripts gets a page. */
function answer(req, code) {
  const headers = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
  if (req.headers.get('accept')?.includes('application/json')) return Response.json({ code }, { status: STATUS[code], headers });
  if (code === 'sent') return new Response(null, { status: 303, headers: { ...headers, location: '/contact/sent/' } });
  const [title, text] = PAGE[code];
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title><body style="margin:0;padding:12vh 8vw;background:#36445a;color:#f4ebdd;font:20px/1.5 'Trebuchet MS',system-ui,sans-serif"><h1>${title}</h1><p>${text}</p><p>Go back in your browser: what you wrote should still be there.</p>`,
    { status: STATUS[code], headers: { ...headers, 'content-type': 'text/html; charset=utf-8' } },
  );
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname !== '/contact/send') return env.ASSETS.fetch(req);
    if (req.method !== 'POST') return Response.redirect(`${url.origin}/contact/`, 303);
    // Only our own page may send, and only a form's worth of text and files.
    const size = Number(req.headers.get('content-length')); // 0 when it is not told
    if (req.headers.get('origin') !== url.origin || !size || size > BYTES + 20_000) return answer(req, 'invalid');

    // Per visitor, and for everyone together, so nobody can flood the inbox. Counts are kept by Cloudflare for a minute.
    const who = req.headers.get('cf-connecting-ip') ?? 'unknown';
    // One after the other: a visitor who is over their own limit must not use up everyone's.
    if (!(await env.PER_VISITOR.limit({ key: who })).success || !(await env.EVERYONE.limit({ key: 'all' })).success) return answer(req, 'busy');

    const form = await req.formData().catch(() => null);
    if (!form) return answer(req, 'invalid');
    // A field people cannot see: whoever filled it is a program, and is told all went well.
    if (form.get('website')) return answer(req, 'sent');
    const letter = readLetter(form);
    if (!letter) return answer(req, 'invalid');
    const attachments = await readFiles(form);
    if (!attachments) return answer(req, 'files');

    const bytes = attachments.reduce((n, a) => n + a.content.byteLength, 0);
    const from = Date.now();
    try {
      await env.EMAIL.send({
        to: env.CONTACT_TO,
        from: { email: 'contact@yoguild.com', name: 'YO Guild contact page' },
        replyTo: letter.email,
        subject: `Contact page: ${letter.about}`,
        text: `${letter.text}\n\n--\nAbout: ${letter.about}\nFrom: ${letter.email} (typed by the visitor, not checked)\n${attachments.length ? `Files: ${attachments.length}, from a stranger. Open them with care.\n` : ''}Your reply to this email goes to that address.`,
        ...(attachments.length ? { attachments } : {}),
      });
    } catch (e) {
      // Never the letter or an address.
      console.error('contact page:', e?.code ?? 'no code', String(e?.message).replace(/\S+@\S+/g, '<address>').slice(0, 300), `files ${attachments.length}, ${bytes} bytes, ${Date.now() - from} ms`);
      return answer(req, 'failed');
    }
    return answer(req, 'sent');
  },
};
