# MillerArtz — The Living Gallery

Transformation report, 13 December 2026. What was audited, what changed, what
was preserved, and what is still to do. Written so it can be checked against
the live site and the Studio.

## 1. Rollback

- `main` before this work: commit **`b75014c`** ("Easelbook page: launch offer").
  The transformation arrives on `main` as a merge of branch
  `ccr-bcc7f0b8-l81zzy`.
- **Fastest rollback:** Vercel → Deployments → the last deployment before the
  merge → *Promote to Production* (instant, no code change).
- **In git:** `git revert -m 1 <merge commit>` and push — undoes the whole
  transformation in one commit, keeping history.
- No database tables were created, altered or dropped. The only database
  change prepared is the optional security migration in §6, which has its own
  `_down.sql`.

## 2. Preservation

### Protected brand assets — unchanged

| Asset | Where | Status |
| --- | --- | --- |
| MillerArtz mark (arch + keystone), wordmark | `src/components/site/BrandLogo.tsx` | Unchanged geometry and type (Space Grotesk Bold, ARTZ in the accent) |
| Department marks (arch + object in the doorway, department colours) | `BrandLogo.tsx`, `discipline-icons.ts`, `gallery-data.ts` | Unchanged |
| Doorway pattern tile | `public/arch-pattern.svg` | **Restored** — the previous redesign had deleted it |
| Doorway field pattern | `public/arch-field.svg` | **Restored** — the previous redesign had deleted it |
| Favicons, `logo-512.png`, `og-image.png`, `apple-touch-icon.png` | `public/` | Unchanged |
| Brand colours | `src/styles.css` | Warm Ivory `#F7F3EA`, Plum Ink `#2E1620`, Deep Plum, Muted Berry `#8A3350` restored as the foundation; Warm Linen `#E7DED0` and Antique Brass `#B09260` added |

Older brand files deleted in earlier rebrands (before this work) remain
recoverable from git history: `public/wavy-bg.svg` (deleted in 932bc69),
`src/assets/brand/miller-artz-logo-full.jpg` and `…-logo-sign.jpg` (deleted
in 33d0e3e).

### Media inventory

**In the repository (48 files):** 21 original artwork photographs in
`src/assets/gallery/` (the seed copies of the archive), the artist portrait
`src/assets/me-portrait.jpg`, three derivatives of *Silenced* in
`src/assets/home/` (720 px, 1078 px, and the close-up used inside the arch),
16 Easelbook screenshots, video and poster in `public/easelbook/`, and the
brand files above. None were deleted or modified.

**In Supabase Storage (bucket `site-images`, 67 files, 77.7 MB):**

| Group | Files | Where it appears now |
| --- | --- | --- |
| Artwork photographs referenced by an artwork | 27 | Gallery, artwork pages, collections, Selected works, Journal, Commissions examples, View in Your Space |
| Mural "before" photograph | 1 | Home page mural section and Murals page, as a before/after slider |
| About portrait | 1 | About page, home page "Meet the artist", Paintings page artist note |
| Studio photograph | 1 | About page |
| Department media item | 1 | Its department page and the Journal |
| **Not referenced by any record** | **37** | Preserved; listed in **Studio → Media library** (admin only) |

The 37 unreferenced files are 17 iPhone HEIC originals (browsers cannot
display HEIC, so they were probably re-uploaded as JPEG), photographs replaced
when artworks were renamed during the September data clean-up, and
unattached uploads. Their file names are deliberately **not** listed in this
public repository: the bucket serves any file whose path is known. Review them
in the Studio and attach any worth showing to an artwork or a department.

**Nothing was deleted, moved or re-encoded in storage.** Responsive copies
continue to be produced on the fly by Supabase image resizing; originals stay
as uploaded. Artwork is never cropped in grids (whole piece on a mat) and
never stretched.

## 3. What changed

