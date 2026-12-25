// yoguild.com is plain files; this runs only for the contact form (/contact/send). It sends the message to the studio's inbox by email
// and keeps nothing. The inbox's address is the secret CONTACT_TO (this repo is public):
//   npx wrangler secret put CONTACT_TO
// It must be a verified destination address of Cloudflare Email Routing, which is also what makes sending free.

export const REASONS = { bug: 'Bug', billing: 'Gems or billing', account: 'Account', idea: 'Idea', other: 'Something else' };
const MIN = 10;
const MAX = 2000;
const EMAIL = /^[^@\s<>(),;:"\\[\]]+@[^@\s<>(),;:"\\[\]]+\.[^@\s<>(),;:"\\[\]]+$/;

/** The form's fields as a letter, or null when something is missing or odd (the page checks the same before it sends). */
export function readLetter(form) {
  const field = (name) => (typeof form.get(name) === 'string' ? form.get(name).trim() : '');
  // Browsers send line breaks as two characters and count them as one.
  const [about, email, text] = [field('about'), field('email'), field('message').replace(/\r\n?/g, '\n')];
  if (!Object.hasOwn(REASONS, about) || email.length > 254 || !EMAIL.test(email) || text.length < MIN || text.length > MAX) return null;
  return { about: REASONS[about], email, text };
}

const PAGE = { invalid: ['Check the form.', 'Something is missing: what it is about, a message of 10 to 2,000 characters, or your email address.'], busy: ['Too many messages at once.', 'Wait a minute, then send it again.'], failed: ['Your message was not sent.', 'Something went wrong on our side. Try again, or write to support@yoguild.com.'] };
const STATUS = { sent: 200, invalid: 400, busy: 429, failed: 502 };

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
    // Only our own page may send, and only a form's worth of text.
    const size = Number(req.headers.get('content-length')); // 0 when it is not told
    if (req.headers.get('origin') !== url.origin || !size || size > 20_000) return answer(req, 'invalid');

    const form = await req.formData().catch(() => null);
    if (!form) return answer(req, 'invalid');
    // A field people cannot see: whoever filled it is a program, and is told all went well.
    if (form.get('website')) return answer(req, 'sent');
    const letter = readLetter(form);
    if (!letter) return answer(req, 'invalid');

    // Per visitor, and for everyone together, so nobody can flood the inbox. Counts are kept by Cloudflare for a minute.
    const who = req.headers.get('cf-connecting-ip') ?? 'unknown';
    const free = await Promise.all([env.PER_VISITOR.limit({ key: who }), env.EVERYONE.limit({ key: 'all' })]);
    if (free.some((l) => !l.success)) return answer(req, 'busy');

    try {
      await env.EMAIL.send({
        to: env.CONTACT_TO,
        from: { email: 'contact@yoguild.com', name: 'YO Guild contact page' },
        replyTo: letter.email,
        subject: `Contact page: ${letter.about}`,
        text: `${letter.text}\n\n--\nAbout: ${letter.about}\nFrom: ${letter.email} (typed by the visitor, not checked)\nYour reply to this email goes to that address.`,
      });
    } catch (e) {
      console.error('contact page:', e?.code ?? 'no code'); // never the letter or an address
      return answer(req, 'failed');
    }
    return answer(req, 'sent');
  },
};
