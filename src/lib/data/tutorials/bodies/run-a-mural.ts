import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "mural project app, track mural walls, mural progress, mural painter tools",
    sw: "simamia kazi ya ukutani, fuatilia kuta, maendeleo ya mchoro wa ukutani",
  },
  before: {
    en: "The width and height of each wall, in metres",
    sw: "Upana na urefu wa kila ukuta, kwa mita",
  },
  steps: [
    {
      title: { en: "Start the mural", sw: "Anza mchoro wa ukutani" },
      body: {
        en: "Open “Projects”, tap “Murals” at the top, then “Start a mural”. Choose a quote if you made one, or leave it at “No quote”, add the client and tap “Start the mural”.",
        sw: "Fungua “Miradi”, gusa “Ukutani” juu, kisha “Anza mchoro wa ukutani”. Chagua nukuu kama uliitengeneza, au acha “Hakuna nukuu”, weka mteja na uguse “Anza mchoro”.",
      },
      shot: "murals",
      alt: {
        en: "The list of murals with the walls done on each",
        sw: "Orodha ya michoro ya ukutani na kuta zilizokamilika",
      },
    },
    {
      title: { en: "Add every wall", sw: "Ongeza kila ukuta" },
      body: {
        en: "Open the mural. If your quote already had its walls, check them. If not, tap the first wall and give it a name, a width and a height. Use “Add a wall” for the others. A bigger wall counts for more, so the progress is honest.",
        sw: "Fungua mchoro wa ukutani. Kama nukuu yako tayari ina kuta, zikague. Vinginevyo, gusa ukuta wa kwanza na uweke jina, upana na urefu wake. Tumia “Ongeza ukuta” kuongeza kuta nyingine. Ukuta mkubwa una uzito zaidi, hivyo maendeleo ni ya kweli.",
      },
    },
    {
      title: {
        en: "Record your painting time",
        sw: "Rekodi muda wa kupaka rangi",
      },
      body: {
        en: "On site, choose the wall and tap “Start painting”. Stop it when you finish for the day. Helpers can be added too.",
        sw: "Ukiwa kazini, chagua ukuta na uguse “Anza kupaka rangi”. Isimamishe ukimaliza kwa siku hiyo. Wasaidizi wanaweza kuongezwa pia.",
      },
      shot: "mural",
      alt: {
        en: "A mural with its progress, the painting timer and its walls",
        sw: "Mchoro wa ukutani na maendeleo yake, kipima muda na kuta zake",
      },
    },
    {
      title: { en: "Change a wall's state", sw: "Badilisha hali ya ukuta" },
      body: {
        en: "Tap the state beside a wall and choose “Not started”, “In progress” or “Done”. The bar at the top follows.",
        sw: "Gusa hali iliyo pembeni ya ukuta na uchague “Haujaanza”, “Unaendelea” au “Umekamilika”. Mstari wa juu unafuata.",
      },
    },
    {
      title: { en: "Add photos", sw: "Ongeza picha" },
      body: {
        en: "Under Photos, choose “References”, “Progress” or “Final”, then “Take photo” or “From gallery”.",
        sw: "Chini ya Picha, chagua “Marejeo”, “Maendeleo” au “Mwisho”, kisha “Piga picha” au “Kutoka matunzio”.",
      },
    },
  ],
  result: {
    en: "How many walls are done, how much of the area that is, and the hours it took.",
    sw: "Kuta ngapi zimekamilika, ni sehemu gani ya eneo lote, na saa zilizotumika.",
  },
  tip: {
    en: "“Share with client” at the top makes a private link, so the client can follow the walls without an account.",
    sw: "“Shiriki na mteja” juu hutengeneza kiungo cha faragha, ili mteja afuatilie kuta bila akaunti.",
  },
  trouble: [
    {
      q: {
        en: "The percentage looks wrong",
        sw: "Asilimia inaonekana si sahihi",
      },
      a: {
        en: "A wall without a size doesn't count toward the area. Tap the wall's name and add its width and height.",
        sw: "Ukuta usio na vipimo hauhesabiwi kwenye eneo. Gusa jina la ukuta na uweke upana na urefu wake.",
      },
    },
    {
      q: { en: "Do I need Pro?", sw: "Je, nahitaji Pro?" },
      a: {
        en: "Mural quotes and mural invoices are part of Pro. During the launch offer every Pro feature is free.",
        sw: "Nukuu na ankara za kazi za ukutani ni sehemu ya Pro. Wakati wa ofa ya uzinduzi vipengele vyote vya Pro ni bure.",
      },
    },
  ],
  open: "/projects?view=murals",
  next: "write-and-search-your-journal",
} satisfies TutorialBody;