### Visual system (Phase 2)
- Palette back on the brand foundation: ivory walls, plum-ink type, linen mats,
  muted berry for links and the commission button, brass as a decorative accent
  (and as the link colour on the plum band). Night mode uses gallery charcoal
  `#222220`, designed separately rather than inverted.
- Type: Cormorant Garamond for headings, artwork titles (in italic, the way
  catalogues set them) and quotations; Manrope for reading and interface.
  The wordmark keeps Space Grotesk.
- Patterns placed on purpose: the doorway tile along the top of the footer,
  at the foot of the phone menu, on the Collector's Circle membership card and
  beside it on the home page; the berry field in the "Beyond the canvas"
  introduction and as the placeholder for journal notes without a cover.
- Square corners, hairline rules, no glass, glows or gradients; contrast
  checked to WCAG 2.2 AA in both themes (muted text raised to 70 % opacity
  after measuring plum ink on ivory and linen).

### Information architecture
- Bar: **Gallery** (All works, Available now, Murals, categories) · **Explore**
  (the five departments, Learn) · **Journal** · **About** (studio, Contact,
  FAQ) · **Collectors** · **Commissions** (the filled button) · search ·
  currency · language · theme.
- Every existing URL still works. New pages: `/commissions`, `/journal`,
  `/collectors`, `/accessibility` (all in the sitemap, with Kiswahili
  alternates). The Contact page and its form are unchanged.

### Home page
Opening artwork with label and two actions, then — in an order the Studio
controls — Up close, Selected works (hung to scale), Collections (real
categories with ≥2 works), Murals (before/after), Beyond the canvas (five
departments), Meet the artist, From the journal, Collector's Circle,
Commission a piece.

### New and improved functionality
| Feature | Status |
| --- | --- |
| Gallery: search (also from the bar), availability, medium, size and price filters, five sort orders, saved-only view | Done |
| Saved artworks (heart on every piece, list on `/collectors`) — kept in the visitor's browser, no account | Done |
| Full-screen zoom on the original photograph — pinch, wheel, drag, double-tap, keyboard | Done |
| View in Your Space — own photo (never uploaded) or plain wall; drag, resize, rotate; optional calibration from wall width with an explicit "approximate" note; compare pieces; download; remove photo | Done |
| Guided commission request (11 types, only the relevant questions, budget/timeline chips, review, WhatsApp hand-off for reference photos) — same inbox and email alert as Contact | Done |
| Journal built from real content (newest works, published Learn notes, department media, exhibitions/press) | Done |
| Collector's Circle sign-up on `/collectors` (existing subscriber list) | Done |
| Accessibility statement | Done |
| **Studio → Home page editor:** section order and visibility, opening piece, headline/paragraph in English and Kiswahili, Selected works; phone/tablet/desktop preview | Done |
| **Studio → Media library:** every stored file, what uses it, unused files flagged; read-only | Done |
| Paintings-page pickers in the Studio relabelled to what they control | Done |

## 4. Certificates of authenticity (added after the first release)

| Part | Where |
| --- | --- |
| Table `certificates` (new; nothing existing altered) | `supabase/migrations/20261213_certificates.sql` — **run once in the Supabase SQL editor** to switch the feature on; reverse with `…_down.sql` |
| Issue, list, revoke; upload the signature | Studio → Certificates of authenticity |
| Printable A4 certificate (logo, doorway patterns, photograph, particulars, statement, signature or signing line, QR code, check code) | `/studio/certificate/<number>` — signed-in only, never indexed; "Print / Save as PDF" |
| Public check | `/verify` (number + check code, or the QR code) |

- Numbers run per year: `MA-2026-0001`. Each certificate also gets a random
  10-character check code; verifying needs both, so certificates can't be
  listed or guessed.
- Issued only for an artwork in the archive. Its title, year, medium, size and
  photograph are copied onto the certificate at issue, so later edits or a
  rename never change a certificate that has been printed.
- The collector's name and notes are studio-only: never printed, never sent by
  the public check. A revoked certificate stays on record; the public page says
  it was revoked (not why) and the printed copy carries a REVOKED stamp.
