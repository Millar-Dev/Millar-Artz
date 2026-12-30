import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "share art commission progress, client approval, private client link",
    sw: "mwonyeshe mteja maendeleo, idhini ya mteja, kiungo cha faragha",
  },
  before: {
    en: "Internet, and a project with at least one picture",
    sw: "Intaneti, na mradi wenye angalau picha moja",
  },
  steps: [
    {
      title: { en: "Open the project's menu", sw: "Fungua menyu ya mradi" },
      body: {
        en: "Open the project, tap the three dots at the top right and choose “Share with client”. On a mural the button stands at the top.\nWant a yes from the client? First add what they should approve, for example the sketch, under Client approvals on the project.",
        sw: "Fungua mradi, gusa nukta tatu juu kulia na uchague “Shiriki na mteja”. Kwenye mchoro wa ukutani kitufe kiko juu.\nUnataka mteja akubali kitu? Kwanza ongeza anachopaswa kuidhinisha, kwa mfano mchoro wa awali, chini ya Idhini za mteja kwenye mradi.",
      },
    },
    {
      title: { en: "Choose what they see", sw: "Chagua atakachoona" },
      body: {
        en: "Pick up to 12 pictures. To get a yes, choose one of your approval points, for example the sketch. Otherwise leave it at “Just show progress”. The invoices stay hidden unless you switch them on.",
        sw: "Chagua hadi picha 12. Kupata ndiyo, chagua moja ya hatua zako za idhini, kwa mfano mchoro wa awali. Vinginevyo acha “Onyesha maendeleo tu”. Ankara hazionekani hadi uziwashe.",
      },
      shot: "client-link",
      alt: {
        en: "Choosing pictures, a question and what the client may see",
        sw: "Kuchagua picha, swali na kile mteja anaruhusiwa kuona",
      },
    },
    {
      title: {
        en: "Make the link and send it",
        sw: "Tengeneza kiungo na ukitume",
      },
      body: {
        en: "Choose how long it stays open and the client's language, then tap “Make the link”. Send it with “WhatsApp” or “E-mail”, or tap “Copy”. Do it now: for safety, the same link can't be shown again later.",
        sw: "Chagua kitakaa wazi kwa muda gani na lugha ya mteja, kisha gusa “Tengeneza kiungo”. Kitume kwa “WhatsApp” au “Barua pepe”, au gusa “Nakili”. Fanya sasa: kwa usalama, kiungo hichohicho hakiwezi kuonyeshwa tena baadaye.",
      },
    },
    {
      title: { en: "Read the answer", sw: "Soma jibu" },
      body: {
        en: "The client opens the link in any browser, with no account. If you asked a question, they tap “Approve” or “Ask for a change”. You get a notice, and the answer stands on the project.",
        sw: "Mteja anafungua kiungo kwenye kivinjari chochote, bila akaunti. Kama uliuliza swali, anagusa “Kubali” au “Omba mabadiliko”. Unapata taarifa, na jibu linaonekana kwenye mradi.",
      },
      shot: "client-view",
      alt: {
        en: "What the client sees: the picture, the stage and two answers",
        sw: "Anachoona mteja: picha, hatua na majibu mawili",
      },
    },
  ],
  result: {
    en: "The link listed on the project, with whether it was opened and what the client answered.",
    sw: "Kiungo kwenye orodha ya mradi, na kama kimefunguliwa na mteja amejibu nini.",
  },
  tip: {
    en: "You can ask one question per link. When the sketch is approved, send a new link for the colours.",
    sw: "Unaweza kuuliza swali moja kwa kila kiungo. Mchoro wa awali ukikubaliwa, tuma kiungo kipya kwa ajili ya rangi.",
  },
  trouble: [
    {
      q: {
        en: "I sent it to the wrong person",
        sw: "Nimemtumia mtu asiye sahihi",
      },
      a: {
        en: "Open the project, find the link and tap “Withdraw”. It stops working at once.",
        sw: "Fungua mradi, tafuta kiungo na uguse “Ondoa”. Kinaacha kufanya kazi mara moja.",
      },
    },
    {
      q: {
        en: "It says the free plan allows one open link",
        sw: "Inasema mpango wa bure unaruhusu kiungo kimoja",
      },
      a: {
        en: "Withdraw the old link first, or use Pro.",
        sw: "Ondoa kiungo cha zamani kwanza, au tumia Pro.",
      },
    },
  ],
  open: "/projects",
  next: "publish-your-portfolio",
} satisfies TutorialBody;
