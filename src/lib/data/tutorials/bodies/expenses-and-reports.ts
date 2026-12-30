import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "artist expenses, art business profit, profit and loss for artists, export report",
    sw: "matumizi ya msanii, faida ya sanaa, ripoti ya biashara ya sanaa",
  },
  steps: [
    {
      title: { en: "Record what you spend", sw: "Rekodi unachotumia" },
      body: {
        en: "Tap the plus button, then “Record expense”. Write the amount and what it was for, choose a category such as “Materials”, and how you paid.",
        sw: "Gusa kitufe cha kujumlisha, kisha “Rekodi gharama”. Andika kiasi na ilikuwa ya nini, chagua aina kama “Vifaa”, na ulivyolipa.",
      },
      shot: "expense-form",
      alt: {
        en: "Recording an expense, with amount, category and way of paying",
        sw: "Kurekodi gharama, na kiasi, aina na njia ya kulipa",
      },
    },
    {
      title: { en: "Tie it to a project", sw: "Iunganishe na mradi" },
      body: {
        en: "If it was for one piece, open “Project, receipt and notes” and choose the project. You can add a photo of the receipt too. Then tap “Record expense”.",
        sw: "Kama ilikuwa ya kazi moja, fungua “Mradi, risiti na maelezo ya ziada” na uchague mradi. Unaweza pia kuongeza picha ya risiti. Kisha gusa “Rekodi matumizi”.",
      },
    },
    {
      title: { en: "Open your reports", sw: "Fungua ripoti zako" },
      body: {
        en: "Tap “More”, then “Reports”. Choose the dates at the top: a month, a year or all time.",
        sw: "Gusa “Zaidi”, kisha “Ripoti”. Chagua tarehe juu: mwezi, mwaka au muda wote.",
      },
      shot: "reports",
      alt: {
        en: "The report with invoiced, spent, profit and profit margin",
        sw: "Ripoti na ulichotoza, ulichotumia, faida na kiwango cha faida",
      },
    },
    {
      title: {
        en: "See what a figure is made of",
        sw: "Ona takwimu imetokana na nini",
      },
      body: {
        en: "Tap “Invoiced”, “Spent” or “Profit”. You see the invoices or expenses behind it.",
        sw: "Gusa “Ulichotoza”, “Ulichotumia” au “Faida”. Unaona ankara au matumizi yaliyoiunda.",
      },
    },
  ],
  result: {
    en: "What you invoiced, what you spent, and your profit for the dates you chose.",
    sw: "Ulichotoza, ulichotumia, na faida yako kwa tarehe ulizochagua.",
  },
  tip: {
    en: "“Export PDF” saves the report, for example for your accountant or a bank.",
    sw: "“Toa PDF” huhifadhi ripoti, kwa mfano kwa mhasibu wako au benki.",
  },
  trouble: [
    {
      q: {
        en: "Invoiced is more than I received",
        sw: "Nilichotoza ni zaidi ya nilichopokea",
      },
      a: {
        en: "“Invoiced” is what you asked for. Money that hasn't arrived yet is owed to you, and you see it on the Invoices page.",
        sw: "“Ulichotoza” ni kiasi ulichoomba. Pesa ambazo hazijafika bado unadai, na unaziona kwenye ukurasa wa Ankara.",
      },
    },
    {
      q: {
        en: "An amount in another currency is missing",
        sw: "Kiasi cha sarafu nyingine hakionekani",
      },
      a: {
        en: "It is listed under “Not included in these totals”. Easelbook never mixes currencies in one total.",
        sw: "Kimeorodheshwa chini ya “Hazimo kwenye jumla hizi”. Easelbook haichanganyi sarafu kwenye jumla moja.",
      },
    },
  ],
  open: "/reports",
  next: "keep-your-clients",
} satisfies TutorialBody;
