# The look of yoguild.com and the Hushi page

For the public site only. The Hushi app has its own rules (`apps/mobile/DESIGN_SYSTEM.md` in the app repo); they do not apply here, and these do not apply there. Owner's choice, 2026-12-25.

## What it is

- **Places.** Every section stands in one painted place from a Hushi world. The words sit on a soft tint taken from that place; the picture is clear on the phone's side. `assets/places.css` holds each place's picture and tint (`.at-<name>`).
- **One phone.** On wide screens one phone stays in view from the first screen to "You can die", changes sides, and shows what the words talk about. The next place opens out of it.
- **A real story.** The page follows Ren's letter in *P.S. I Hate You*. His, Kaito's and Sora's lines are from a real playthrough, shortened. Do not invent lines and call them real.

## Rules

- Muted, natural colours. No black grounds, no bright flat colours.
- The YO Guild logo is flat and still. Never 3D, never turned into something else.
- The first screen says what Hushi is and shows the chat. Story comes after.
- Real app screens, not pages full of cast pictures.
- Type: Gabarito for titles and front pages, Geist for long text and inside the phone, Kalam only for handwriting.
- Text over a picture keeps at least 4.5:1, measured with the words hidden.
- Reduced motion: fades only. Without scripts every section still shows its own place, words and buttons.

## Claims that must stay true

- "No ads in your browser" is only true of the web app. The Android app has a few; in a chat an ad only plays when the player chooses to watch one, so say "none will interrupt a conversation".
- New stories start paused. "World moves on" is unlocked with gems, per story.
- Dying exists only in some worlds, and coming back can cost gems: never call it free. The three worlds under "You can die" have `player_can_die` on in their live records (2026-12-26): check that before swapping one.
- A world's current pictures are the ones its live record names, which may differ from `cover.webp`.

- "What Hushi AI is" (home page) tells Google and visitors what the app does, what Google sign-in is used for, and that intimate pictures of real people are not allowed. It must match the privacy policy and the terms (section 5). Google's login name check reads it, so do not remove it.

- Creators page: 10 drafts, five places, the first three editor reads free and then 200 gems for three, Build with AI 250 gems, figures from ten stories on. These are settings in the app's database, so check them there before changing a number.
- Creators earn gems from gifts, to spend in Hushi. Cashing out is planned but not built: the page neither promises it nor says it cannot happen (owner, 2026-12-25).

## The creators page

One studio window stays in view instead of the phone, with a reader's phone in front of it: what the writer typed, beside what a reader got. `creators.css` sits on top of `hushi.css`; `creators.js` opens the places the same way as `hushi.js` (that part is copied, so change both). The studio pictures (`assets/screens/studio-*.webp`, `-s` for phones) are the real studio with *P.S. I Hate You* in it, on a local test copy. Show nothing past Chapter 2 and no secrets.

## Adding a place

Draw it 2560x1440 without people or text, soften the colours, save `assets/places/<name>.webp` (1920x1080) and `<name>-s.webp` (780x1083, the middle), add both lines with a tint to `places.css`, then give the section `class="at-<name>"` and `data-place="<name>"`.
