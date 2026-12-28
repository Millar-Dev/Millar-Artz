# Work in Progress — implementation report

**Branch:** `ccr-bcc7f0b8-l81zzy` · **Status:** code complete, type-checked
and built. **Database changes applied to production** (approved). Code **not
yet pushed or deployed** — GitHub access is needed (see “What I need from you”).

**Live now, before the code deploys:** `golden-mane` and `the-herd` are
`work_in_progress` in the database. Under the currently-deployed code they read
as “Not for sale” — no price, no Buy — which already removes the “shown as
finished and for sale” problem. The full Work-in-Progress treatment (blur,
badge, “In the Studio”, Enquire) appears the moment the new code deploys.

---

## 1. The problem, and what now happens

Two unfinished paintings were public as finished works for sale:

| Easelbook | Website | ID | Was | Now (after the data update) |
|---|---|---|---|---|
| “Simba” (lion, 60%) | **Golden Mane** | `golden-mane` | Available · US$365, Buy on WhatsApp | **Work in Progress** — blurred preview, no price, no Buy, “Enquire” only |
| “Elephant heard” (80%) | **The Herd** | `the-herd` | Available · US$345, featured on the home page | **Work in Progress** — same, and no longer featured as for-sale |

Both keep their titles, URLs, images, descriptions, dimensions, saved-artwork
links and their stored prices (now held privately).

## 2. What I built

A reusable **`work_in_progress`** status (and `reserved`), with one central
rule-book so every surface agrees — `src/lib/artwork-availability.ts`:
`canPurchase`, `canShowPrice`, `shouldBlurThumbnail`, `canAppearInAvailable`,
`canEnquire`, `canGenerateCommercialOffer`, `primaryCta`, and the public price
stripper `toPublicRow`.

- **Price privacy (the key safeguard).** `listArtworks()` now blanks the price
  of any non-available piece **on the server**, so a work-in-progress piece’s
  private future price never reaches the browser or the hydration payload (CSS
  hiding would still ship the number). Studio screens read the real price via a
  separate admin-only `listArtworksAdmin()`.
- **Gallery cards & Quick View:** a soft 5px blur on the image **only** (title,
  details and badge stay sharp), a legible translucent “Work in Progress”
  badge, no price, no Buy — Save / Share / Open kept. A new availability filter
  (All / Available / Work in Progress / Reserved / Sold).
- **Detail page:** reveals the clear photo, prominent badge, an explanatory
  line (“This painting is still taking shape in the studio…”, which the artist
  can override with a studio note), medium / dimensions / year, **no price or
  Buy**, and a primary **“Enquire about this artwork”** button. Status is shown
  once — never repeated as a price.
- **Home:** completed work leads the hero and “Selected works”; a new **“In the
  Studio”** section shows works in progress, and appears only when there are
  any.
- **Enquiries:** reuse the existing contact flow; a Work-in-Progress intent
  prefills a message about future availability, with **no price and no
  purchase prompt**.
- **Viewing rooms:** a room no longer inherits a non-available piece’s
  catalogue price (an explicit per-room price still works).
- **SEO / structured data:** a work in progress never emits a purchasable
  `Offer`.
- **Studio editor:** the new statuses; a thumbnail-blur on/off toggle; an
  optional public studio note; the private future price (clearly labelled);
  and a **final-artwork confirmation** required before any piece can be marked
  Available — so a price alone can never put an unfinished or brand-new piece
  on the market.
- **Navigation fix (§8):** the discipline cards at the foot of the gallery now
  open their department pages instead of all leading to the same commission
  form.
- **EN / SW** copy for every new label and message; light & dark both handled.

## 3. Database changes

Two SQL files, each with a reverse:

1. `supabase/migrations/20261228_work_in_progress.sql` — widens the `status`
   CHECK constraint to add `work_in_progress` and `reserved`, and adds two
   optional columns `blur_thumbnail` (default true) and `studio_note`. No
   existing row changes. Reverse: `…_down.sql`.
2. `supabase/migrations/20261228_mark_wip_pieces.sql` — the one-time data
   update that sets `golden-mane` and `the-herd` to `work_in_progress`. Reverse:
   `…_down.sql`. **Run #1 first** (the constraint must allow the value).

Both are **reversible**. With your approval, **both have now been applied to
production** (the schema migration recorded in Supabase migration history; the
two-record update verified — prices preserved at 365 / 345 USD, held privately).

## 4. Tests performed, and actual results

- **TypeScript** (`npm run typecheck`): **passes, no errors.**
- **Production build** (`npm run build`): **passes.**
- **Unit tests of the availability rules** (39 assertions, all passing),
  covering `canPurchase` / `canShowPrice`, blur rules, completed-vs-available
  classification, CTA selection, SEO-offer gating, the `fromArtworkRow` mapping
  (including legacy `featured` and unknown statuses), and — most importantly —
  **`toPublicRow` strips the WIP/sold price and keeps the available one, without
  mutating the input.**
- **Visual check at 320 / 360 / 390 / 768 / 1024 / 1440 px, light and dark**,
  using the real compiled CSS and the exact card markup. Confirms: blur is on
  the image only; the badge and caption stay sharp and legible; **no price on a
  work in progress** (reads “Work in Progress”); the available card still shows
  its price and the sold card reads “Sold”; the mat keeps the same dimensions
  blurred or not, so rows stay aligned. (Screenshots sent alongside this
  report.)
- **Lint** (`npm run lint`): the repo has ~1,800 pre-existing Prettier
  formatting findings across files I never touched (e.g. `supabase/seed.mjs`,
  untouched lines of `gallery.tsx`); lint is not part of the build gate. My
  additions follow the files’ existing style. Nothing new of substance.

**What I could not run here, and why:** this cloud container can’t reach
Supabase (its hosts aren’t on the network allowlist) and has no local Postgres
server, so the live app can’t load artwork data here. End-to-end browser checks
of the 20-point list against real data need a **Vercel preview deployment**
(which runs on Vercel’s network and reaches Supabase) with the migration
applied. I can drive that once GitHub access is restored and you approve the
migration.

## 5. Audit (data-separation focus)

I audited every server read of the `artworks` table for private-price leakage:
the only public read that selects `price` is the viewing-room query, and its
usage is now guarded so a non-available piece’s price is never surfaced. All
other public reads strip the price or don’t select it; Studio/certificate reads
are admin-only. **No private-price path remains.** A broader P0–P3 page-by-page
audit (§9) is the natural next pass once this is on a preview; I held it rather
than spend heavily before you’ve seen the feature.

## 6. Rollback

- Code: revert commit `1e2f644`.
- Data/schema: run `…_mark_wip_pieces_down.sql` then (if desired)
  `…_work_in_progress_down.sql`.

## 7. Independent (Codex) review

Not yet performed — I did not want to claim a review that hasn’t happened. I
can hand this to the Codex rescue reviewer for an independent pass if you’d like.

## 8. What I need from you

1. **GitHub access** — the push was refused: “Claude doesn’t have GitHub access
   to Millar-Dev/Millar-Artz for your organization.” An org admin installs/links
   the Claude GitHub App at
   https://github.com/apps/claude/installations/select_target (or reconnect from
   https://claude.ai/customize/connectors). Until then the commit lives only in
   this (ephemeral) container.
2. ~~Approve the database changes~~ — **done** (both applied to production).
3. Once GitHub access is back, I’ll push, deploy a **Vercel preview**, run the
   full 20-point browser checklist on it with the real data, and report before
   any merge to `main` (your chosen path).
