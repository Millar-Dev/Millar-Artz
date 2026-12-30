import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "record payment, invoice deposit, instalments, receipt for art sale",
    sw: "rekodi malipo, malipo ya awali, awamu, risiti ya mauzo ya sanaa",
  },
  before: {
    en: "Internet, and the invoice the money is for",
    sw: "Intaneti, na ankara inayohusika na pesa hizo",
  },
  steps: [
    {
      title: { en: "Find the invoice", sw: "Tafuta ankara" },
      body: {
        en: "Open “Invoices” and tap “Record payment” on the invoice the client paid.",
        sw: "Fungua “Ankara” na uguse “Rekodi malipo” kwenye ankara ambayo mteja amelipa.",
      },
    },
    {
      title: { en: "Write how much arrived", sw: "Andika kiasi kilichofika" },
      body: {
        en: "The full balance is already filled in. For a part of it, tap “Half” or type the amount. “After this payment” shows what stays.",
        sw: "Salio lote limeshajazwa. Kwa sehemu yake, gusa “Nusu” au andika kiasi. “Baada ya malipo haya” inaonyesha kinachobaki.",
      },
      shot: "payment",
      alt: {
        en: "Recording a payment, with the amount, date and way of paying",
        sw: "Kurekodi malipo, na kiasi, tarehe na njia ya kulipa",
      },
    },
    {
      title: { en: "Say when and how", sw: "Eleza lini na kwa njia gani" },
      body: {
        en: "Choose the day, then how it was paid: “Cash”, “Bank Transfer”, “M-Pesa”, “Tigo Pesa”, “Airtel Money” and others. You can mark it as a deposit, an instalment or the balance.",
        sw: "Chagua siku, kisha njia ya kulipa: “Taslimu”, “Benki”, “M-Pesa”, “Tigo Pesa”, “Airtel Money” na nyinginezo. Unaweza kuiweka kama malipo ya awali, awamu au salio.",
      },
    },
    {
      title: { en: "Save it", sw: "Hifadhi" },
      body: {
        en: "The button at the bottom says how much you are recording. Tap it once and wait for the page to close.",
        sw: "Kitufe cha chini kinaonyesha kiasi unachorekodi. Kiguse mara moja na usubiri ukurasa ufunge.",
      },
    },
  ],
  result: {
    en: "The invoice says Paid, or Partially paid with what is left. Your income and reports follow.",
    sw: "Ankara inaonyesha imelipwa, au imelipwa sehemu na kilichobaki. Mapato na ripoti zako zinafuata.",
  },
  tip: {
    en: "Open the invoice and tap “Receipt” beside the payment. You can send that to the client.",
    sw: "Fungua ankara na uguse “Risiti” pembeni ya malipo. Unaweza kumtumia mteja.",
  },
  trouble: [
    {
      q: {
        en: "I typed the wrong amount",
        sw: "Niliandika kiasi kisicho sahihi",
      },
      a: {
        en: "Open the invoice, find the payment in the payment history and tap “Correct”.",
        sw: "Fungua ankara, tafuta malipo kwenye historia ya malipo na uguse “Rekebisha”.",
      },
    },
    {
      q: { en: "It won't save", sw: "Haihifadhi" },
      a: {
        en: "Recording a payment needs internet, so that the same money is never counted twice. Connect and try again.",
        sw: "Kurekodi malipo kunahitaji intaneti, ili pesa ileile isihesabiwe mara mbili. Unganisha intaneti na ujaribu tena.",
      },
    },
  ],
  open: "/invoices",
  next: "expenses-and-reports",
} satisfies TutorialBody;
