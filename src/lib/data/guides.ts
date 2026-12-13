/**
 * Free business guides for artists (/guides/...). Each one answers a question
 * artists type into search — how to price a commission, a mural, how to
 * invoice — and points to the matching calculator and to Easelbook.
 *
 * Written in both languages here rather than through i18n-sw.ts, because
 * they are long. Bodies use the same plain format as lessons (see Prose):
 * "## " heading, "- " bullet, blank line for a new paragraph.
 *
 * The worked examples match the calculators' starting values, so a reader
 * can open the calculator and see the same numbers.
 */

export type Bi = { en: string; sw: string };

export type Guide = {
  slug: string;
  title: Bi;
  /** Search result description, about 150 characters. */
  description: Bi;
  /** Short line for cards. */
  summary: Bi;
  keywords: Bi;
  tool: "commission" | "mural" | null;
  updated: string;
  body: Bi;
  faqs: { q: Bi; a: Bi }[];
};

export const guidePath = (slug: string) => `/guides/${slug}`;

export const guides: Guide[] = [
  {
    slug: "how-to-price-a-commission",
    title: {
      en: "How to price a commission: a step-by-step guide for artists",
      sw: "Jinsi ya kupanga bei ya kazi ya kuagizwa: mwongozo kwa wasanii hatua kwa hatua",
    },
    description: {
      en: "How much to charge for a painting or art commission: work out your hourly rate, materials, extras and profit, with a worked example in shillings and dollars.",
      sw: "Utoze kiasi gani kwa mchoro au kazi ya kuagizwa: hesabu kiwango chako cha saa, vifaa, gharama za ziada na faida, pamoja na mfano kwa shilingi na dola.",
    },
    summary: {
      en: "Time, materials, extras and profit — a simple formula and a worked example.",
      sw: "Muda, vifaa, gharama za ziada na faida — fomula rahisi na mfano uliofanyiwa kazi.",
    },
    keywords: {
      en: "how to price a commission, how much to charge for a painting, art commission prices, pricing artwork, portrait commission price, artist hourly rate, how to price art",
      sw: "jinsi ya kupanga bei ya mchoro, bei ya kazi ya kuagizwa, bei ya picha ya kuchora, kiwango cha saa cha msanii, how to price a commission",
    },
    tool: "commission",
    updated: "2026-12-13",
    body: {
      en: `Pricing is the question artists ask most, and the one most often answered with a guess. A guess usually means working for less than you think. A simple formula fixes that, and it gives you an answer you can explain to a client.

## The formula

- Your time: hours × your hourly rate
- Plus materials: canvas or paper, paint, brushes you use up
- Plus extras: varnish, framing, packing, delivery, printing references
- = the cost of the piece
- Plus your profit margin, usually 20–50% of the cost
- Plus a rush fee if the client needs it sooner than your normal waiting time
- = the price to quote, rounded to a number you can say out loud

## Step 1: Set your hourly rate

Start from what you need to earn each month, then divide by the hours you actually spend making art — not the hours you are in the studio answering messages and buying supplies. If you need TSh 1,000,000 a month and paint about 100 hours, your rate is TSh 10,000 an hour.

Your rate is not fixed. Raise it when your waiting list grows, when you win awards or features, and when clients stop asking for discounts.

## Step 2: Count your hours honestly

Include sketching and planning, the painting itself, revisions the client asks for, and finishing. Time a few pieces to learn how long each size and style really takes you. Most artists underestimate by a third.

## Step 3: Add materials and extras

Price the materials the piece uses, at what they cost you to replace. Then add the extras people forget: varnish, a frame, bubble wrap and a box, transport or courier, and printing the client's reference photo.

## Step 4: Add your profit

Your hourly rate pays you for your time. Profit pays the studio: new equipment, slow months, training, marketing. A margin of 30% is a sensible start.

## Worked example in shillings

A 50 × 70 cm acrylic portrait:

- Time: 30 hours × TSh 10,000 = TSh 300,000
- Materials: TSh 80,000
- Extras: TSh 20,000
- Cost of the piece: TSh 400,000
- Profit at 30%: TSh 120,000
- Price to quote: TSh 520,000
- Deposit at 50%: TSh 260,000, balance TSh 260,000 on completion

That works out at about TSh 149 per square centimetre. Keep an eye on that number: if your next piece comes out far higher or lower per square centimetre, check your hours.

## Worked example in dollars

A 16 × 20 inch oil commission: 25 hours × US$25 = US$625, materials US$60, extras US$15. Cost US$700, profit at 30% US$210, price US$910.

## Check the price against the market

Look at what artists with similar skill and reach charge where your clients are. If your formula gives a much lower number, your rate is too low. If it gives a much higher one, you may be slower than you think — or you may be ready to charge more.

## Common mistakes

- Pricing by how you feel about the piece on the day
- Forgetting extras and delivery
- Giving a discount before the client has asked for one
- Starting without a deposit
- Charging different prices for the same size and detail

## Put it in writing

Send the price as a written quote with the size, the medium, what is included, the timeline, the deposit and the balance. When the client agrees, the quote becomes your invoice.`,
      sw: `Bei ndilo swali wasanii huuliza zaidi, na mara nyingi hujibiwa kwa kubahatisha. Kubahatisha kwa kawaida humaanisha kufanya kazi kwa malipo madogo kuliko unavyodhani. Fomula rahisi inarekebisha hilo, na inakupa jibu unaloweza kumweleza mteja.

## Fomula

- Muda wako: saa × kiwango chako cha saa
- Ongeza vifaa: turubai au karatasi, rangi, brashi zinazochakaa
- Ongeza gharama za ziada: varnish, fremu, ufungaji, usafirishaji, kuchapisha picha za mfano
- = gharama ya kazi
- Ongeza faida, kwa kawaida 20–50% ya gharama
- Ongeza ada ya haraka kama mteja anaihitaji mapema kuliko muda wako wa kawaida
- = bei ya kunukuu, iliyozungushwa kuwa namba unayoweza kuitamka

## Hatua ya 1: Weka kiwango chako cha saa

Anza na kiasi unachohitaji kupata kila mwezi, kisha gawanya kwa saa unazotumia kweli kuchora — si saa unazokuwa studio ukijibu ujumbe na kununua vifaa. Ukihitaji TSh 1,000,000 kwa mwezi na unachora takriban saa 100, kiwango chako ni TSh 10,000 kwa saa.

Kiwango chako si cha kudumu. Kipandishe orodha ya wanaosubiri inapokua, unaposhinda tuzo au kutangazwa, na wateja wanapoacha kuomba punguzo.

## Hatua ya 2: Hesabu saa zako kwa uaminifu

Jumuisha kuchora rasimu na kupanga, uchoraji wenyewe, marekebisho anayoomba mteja, na umaliziaji. Pima muda wa kazi chache ujue kila ukubwa na mtindo unakuchukua muda gani kweli. Wasanii wengi hukadiria chini kwa theluthi moja.

## Hatua ya 3: Ongeza vifaa na gharama za ziada

Weka bei ya vifaa vinavyotumika kwa gharama ya kuvinunua upya. Kisha ongeza vitu vinavyosahaulika: varnish, fremu, karatasi ya kufungia na boksi, usafiri au courier, na kuchapisha picha ya mfano ya mteja.

## Hatua ya 4: Ongeza faida yako

Kiwango chako cha saa kinakulipa kwa muda wako. Faida inalipa studio: vifaa vipya, miezi migumu, mafunzo, matangazo. Faida ya 30% ni mwanzo mzuri.

## Mfano kwa shilingi

Picha ya akriliki ya 50 × 70 cm:

- Muda: saa 30 × TSh 10,000 = TSh 300,000
- Vifaa: TSh 80,000
- Gharama za ziada: TSh 20,000
- Gharama ya kazi: TSh 400,000
- Faida ya 30%: TSh 120,000
- Bei ya kunukuu: TSh 520,000
- Malipo ya awali ya 50%: TSh 260,000, salio TSh 260,000 kazi ikikamilika

Hii ni takriban TSh 149 kwa sentimita ya mraba. Fuatilia namba hiyo: kama kazi yako inayofuata inatoka juu sana au chini sana kwa sentimita ya mraba, kagua saa zako.

## Mfano kwa dola

Kazi ya mafuta ya inchi 16 × 20: saa 25 × US$25 = US$625, vifaa US$60, gharama za ziada US$15. Gharama US$700, faida ya 30% US$210, bei US$910.

## Linganisha bei na soko

Angalia wasanii wenye ujuzi na umaarufu kama wako wanatoza kiasi gani kule walipo wateja wako. Fomula ikikupa namba ndogo sana, kiwango chako ni kidogo mno. Ikikupa kubwa sana, huenda unatumia muda zaidi kuliko unavyodhani — au uko tayari kutoza zaidi.

## Makosa ya kawaida

- Kuweka bei kwa jinsi unavyojisikia siku hiyo
- Kusahau gharama za ziada na usafirishaji
- Kutoa punguzo kabla mteja hajaomba
- Kuanza kazi bila malipo ya awali
- Kutoza bei tofauti kwa ukubwa na undani uleule

## Iandike

Tuma bei kama nukuu ya maandishi yenye ukubwa, aina ya rangi, kinachojumuishwa, muda, malipo ya awali na salio. Mteja akikubali, nukuu inakuwa ankara yako.`,
    },
    faqs: [
      {
        q: {
          en: "How much should I charge for a commission?",
          sw: "Nitoze kiasi gani kwa kazi ya kuagizwa?",
        },
        a: {
          en: "Add your time (hours × hourly rate), materials and extras, then put a profit margin of around 20–50% on top. For example, 30 hours at TSh 10,000 plus TSh 100,000 of materials and extras, with 30% profit, is TSh 520,000.",
          sw: "Jumlisha muda wako (saa × kiwango cha saa), vifaa na gharama za ziada, kisha weka faida ya takriban 20–50% juu yake. Kwa mfano, saa 30 kwa TSh 10,000 pamoja na TSh 100,000 za vifaa na gharama za ziada, na faida ya 30%, ni TSh 520,000.",
        },
      },
      {
        q: {
          en: "Should I price art by size or by hours?",
          sw: "Nipange bei ya sanaa kwa ukubwa au kwa saa?",
        },
        a: {
          en: "Work it out by hours and costs, then use the price per square centimetre to keep sizes consistent. Collectors expect a bigger piece in the same style to cost more.",
          sw: "Hesabu kwa saa na gharama, kisha tumia bei kwa sentimita ya mraba kuweka ukubwa tofauti sawa. Wanunuzi wanatarajia kazi kubwa ya mtindo uleule igharimu zaidi.",
        },
      },
      {
        q: {
          en: "How much deposit should an artist ask for?",
          sw: "Msanii aombe malipo ya awali kiasi gani?",
        },
        a: {
          en: "Many artists ask for 50% before starting, and the balance before handing over the finished piece. For large jobs, split the rest into instalments tied to stages of the work.",
          sw: "Wasanii wengi huomba 50% kabla ya kuanza, na salio kabla ya kukabidhi kazi iliyokamilika. Kwa kazi kubwa, gawanya kilichobaki kwa awamu kulingana na hatua za kazi.",
        },
      },
    ],
  },
  {
    slug: "how-to-price-a-mural",
    title: {
      en: "How to price a mural: what to charge per job and per square metre",
      sw: "Jinsi ya kupanga bei ya mural: utoze kiasi gani kwa kazi na kwa mita ya mraba",
    },
    description: {
      en: "How much to charge for a mural: labour, paint, equipment, transport, profit and withholding tax, with a worked example and a free mural price calculator.",
      sw: "Utoze kiasi gani kwa mural: kazi, rangi, vifaa, usafiri, faida na kodi ya zuio, pamoja na mfano na kikokotoo cha bei ya mural bure.",
    },
    summary: {
      en: "Days, team, paint, scaffolding and tax — price the whole job, then check per m².",
      sw: "Siku, timu, rangi, jukwaa na kodi — panga bei ya kazi nzima, kisha kagua kwa m².",
    },
    keywords: {
      en: "how to price a mural, how much to charge for a mural, mural cost per square metre, mural pricing, mural quote, wall painting price, muralist rates",
      sw: "jinsi ya kupanga bei ya mural, bei ya mural, bei ya kuchora ukuta, bei kwa mita ya mraba, nukuu ya mural, how to price a mural",
    },
    tool: "mural",
    updated: "2026-12-13",
    body: {
      en: `A mural is a building job as much as an art job. There is a team to pay, paint by the litre, scaffolding, transport, and sometimes tax the client keeps back. Price all of it, or the wall pays you less than you think.

## The formula

- Labour: days on site × (your day rate + each assistant's day rate)
- Plus paint: wall area × coats ÷ coverage per litre × price per litre
- Plus other materials: primer, sealer or varnish, brushes, rollers, tape
- Plus equipment hire: scaffolding, ladders, lifts
- Plus transport for you, the team and the materials
- = the cost of the job
- Plus your profit margin
- Raised for withholding tax, if the client keeps some back
- = the price to quote

## Step 1: Measure the walls

Width × height for each wall, in metres, then add them up. Leave out large windows and doors only if you are not painting around them. Visit the site if you can: the surface matters as much as the size.

## Step 2: Estimate the days

Detail decides how much wall you can paint in a day far more than size does. As a starting point:

- Simple shapes and lettering: about 8 m² a day
- Illustrated: about 4 m² a day
- Detailed: about 2.5 m² a day
- Realistic, highly detailed: about 1.5 m² a day

Add days for priming, for weather, and for travel if the site is far away.

## Step 3: Price your team

Pay yourself a day rate, and each assistant theirs. Feed and transport them if that is the custom where you work, and count it in the cost.

## Step 4: Work out the paint

Litres = area × coats ÷ coverage. Most wall paints cover around 8–12 m² per litre per coat on a smooth, primed wall; rough or porous walls drink more. Round up to whole tins.

## Step 5: Add equipment, transport and profit

Scaffolding and ladders are often the cost artists forget. Then add a profit margin — 30% is a sensible start — for the studio's future.

## Withholding tax

Companies and institutions often keep back a percentage of your fee as withholding tax and pay it to the tax authority for you. If you quote TSh 1,000,000 and the client withholds 5%, only TSh 950,000 reaches you. To keep your take-home the same, divide your price by (1 − the rate). Check the rate that applies to you with your tax authority.

## Worked example in shillings

One wall, 4 × 3 m (12 m²), detailed:

- Labour: 5 days × (TSh 100,000 + one assistant at TSh 40,000) = TSh 700,000
- Paint: 12 m² × 2 coats ÷ 10 m² per litre = 2.4 litres, so 3 litres × TSh 25,000 = TSh 75,000
- Other materials: TSh 100,000
- Scaffolding and ladders: TSh 100,000
- Transport: TSh 50,000
- Cost of the job: TSh 1,025,000
- Profit at 30%: TSh 307,500
- Price to quote: TSh 1,340,000 (about TSh 112,000 per m²)
- Deposit at 50%: TSh 670,000

If the client withholds 5%, quote TSh 1,410,000 instead, so the same amount reaches you.

## Price per square metre is a check, not a method

Clients often ask for a rate per square metre. Give the total for the job, and use the price per m² to compare your own jobs. A flat rate per m² leaves you badly underpaid on detailed walls and overpriced on simple ones.

## Put it in writing

Your mural quote should list the walls and their sizes, what you will paint, the days, who supplies scaffolding and power, the deposit, the instalments and when each is due. Photograph the wall before you start.`,
      sw: `Mural ni kazi ya ujenzi kama ilivyo kazi ya sanaa. Kuna timu ya kulipa, rangi kwa lita, jukwaa (scaffolding), usafiri, na wakati mwingine kodi ambayo mteja anaizuia. Weka bei ya vyote, la sivyo ukuta utakulipa kidogo kuliko unavyodhani.

## Fomula

- Kazi: siku za kazi × (kiwango chako cha siku + kiwango cha siku cha kila msaidizi)
- Ongeza rangi: eneo la ukuta × tabaka ÷ eneo linalofunikwa na lita moja × bei ya lita
- Ongeza vifaa vingine: primer, sealer au varnish, brashi, roller, tepu
- Ongeza kukodi vifaa: jukwaa, ngazi, lifti
- Ongeza usafiri wako, wa timu na wa vifaa
- = gharama ya kazi
- Ongeza faida yako
- Pandisha kwa ajili ya kodi ya zuio, kama mteja anaizuia
- = bei ya kunukuu

## Hatua ya 1: Pima kuta

Upana × urefu wa kila ukuta, kwa mita, kisha jumlisha. Toa madirisha na milango mikubwa tu kama hutachora kuyazunguka. Tembelea eneo ukiweza: aina ya ukuta ni muhimu kama ukubwa wake.

## Hatua ya 2: Kadiria siku

Undani ndio unaoamua unaweza kuchora ukuta kiasi gani kwa siku, zaidi ya ukubwa. Kama mwanzo:

- Maumbo rahisi na maandishi: takriban m² 8 kwa siku
- Michoro ya kawaida: takriban m² 4 kwa siku
- Yenye undani: takriban m² 2.5 kwa siku
- Halisi, yenye undani mkubwa: takriban m² 1.5 kwa siku

Ongeza siku za primer, za hali ya hewa, na za safari kama eneo liko mbali.

## Hatua ya 3: Panga malipo ya timu yako

Jilipe kiwango cha siku, na kila msaidizi chake. Walishe na uwasafirishe kama ndivyo desturi mahali unapofanya kazi, na uihesabu kwenye gharama.

## Hatua ya 4: Hesabu rangi

Lita = eneo × tabaka ÷ eneo linalofunikwa kwa lita. Rangi nyingi za ukuta hufunika takriban m² 8–12 kwa lita kwa kila tabaka kwenye ukuta laini wenye primer; kuta zenye mikwaruzo au zinazonyonya hutumia zaidi. Zungusha juu kuwa makopo kamili.

## Hatua ya 5: Ongeza vifaa, usafiri na faida

Jukwaa na ngazi mara nyingi ndizo gharama wasanii husahau. Kisha ongeza faida — 30% ni mwanzo mzuri — kwa ajili ya mustakabali wa studio.

## Kodi ya zuio

Makampuni na taasisi mara nyingi huzuia asilimia ya malipo yako kama kodi ya zuio na kuilipa kwa mamlaka ya kodi kwa niaba yako. Ukinukuu TSh 1,000,000 na mteja akazuia 5%, ni TSh 950,000 tu zinazokufikia. Ili kubaki na kiasi kilekile, gawanya bei yako kwa (1 − kiwango). Hakikisha kiwango kinachokuhusu na mamlaka ya kodi.

## Mfano kwa shilingi

Ukuta mmoja, 4 × 3 m (m² 12), wenye undani:

- Kazi: siku 5 × (TSh 100,000 + msaidizi mmoja kwa TSh 40,000) = TSh 700,000
- Rangi: m² 12 × tabaka 2 ÷ m² 10 kwa lita = lita 2.4, hivyo lita 3 × TSh 25,000 = TSh 75,000
- Vifaa vingine: TSh 100,000
- Jukwaa na ngazi: TSh 100,000
- Usafiri: TSh 50,000
- Gharama ya kazi: TSh 1,025,000
- Faida ya 30%: TSh 307,500
- Bei ya kunukuu: TSh 1,340,000 (takriban TSh 112,000 kwa m²)
- Malipo ya awali ya 50%: TSh 670,000

Kama mteja anazuia 5%, nukuu TSh 1,410,000 badala yake, ili kiasi kilekile kikufikie.

## Bei kwa mita ya mraba ni kipimo, si njia

Wateja mara nyingi huomba bei kwa mita ya mraba. Toa jumla ya kazi, na tumia bei kwa m² kulinganisha kazi zako mwenyewe. Bei moja kwa m² inakulipa kidogo sana kwenye kuta zenye undani na bei kubwa mno kwenye kuta rahisi.

## Iandike

Nukuu yako ya mural iorodheshe kuta na ukubwa wake, utakachochora, siku, nani analeta jukwaa na umeme, malipo ya awali, awamu na tarehe ya kila moja. Piga picha ukuta kabla ya kuanza.`,
    },
    faqs: [
      {
        q: {
          en: "How much should I charge for a mural?",
          sw: "Nitoze kiasi gani kwa mural?",
        },
        a: {
          en: "Add labour (days × day rates for you and your team), paint, other materials, equipment hire and transport, then add 20–50% profit. A detailed 12 m² wall painted in 5 days might come to about TSh 1,340,000.",
          sw: "Jumlisha kazi (siku × viwango vya siku vyako na vya timu), rangi, vifaa vingine, kukodi vifaa na usafiri, kisha ongeza faida ya 20–50%. Ukuta wa m² 12 wenye undani unaochorwa kwa siku 5 unaweza kufika takriban TSh 1,340,000.",
        },
      },
      {
        q: {
          en: "What is a good price per square metre for a mural?",
          sw: "Bei nzuri kwa mita ya mraba ya mural ni ipi?",
        },
        a: {
          en: "It depends on detail more than anything. Work out the whole job first, then divide by the area. Simple lettering may come to a fraction of the rate for a realistic, detailed wall.",
          sw: "Inategemea undani kuliko kitu kingine. Hesabu kazi nzima kwanza, kisha gawanya kwa eneo. Maandishi rahisi yanaweza kuwa sehemu ndogo ya bei ya ukuta halisi wenye undani.",
        },
      },
    ],
  },
  {
    slug: "how-to-write-an-artist-invoice",
    title: {
      en: "How to write an invoice as an artist (with a simple layout)",
      sw: "Jinsi ya kuandika ankara kama msanii (pamoja na mpangilio rahisi)",
    },
    description: {
      en: "What to put on an artist's invoice: details, artwork description, price, deposit, instalments, payment methods and due dates — with a simple layout you can copy.",
      sw: "Kinachotakiwa kwenye ankara ya msanii: taarifa, maelezo ya kazi, bei, malipo ya awali, awamu, njia za malipo na tarehe — pamoja na mpangilio rahisi wa kunakili.",
    },
    summary: {
      en: "Everything an artist's invoice needs, and a layout to copy.",
      sw: "Kila kitu ankara ya msanii inahitaji, na mpangilio wa kunakili.",
    },
    keywords: {
      en: "artist invoice, how to write an invoice as an artist, art invoice template, invoice for painting, commission invoice, mural invoice, invoice for artists",
      sw: "ankara ya msanii, jinsi ya kuandika ankara, mfano wa ankara, ankara ya mchoro, ankara ya mural, artist invoice",
    },
    tool: null,
    updated: "2026-12-13",
    body: {
      en: `An invoice is a request for payment. A clear one gets paid faster, settles arguments before they start, and gives you a record for your accounts and taxes.

## What every artist's invoice needs

- The word Invoice and an invoice number (MZ-001, MZ-002 …) that never repeats
- The date you send it, and the date payment is due
- Your name or studio name, phone, email and address
- The client's name and contact details
- A description of the work: title, size, medium, and for commissions what was agreed
- The price of each item, and the total
- Any deposit already paid, and the balance still due
- Instalments, if the payment is split, each with its own due date
- How to pay: mobile money number, bank account or Lipa Namba, and the name the account is under
- What reference to use when paying, usually the invoice number

## A simple layout

INVOICE MZ-014 — Date: 13 December 2026 — Due: 20 December 2026

From: your studio name, phone, email
To: client's name, phone

- Portrait commission, acrylic on canvas, 50 × 70 cm — TSh 520,000
- Total: TSh 520,000
- Deposit received 1 December 2026: TSh 260,000
- Balance due: TSh 260,000

Pay by M-Pesa or bank to: account name and number. Use MZ-014 as the reference.

## Quote first, invoice second

Send a quote before you start. When the client accepts it, turn the same details into the invoice so nothing changes along the way.

## Deposits and instalments on the invoice

Show every payment as it arrives and the balance after it. The client sees exactly what is left, and you never have to work it out from messages.

## Send it the way your client reads

A PDF by email is standard for companies. Many private clients would rather get it on WhatsApp. Either way, send it as a document they can keep, not just a message with a number in it.

## Follow up kindly, and on time

A short reminder on the due date is normal and professional. Most late payments are forgotten, not refused.

## Keep a copy of everything

Keep every invoice, and mark it paid with the date and the payment reference. At the end of the year this is your record of income.`,
      sw: `Ankara ni ombi la malipo. Ankara iliyo wazi hulipwa haraka, huzuia mabishano kabla hayajaanza, na hukupa kumbukumbu kwa hesabu na kodi zako.

## Kila ankara ya msanii inahitaji

- Neno Ankara na namba ya ankara (MZ-001, MZ-002 …) isiyojirudia
- Tarehe unayoituma, na tarehe ya mwisho ya malipo
- Jina lako au la studio, simu, barua pepe na anwani
- Jina la mteja na mawasiliano yake
- Maelezo ya kazi: jina, ukubwa, aina ya rangi, na kwa kazi za kuagizwa kilichokubaliwa
- Bei ya kila kitu, na jumla
- Malipo ya awali yaliyokwisha lipwa, na salio linalodaiwa
- Awamu, kama malipo yamegawanywa, kila moja na tarehe yake
- Jinsi ya kulipa: namba ya pesa ya simu, akaunti ya benki au Lipa Namba, na jina la akaunti
- Kumbukumbu ya kutumia wakati wa kulipa, kwa kawaida namba ya ankara

## Mpangilio rahisi

ANKARA MZ-014 — Tarehe: 13 Desemba 2026 — Mwisho wa malipo: 20 Desemba 2026

Kutoka: jina la studio yako, simu, barua pepe
Kwa: jina la mteja, simu

- Picha ya kuagizwa, akriliki kwenye turubai, 50 × 70 cm — TSh 520,000
- Jumla: TSh 520,000
- Malipo ya awali yaliyopokelewa 1 Desemba 2026: TSh 260,000
- Salio linalodaiwa: TSh 260,000

Lipa kwa M-Pesa au benki kwa: jina na namba ya akaunti. Tumia MZ-014 kama kumbukumbu.

## Nukuu kwanza, ankara baadaye

Tuma nukuu kabla ya kuanza. Mteja akiikubali, geuza taarifa zilezile kuwa ankara ili kisibadilike kitu njiani.

## Malipo ya awali na awamu kwenye ankara

Onyesha kila malipo yanapoingia na salio baada yake. Mteja anaona kilichobaki hasa, na hulazimiki kukihesabu kutoka kwenye ujumbe.

## Itume kwa njia mteja wako anayosoma

PDF kwa barua pepe ni kawaida kwa makampuni. Wateja wengi binafsi wangependa kuipata WhatsApp. Kwa njia yoyote, itume kama hati wanayoweza kuitunza, si ujumbe wenye namba tu.

## Fuatilia kwa upole, na kwa wakati

Ukumbusho mfupi siku ya mwisho ya malipo ni kawaida na ni weledi. Malipo mengi yanayochelewa yamesahaulika, hayajakataliwa.

## Weka nakala ya kila kitu

Tunza kila ankara, na iwekee alama imelipwa pamoja na tarehe na kumbukumbu ya malipo. Mwisho wa mwaka hii ndiyo kumbukumbu yako ya mapato.`,
    },
    faqs: [
      {
        q: {
          en: "What should an artist put on an invoice?",
          sw: "Msanii aweke nini kwenye ankara?",
        },
        a: {
          en: "An invoice number, the date and due date, your details and the client's, a description of the artwork, the price, any deposit paid, the balance due, and exactly how to pay.",
          sw: "Namba ya ankara, tarehe na tarehe ya mwisho, taarifa zako na za mteja, maelezo ya kazi ya sanaa, bei, malipo ya awali yaliyolipwa, salio linalodaiwa, na jinsi hasa ya kulipa.",
        },
      },
      {
        q: {
          en: "What is the difference between a quote and an invoice?",
          sw: "Kuna tofauti gani kati ya nukuu na ankara?",
        },
        a: {
          en: "A quote is the price you offer before the work starts. An invoice asks for payment once the client has agreed — for a deposit, an instalment or the balance.",
          sw: "Nukuu ni bei unayotoa kabla kazi haijaanza. Ankara inaomba malipo mteja akishakubali — kwa malipo ya awali, awamu au salio.",
        },
      },
    ],
  },
  {
    slug: "deposits-and-instalments-for-artists",
    title: {
      en: "Deposits and instalments: how artists get paid for commissions",
      sw: "Malipo ya awali na awamu: jinsi wasanii wanavyolipwa kwa kazi za kuagizwa",
    },
    description: {
      en: "How much deposit to ask for, how to split large commissions and murals into instalments, and how to track who has paid — so you never work for free.",
      sw: "Uombe malipo ya awali kiasi gani, jinsi ya kugawa kazi kubwa na mural kwa awamu, na jinsi ya kufuatilia nani amelipa — ili usifanye kazi bure kamwe.",
    },
    summary: {
      en: "How much to take up front, how to split the rest, and how to keep track.",
      sw: "Kiasi cha kuchukua mwanzoni, jinsi ya kugawa kilichobaki, na kufuatilia.",
    },
    keywords: {
      en: "art commission deposit, how much deposit for a commission, instalments for artists, payment plan art commission, mural payment schedule, getting paid as an artist",
      sw: "malipo ya awali ya kazi ya sanaa, awamu za malipo, mpango wa malipo kwa wasanii, kulipwa kama msanii",
    },
    tool: "commission",
    updated: "2026-12-13",
    body: {
      en: `A deposit protects your time and materials. Instalments make larger pieces affordable for the client and keep money coming in for you while you work.

## Why always take a deposit

- It shows the client is serious
- It pays for materials before you buy them
- It protects you if the client disappears halfway
- It lets you plan your month

## How much to ask for

- Small and medium commissions: 50% to start, 50% before handover
- Large paintings: 40–50% to start, the rest in one or two stages
- Murals: 30–50% to start, so you can buy paint and hire scaffolding, then instalments tied to progress
- New clients, or work only they can use (a portrait of their family): consider asking for more up front

## Tie instalments to stages, not dates

A clear schedule for a mural might be: 50% to start, 30% when the outline is on the wall, 20% on completion before the scaffolding comes down. The client pays as they see progress; you never get too far ahead of the money.

## Write it down before you start

Put the deposit, each instalment and what triggers it in the quote. When the client agrees, every payment request refers back to that agreement.

## Track every payment

Record each payment the day it arrives: amount, date, how it was paid and the reference. The balance should always be one number you can send in a sentence. If the client withholds tax, record that separately from the cash you received.

## When a payment is late

Send a polite reminder with the amount and how to pay. Pause the work if the agreement says so, and say so kindly. Do not hand over finished work until it is paid in full.

## Refunds and cancellations

Agree in advance what happens if the client cancels. A common rule: the deposit covers work and materials already used and is not refunded after work has started.`,
      sw: `Malipo ya awali yanalinda muda na vifaa vyako. Awamu zinafanya kazi kubwa ziweze kumudiwa na mteja na zinakuletea fedha wakati unafanya kazi.

## Kwa nini uchukue malipo ya awali kila mara

- Yanaonyesha mteja yuko makini
- Yanalipia vifaa kabla hujavinunua
- Yanakulinda mteja akipotea katikati
- Yanakuwezesha kupanga mwezi wako

## Uombe kiasi gani

- Kazi ndogo na za kati: 50% kuanza, 50% kabla ya kukabidhi
- Michoro mikubwa: 40–50% kuanza, kilichobaki kwa hatua moja au mbili
- Mural: 30–50% kuanza, ili uweze kununua rangi na kukodi jukwaa, kisha awamu kulingana na maendeleo
- Wateja wapya, au kazi ambayo ni wao tu wanaweza kuitumia (picha ya familia yao): fikiria kuomba zaidi mwanzoni

## Unganisha awamu na hatua, si tarehe

Ratiba wazi ya mural inaweza kuwa: 50% kuanza, 30% mchoro wa awali ukiwa ukutani, 20% kazi ikikamilika kabla jukwaa halijaondolewa. Mteja analipa anapoona maendeleo; hutangulii fedha sana.

## Iandike kabla ya kuanza

Weka malipo ya awali, kila awamu na kinachoianzisha kwenye nukuu. Mteja akikubali, kila ombi la malipo linarejea makubaliano hayo.

## Fuatilia kila malipo

Rekodi kila malipo siku yanapoingia: kiasi, tarehe, njia ya malipo na kumbukumbu. Salio liwe namba moja unayoweza kutuma kwa sentensi moja. Kama mteja anazuia kodi, irekodi kando na fedha taslimu ulizopokea.

## Malipo yakichelewa

Tuma ukumbusho wa upole wenye kiasi na jinsi ya kulipa. Simamisha kazi kama makubaliano yanasema hivyo, na useme kwa upole. Usikabidhi kazi iliyokamilika hadi ilipwe yote.

## Kurejesha fedha na kusitisha

Kubalianeni mapema kinachotokea mteja akisitisha. Kanuni ya kawaida: malipo ya awali yanalipia kazi na vifaa vilivyokwisha tumika na hayarudishwi baada ya kazi kuanza.`,
    },
    faqs: [
      {
        q: {
          en: "How much deposit should I ask for a commission?",
          sw: "Niombe malipo ya awali kiasi gani kwa kazi ya kuagizwa?",
        },
        a: {
          en: "50% before starting is common for paintings, with the balance before handover. For murals, 30–50% up front and the rest in instalments tied to progress.",
          sw: "50% kabla ya kuanza ni kawaida kwa michoro, na salio kabla ya kukabidhi. Kwa mural, 30–50% mwanzoni na kilichobaki kwa awamu kulingana na maendeleo.",
        },
      },
      {
        q: {
          en: "Should I refund a deposit if the client cancels?",
          sw: "Nirudishe malipo ya awali mteja akisitisha?",
        },
        a: {
          en: "Agree it in writing beforehand. Many artists keep the deposit once work has started, because it covers time and materials already spent.",
          sw: "Kubalianeni kwa maandishi mapema. Wasanii wengi hubaki na malipo ya awali kazi ikishaanza, kwa sababu yanalipia muda na vifaa vilivyokwisha tumika.",
        },
      },
    ],
  },
  {
    slug: "track-art-income-expenses-profit",
    title: {
      en: "How to track your art income, expenses and profit",
      sw: "Jinsi ya kufuatilia mapato, matumizi na faida ya sanaa yako",
    },
    description: {
      en: "A simple system for artists to record income and expenses, see real profit and margin, and get ready for tax — in a notebook, a spreadsheet or an app.",
      sw: "Mfumo rahisi kwa wasanii kurekodi mapato na matumizi, kuona faida halisi na kiwango chake, na kujiandaa kwa kodi — kwenye daftari, spreadsheet au programu.",
    },
    summary: {
      en: "Revenue, expenses, net profit and margin — what to record and why.",
      sw: "Mapato, matumizi, faida halisi na kiwango — cha kurekodi na kwa nini.",
    },
    keywords: {
      en: "art business accounting, track art income, artist expenses, artist profit, bookkeeping for artists, art business finances, profit margin for artists",
      sw: "hesabu za biashara ya sanaa, kufuatilia mapato ya msanii, matumizi ya msanii, faida ya msanii, uhasibu kwa wasanii",
    },
    tool: null,
    updated: "2026-12-13",
    body: {
      en: `Being busy is not the same as making money. The only way to know whether your art business is growing is to write down what comes in and what goes out.

## Four numbers to know

- Revenue: everything you invoiced in the period
- Collected: the cash that actually reached you
- Expenses: everything you spent to run the studio
- Net profit: revenue minus expenses — and profit margin, net profit as a percentage of revenue

## What counts as an expense

- Materials: paint, canvas, paper, brushes
- Equipment: easels, projectors, ladders, a camera
- Studio rent, power and internet
- Transport and delivery
- Assistants and helpers
- Printing, framing and packaging
- Marketing: printing, adverts, exhibition fees
- Phone and data for client work

## Record it the same day

Write down each payment and each expense on the day: date, amount, what it was for, and which job it belongs to. Keep receipts — a photo on your phone is enough.

## Look at profit per job

Totals tell you how the year went. Profit per job tells you what to do next: which kinds of work pay best, which clients cost you more than they bring in, and whether your prices still cover your costs.

## Revenue is not cash

An invoice is not money until it is paid. Keep invoiced and collected separate, so you always know what you are still owed.

## Once a month, review

- What came in, what went out, what you kept
- Which invoices are overdue
- Whether your materials costs are rising — if so, update your prices

## Ready for tax

Clean records of income and expenses make tax time far easier, and show clearly any tax a client withheld on your behalf. Ask your tax authority or an accountant what applies to you.

## Notebook, spreadsheet or app

Any of them works if you use it every day. A notebook is quick but hard to total; a spreadsheet adds up for you; an app built for artists can link each payment to its invoice and job and draw the reports for you.`,
      sw: `Kuwa na kazi nyingi si sawa na kupata fedha. Njia pekee ya kujua kama biashara yako ya sanaa inakua ni kuandika kinachoingia na kinachotoka.

## Namba nne za kujua

- Mapato: kila kitu ulichotolea ankara katika kipindi
- Yaliyokusanywa: fedha taslimu zilizokufikia kweli
- Matumizi: kila kitu ulichotumia kuendesha studio
- Faida halisi: mapato toa matumizi — na kiwango cha faida, faida halisi kama asilimia ya mapato

## Kinachohesabika kama matumizi

- Vifaa vya kuchorea: rangi, turubai, karatasi, brashi
- Vifaa: easel, projector, ngazi, kamera
- Kodi ya studio, umeme na intaneti
- Usafiri na usafirishaji
- Wasaidizi
- Kuchapisha, fremu na ufungaji
- Matangazo: kuchapisha, matangazo, ada za maonyesho
- Simu na data kwa kazi za wateja

## Rekodi siku hiyohiyo

Andika kila malipo na kila matumizi siku hiyo: tarehe, kiasi, kwa ajili ya nini, na kazi inayohusika. Tunza risiti — picha kwenye simu yako inatosha.

## Angalia faida kwa kila kazi

Jumla zinakuambia mwaka ulikwendaje. Faida kwa kila kazi inakuambia ufanye nini baadaye: aina gani ya kazi inalipa zaidi, wateja gani wanakugharimu zaidi kuliko wanavyoleta, na kama bei zako bado zinalipia gharama zako.

## Mapato si fedha taslimu

Ankara si fedha mpaka ilipwe. Tenganisha zilizotolewa ankara na zilizokusanywa, ili ujue kila wakati bado unadai kiasi gani.

## Mara moja kwa mwezi, kagua

- Kilichoingia, kilichotoka, ulichobaki nacho
- Ankara zipi zimepitisha muda
- Kama gharama za vifaa zinapanda — kama ndivyo, sasisha bei zako

## Tayari kwa kodi

Kumbukumbu safi za mapato na matumizi zinarahisisha sana wakati wa kodi, na zinaonyesha wazi kodi yoyote mteja aliyozuia kwa niaba yako. Uliza mamlaka ya kodi au mhasibu kinachokuhusu.

## Daftari, spreadsheet au programu

Chochote kinafanya kazi ukikitumia kila siku. Daftari ni la haraka lakini ni gumu kujumlisha; spreadsheet inajumlisha kwa ajili yako; programu iliyotengenezwa kwa wasanii inaweza kuunganisha kila malipo na ankara na kazi yake na kukutolea ripoti.`,
    },
    faqs: [
      {
        q: {
          en: "How do artists calculate profit?",
          sw: "Wasanii wanahesabuje faida?",
        },
        a: {
          en: "Net profit is revenue minus all expenses for the same period. Profit margin is net profit divided by revenue, as a percentage.",
          sw: "Faida halisi ni mapato toa matumizi yote ya kipindi kilekile. Kiwango cha faida ni faida halisi ikigawanywa kwa mapato, kama asilimia.",
        },
      },
      {
        q: {
          en: "What expenses can an artist track?",
          sw: "Msanii anaweza kufuatilia matumizi gani?",
        },
        a: {
          en: "Materials, equipment, studio rent and power, transport, assistants, framing and packaging, marketing, and phone and data used for work.",
          sw: "Vifaa vya kuchorea, vifaa, kodi ya studio na umeme, usafiri, wasaidizi, fremu na ufungaji, matangazo, na simu na data zinazotumika kwa kazi.",
        },
      },
    ],
  },
];

export const guideBySlug = (slug: string) =>
  guides.find((g) => g.slug === slug);
