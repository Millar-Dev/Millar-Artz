import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "invoice for artists, art commission invoice, send invoice WhatsApp, quote to invoice",
    sw: "ankara ya msanii, tuma ankara WhatsApp, geuza nukuu kuwa ankara",
  },
  before: {
    en: "Your payment details in Settings, so the invoice says how to pay",
    sw: "Maelezo yako ya malipo kwenye Mipangilio, ili ankara iseme jinsi ya kulipa",
  },
  steps: [
    {
      title: { en: "Start the invoice", sw: "Anza ankara" },
      body: {
        en: "Tap the plus button, then “Create invoice”. If the client already said yes to a quotation, open it under “More”, “Price artwork”, “Quotations” and tap “Make an invoice”: the client and the price come along.",
        sw: "Gusa kitufe cha kujumlisha, kisha “Unda ankara”. Kama mteja amekubali nukuu ya bei, ifungue kwenye “Zaidi”, “Panga bei”, “Nukuu za bei” na uguse “Tengeneza ankara”: mteja na bei vinakuja navyo.",
      },
    },
    {
      title: {
        en: "Choose the client and the work",
        sw: "Chagua mteja na kazi",
      },
      body: {
        en: "Pick the client, or tap “New client”. Write what you are charging for, how many, and the amount. Use “Add another item” for more lines.",
        sw: "Chagua mteja, au gusa “Mteja mpya”. Andika unatoza nini, idadi, na kiasi. Tumia “Ongeza kipengele kingine” kwa mistari zaidi.",
      },
      shot: "invoice-form",
      alt: {
        en: "A new invoice with a client, one item and the total",
        sw: "Ankara mpya na mteja, kipengele kimoja na jumla",
      },
    },
    {
      title: { en: "Set the date to pay by", sw: "Weka tarehe ya kulipa" },
      body: {
        en: "Tap “Dates, tax, discount and notes” to change the due date, or to add tax or a discount. You can leave it closed.",
        sw: "Gusa “Tarehe, kodi, punguzo na maelezo” ili kubadilisha tarehe ya kulipa, au kuongeza kodi au punguzo. Unaweza kuiacha ilivyo.",
      },
    },
    {
      title: { en: "Look at it and send it", sw: "Iangalie na uitume" },
      body: {
        en: "Tap “Save and preview”. You see exactly what the client will get. Send it with “Share”, for example on WhatsApp, with “Email”, or save it with “PDF”.",
        sw: "Gusa “Hifadhi na uhakiki”. Unaona kile hasa mteja atakachopata. Itume kwa “Shiriki”, kwa mfano kwenye WhatsApp, kwa “Barua pepe”, au ihifadhi kwa “PDF”.",
      },
      shot: "invoice-preview",
      alt: {
        en: "The finished invoice with the buttons to send it",
        sw: "Ankara iliyokamilika na vitufe vya kuituma",
      },
    },
  ],
  result: {
    en: "The invoice in “Invoices”, with its number, its state and what is still owed.",
    sw: "Ankara kwenye “Ankara”, na namba yake, hali yake na kiasi kinachodaiwa.",
  },
  tip: {
    en: "The three dots on an invoice also hold “Make a copy”, handy for a client who orders again.",
    sw: "Nukta tatu kwenye ankara zina pia “Tengeneza nakala”, inayofaa mteja akiagiza tena.",
  },
  trouble: [
    {
      q: {
        en: "It says the invoice doesn't say how to pay",
        sw: "Inasema ankara haisemi jinsi ya kulipa",
      },
      a: {
        en: "Tap “Add payment details” right there and put in your mobile money or bank number.",
        sw: "Gusa “Weka maelezo ya malipo” hapohapo na uweke namba yako ya pesa kwa simu au ya benki.",
      },
    },
    {
      q: {
        en: "I made a mistake after sending it",
        sw: "Nimekosea baada ya kuituma",
      },
      a: {
        en: "Tap the three dots and choose “Correct and replace”. The old invoice is kept as replaced, and you send the new one.",
        sw: "Gusa nukta tatu na uchague “Sahihisha na ubadilishe”. Ankara ya zamani inahifadhiwa kama iliyobadilishwa, na unatuma mpya.",
      },
    },
    {
      q: { en: "Do I need Pro?", sw: "Je, nahitaji Pro?" },
      a: {
        en: "Making invoices is part of Pro. During the launch offer every Pro feature is free.",
        sw: "Kutengeneza ankara ni sehemu ya Pro. Wakati wa ofa ya uzinduzi vipengele vyote vya Pro ni bure.",
      },
    },
  ],
  open: "/invoices",
  next: "record-a-payment",
} satisfies TutorialBody;