- Tested locally end to end with a temporary in-memory store (removed before
  commit): issue → printable page → QR decoded to the right verification
  link → one A4 page in the PDF → public check valid → wrong code refused with
  no details → page refused without sign-in → revoke → public check says
  revoked → stamp on the print. Not yet tested against the production
  database: that needs the migration above.

### Clients and commission management (CRM)

Studio-only. Two new pages sit beside "Site & content" in the Studio bar.

| Part | Where |
| --- | --- |
| Tables `clients`, `commissions`, `client_activities`; adds a nullable `client_id` to `certificates` (nothing else altered) | `supabase/migrations/20261213_crm.sql` — **run once in the Supabase SQL editor**; reverse with `…_down.sql`. Until then both pages say so instead of failing. |
| Commission board: a column per stage (New inquiry → Under review → Consultation → Quotation sent → Awaiting approval → Deposit received → In progress → Awaiting client approval → Completed → Delivered, plus Archived) | `/studio/commissions` |
| Clients: search, kind (collector / commission client / business / other), profile with commissions, timeline, website enquiries, certificates, contact buttons (email, call, WhatsApp), private notes | `/studio/clients` |
| "Track as commission" on each website enquiry in the Studio inbox | Studio → enquiries |

- Each commission has a quotation and currency, deposit asked for, due date,
  brief, the client's own budget wording, and an optional link to the finished
  artwork in the archive. Paid and balance are worked out from recorded
  payments, never typed in.
- Every stage move is written to the timeline automatically and cannot be
  deleted; notes, calls, WhatsApp messages, meetings, quotations and payments
  are added by hand. A quotation entry with an amount updates the quotation.
- The board summary counts active commissions, ones waiting on a yes or a
  deposit, ones due within 14 days, and money still owed per currency.
- Tracking an enquiry finds the client by email (or creates one), opens a
  commission from the request, logs it at the enquiry date and marks the
  enquiry handled. Tracking it twice opens the same commission.
- Clients are archived, never deleted. Nothing here is shown on the public
  site; both pages refuse without sign-in and are never indexed.
- Tested locally end to end with a temporary in-memory store (removed before
  commit): 19 checks — create, stage moves, payments and balance, quotation
  update, undeletable stage entries, summary, enquiry tracking and repeat,
  client profile, notes, archive, sign-in refusal, phone layout, no page
  errors. Not yet tested against the production database: that needs the
  migration above.

### Green glass theme (December 2026)

