// Hushi is not offered in the European Union and the European Economic Area (owner, 2026-12-24): the player app and the creator studio
// show eu.html there. The website, privacy policy, terms and delete-account page stay open. Cloudflare tells the visitor's country.
const EEA = new Set('AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO'.split(' '));

export const inEea = (req) => EEA.has(req.cf?.country);

/** 451: unavailable for legal reasons. Never cached: the next visitor may be somewhere else. */
export function closed(page) {
  const headers = new Headers(page.headers);
  for (const [name, value] of Object.entries({ 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff', 'x-frame-options': 'DENY' })) headers.set(name, value);
  headers.delete('etag');
  return new Response(page.body, { status: 451, headers });
}
