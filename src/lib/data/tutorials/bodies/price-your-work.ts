import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "how to price art, art pricing calculator, price a painting, price a mural Tanzania",
    sw: "jinsi ya kupanga bei ya sanaa, kikokotoo cha bei, bei ya mchoro, bei ya mchoro wa ukutani",
  },
  before: {
    en: "A rough idea of your hours and what the materials cost",
    sw: "Makadirio ya saa zako na gharama za vifaa",
  },
  steps: [
    {
      title: { en: "Open the calculator", sw: "Fungua kikokotoo" },
      body: {
        en: "Tap the plus button, then “Price artwork”. Keep “Artwork” chosen at the top. For a wall choose “Mural”, and for work paid by the hour “By time”: those two ask their own questions.",
        sw: "Gusa kitufe cha kujumlisha, kisha “Panga bei ya kazi”. Acha “Kazi za sanaa” ikiwa imechaguliwa juu. Kwa ukuta chagua “Ukutani”, na kwa kazi inayolipwa kwa saa “Kwa muda”: hizo mbili zina maswali yake.",
      },
    },
    {
      title: { en: "Fill in your time", sw: "Jaza muda wako" },
      body: {
        en: "Set your working hours and what an hour of yours is worth. Count the sketch and the varnish too, not only the painting.",
        sw: "Weka saa za kazi na thamani ya saa yako moja. Hesabu mchoro wa awali na vanishi pia, si kupaka rangi tu.",
      },
      shot: "price",
      alt: {
        en: "The calculator with hours, hourly rate and materials",
        sw: "Kikokotoo na saa, kiwango cha saa na vifaa",
      },
    },
    {
      title: { en: "Add the materials", sw: "Ongeza vifaa" },
      body: {
        en: "Write what the canvas, paint and frame cost. The buttons under them add brushes, transport or packaging.",
        sw: "Andika gharama za turubai, rangi na fremu. Vitufe vilivyo chini yake huongeza brashi, usafiri au ufungashaji.",
      },
    },
    {
      title: {
        en: "Say how hard and how urgent it is",
        sw: "Eleza ugumu na uharaka",
      },
      body: {
        en: "Choose “Easy”, “Medium”, “Hard” or “Masterpiece”, and whether the client is in a hurry. Then set the profit you want to keep.",
        sw: "Chagua “Rahisi”, “Wastani”, “Ngumu” au “Kazi bora”, na kama mteja ana haraka. Kisha weka faida unayotaka ibaki.",
      },
    },
    {
      title: { en: "Use the price", sw: "Tumia bei" },
      body: {
        en: "You get three prices: the lowest you should accept, the recommended one, and a premium one. To send it to a client, tap “Save as quotation”, fill in the client, save it and share it. Or tap “Create project with this price”.",
        sw: "Unapata bei tatu: ya chini unayopaswa kukubali, inayopendekezwa, na ya juu. Ili kumtumia mteja, gusa “Hifadhi kama nukuu ya bei”, jaza mteja, ihifadhi na uishiriki. Au gusa “Unda mradi wenye bei hii”.",
      },
      shot: "price-result",
      alt: {
        en: "Three prices, with the recommended one in the middle",
        sw: "Bei tatu, na inayopendekezwa katikati",
      },
    },
  ],
  result: {
    en: "A recommended price, and under it how it was worked out.",
    sw: "Bei inayopendekezwa, na chini yake jinsi ilivyokokotolewa.",
  },
  tip: {
    en: "Put your usual hourly rate in Settings once. The calculator then starts with it every time.",
    sw: "Weka kiwango chako cha saa kwenye Mipangilio mara moja. Kikokotoo kitaanza nacho kila mara.",
  },
  trouble: [
    {
      q: { en: "The price looks too high", sw: "Bei inaonekana kubwa mno" },
      a: {
        en: "Check the hours first, then the difficulty. Under the prices you see your production cost. If you charge less than that, you pay to make the work yourself.",
        sw: "Angalia saa kwanza, kisha ugumu. Chini ya bei unaona gharama ya uzalishaji. Ukitoza chini ya hapo, unalipia kazi mwenyewe.",
      },
    },
    {
      q: {
        en: "How do I price a mural?",
        sw: "Napangaje bei ya mchoro wa ukutani?",
      },
      a: {
        en: "Choose “Mural”, add each wall with its width and height, and go through the costs. Easelbook suggests the paint and the hours. Then tap “Save quote”.",
        sw: "Chagua “Ukutani”, ongeza kila ukuta na upana na urefu wake, na upitie gharama. Easelbook hupendekeza rangi na saa. Kisha gusa “Hifadhi nukuu”.",
      },
    },
  ],
  open: "/calculator",
  next: "send-an-invoice",
} satisfies TutorialBody;