The site's colours moved from plum and berry to light and dark shades of green
and blue, on the owner's instruction. Logo shape, wordmark and arch are
unchanged, and the logo keeps its berry accent (#8a3350; the lighter rose
#d98ba8 on dark grounds) at the owner's request — token `--brand-accent` in
`src/styles.css`. The original pattern files are kept;
green copies (`public/arch-*-green.svg`) are used instead.

- Light: sage-cream wall `#f1f0e8`, forest ink `#142b26`, forest buttons
  `#1f4a40`. Dark: near-black green `#08130f`, mint accent `#7ccba8`. A green
  glow and a blue glow sit in opposite corners of every page (`site-ground`).
- `glass` / `glass-dark`: frosted, blurred panels with a gradient through them
  — the nav bar, menus, artwork details card and journal cards.
- Nav: inset glass bar — links left, mark centred, round icon buttons (search,
  saved works with a count, theme) and the Commissions pill right.
- Home opening (`HomeHero.tsx`): the opening piece in the arch with a round
  close-up, two-voice headline, and a 01–03 slider of works with price or
  status and a button to each.
- Artwork page (`ArtworkStage.tsx`): a dark stage with the title curved over
  the painting, the previous and next works faint on either side, and a round
  "Next work" button; the details follow below in a glass card.
- Journal: dark opening with the newest piece, its particulars on leader
  lines, and glass cards for new work and notes.
- Buttons are pills; interface corners are rounded; artwork keeps square edges.
- The Easelbook page keeps its own dark-and-gold look.

## 5. Not done — needs decisions, accounts or paid services

These were in the brief and were **not** built in this phase. Nothing on the
site pretends otherwise.

| Item | What it needs |
| --- | --- |
| Shopping bag, checkout, reservations, receipts, order tracking | A payment provider choice and approval (e.g. Pesapal, Flutterwave, DPO, Stripe — fees vary by provider), new tables (orders, reservations), and webhook verification. Today "Buy this piece" hands over to WhatsApp with the payment details already on the page. |
| Customer accounts, client portal, commission progress, private viewing rooms | An authentication decision (Supabase Auth is available at no extra cost on the current plan), new tables with row-level security, and invitation flows. |
| Financial reports, invoices and receipts | Built: clients, stages, quotations and payments (above). Not built: formal invoices/receipts and reports, which overlap with Easelbook. |
| Journal articles written as journal entries (rather than Learn notes) | A `journal_posts` table and Studio panel, or reuse of Learn with a "journal" type. |
| Draft mode, scheduled publishing and version history for the home-page editor | A settings history table. Today changes are live on save; the device preview shows what is saved. |
| Privacy policy and terms & conditions | Owner-approved legal wording. Not written, to avoid inventing legal terms. Shipping and payment link to the existing FAQ answers. |
| Reference-photo uploads in the commission form | A private storage bucket and validated upload endpoint. Today the flow hands over to WhatsApp for photos. |

## 6. Verification (local, with the real artwork records)

- 22 public pages at 1440 px and 390 px, plus dark mode and Kiswahili: HTTP
  200 (404 for the deliberate missing page), no horizontal overflow, no page
  errors.
- 13 functional checks passed by driving the real interface: bar search →
  filtered gallery; filters narrow the list; price sort; save → appears on
  Collectors; zoom opens, zooms by keyboard, closes on Escape; View in Your
  Space upload, calibration note, drag, download, remove; commission flow
  shows only mural questions, correct review, WhatsApp fallback carrying the
  full request; department page opens the flow with its type chosen.
- Studio home-page editor rendered with real data: reorder, show/hide,
  Selected works picks; saving without an admin session is refused by the
  server ("Not authorized").
- `tsc --noEmit` and `npm run build` pass; ESLint reports no new problems in
  changed files (the repository already carried Prettier formatting warnings,
  left untouched in files not rewritten).

**Not verifiable from the development container:** photographs stored in
Supabase (the network blocks the storage host, so they appeared as labelled
stand-ins), the Studio itself end to end (its loader needs the production
database), sending a real enquiry, and Core Web Vitals on the live domain.
Check these on the preview deployment.

## 7. Security

Audit findings (Supabase advisors and policy review):

- All 11 public tables have row-level security with no public policies — the
  public API cannot read them; the site reads only on the server. Good.
- No secrets in the repository or its history (`.env.example` holds
  placeholders only).
- **Fix prepared:** `supabase/migrations/20261213_security_hardening.sql`
  stops anonymous *listing* of the `site-images` bucket (images keep working
  by URL) and removes API execute rights from the `rls_auto_enable()` event
  trigger helper. Run it in the Supabase SQL editor; reverse with the
  `_down.sql` file.
- New code: every new server function that writes is behind the existing
  admin session (`requireAdmin`); the media library is read-only and
  admin-only; the room photo in View in Your Space never leaves the device.

## 8. Manual steps for the owner

1. Run `supabase/migrations/20261213_security_hardening.sql` in the Supabase
   SQL editor.
2. Open **Studio → Home page**, check the order and the opening piece, save.
3. Open **Studio → Media library → Not used yet** and decide what to attach.
4. Have a Kiswahili speaker read the new copy (search the Kiswahili file for
   "The Living Gallery").
5. Run `supabase/migrations/20261213_certificates.sql`, upload a signature in
   Studio → Certificates (a PNG with a transparent background prints best),
   and issue a first certificate.
6. Choose whether to proceed with accounts or checkout (§5).
