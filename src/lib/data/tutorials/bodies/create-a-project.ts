import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "create art project, commission tracker, artwork progress photos, art project app",
    sw: "tengeneza mradi wa sanaa, fuatilia kazi ya mteja, picha za maendeleo",
  },
  steps: [
    {
      title: { en: "Tap the plus button", sw: "Gusa kitufe cha kujumlisha" },
      body: {
        en: "It is in the middle at the bottom of every page. Choose “Create project”. If the work is for a client, choose “New commission” instead: it asks who, how much and by when.",
        sw: "Kiko katikati chini ya kila ukurasa. Chagua “Unda mradi”. Kama kazi ni ya mteja, chagua “Kazi mpya ya mteja” badala yake: inauliza nani, bei gani na lini.",
      },
      shot: "create-menu",
      alt: {
        en: "The menu that opens from the plus button",
        sw: "Menyu inayofunguka kutoka kwenye kitufe cha kujumlisha",
      },
    },
    {
      title: { en: "Give it a photo or a name", sw: "Weka picha au jina" },
      body: {
        en: "One of the two is enough. Everything else can wait, and you can change it later. Then tap “Start this piece”.",
        sw: "Kimoja kati ya viwili kinatosha. Mengine yanaweza kusubiri, na unaweza kuyabadilisha baadaye. Kisha gusa “Anza kazi hii”.",
      },
      shot: "project-form",
      alt: {
        en: "The page for a new project, with a photo and a working title",
        sw: "Ukurasa wa mradi mpya, na picha na jina la muda",
      },
    },
    {
      title: {
        en: "Add progress as you work",
        sw: "Ongeza maendeleo unapofanya kazi",
      },
      body: {
        en: "Open the project and tap “Add progress”. Take a photo, write how many minutes you worked, and tap “Save progress”. The photos line up by date, so you see the piece grow.",
        sw: "Fungua mradi na uguse “Ongeza maendeleo”. Piga picha, andika dakika ulizofanya kazi, na uguse “Hifadhi maendeleo”. Picha zinajipanga kwa tarehe, hivyo unaona kazi inavyokua.",
      },
      shot: "progress",
      alt: {
        en: "Adding a photo and the time you worked",
        sw: "Kuongeza picha na muda uliofanya kazi",
      },
    },
    {
      title: {
        en: "Move it to its next stage",
        sw: "Isogeze hatua inayofuata",
      },
      body: {
        en: "Next to the coloured bar, tap “Change” and choose where the work is now: Started, In Progress, Completed or Delivered. The dates are filled in for you.",
        sw: "Pembeni ya mstari wa rangi, gusa “Badilisha” na uchague kazi iko wapi sasa: Imeanza, Inaendelea, Imekamilika au Imewasilishwa. Tarehe zinajazwa zenyewe.",
      },
    },
  ],
  result: {
    en: "Your artwork in “Projects”, with its photo and a coloured bar that shows how far it is.",
    sw: "Kazi yako kwenye “Miradi”, na picha yake na mstari wa rangi unaoonyesha umefika wapi.",
  },
  tip: {
    en: "“Start from a template” fills in the usual stages, for example for a portrait or an exhibition.",
    sw: "“Anza kutoka kwenye kiolezo” hujaza hatua za kawaida, kwa mfano za picha ya mtu au maonyesho.",
  },
  trouble: [
    {
      q: {
        en: "Where do I put the client and the price?",
        sw: "Naweka wapi mteja na bei?",
      },
      a: {
        en: "While you create it, tap “Client, price and deadline”. Later, open the project and choose “Client and selling”.",
        sw: "Unapounda mradi, gusa “Mteja, bei na tarehe ya mwisho”. Baadaye, fungua mradi na uchague “Mteja na mauzo”.",
      },
    },
    {
      q: {
        en: "It says the free plan is full",
        sw: "Inasema mpango wa bure umejaa",
      },
      a: {
        en: "The free plan holds up to 10 projects. Pro has no limit. Nothing you saved is taken away.",
        sw: "Mpango wa bure una hadi miradi 10. Pro haina kikomo. Hakuna ulichohifadhi kinachoondolewa.",
      },
    },
  ],
  open: "/projects",
  next: "price-your-work",
} satisfies TutorialBody;
