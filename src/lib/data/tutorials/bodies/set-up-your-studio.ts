import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "Easelbook settings, change appearance, dark mode, currency, Kiswahili",
    sw: "mipangilio ya Easelbook, badilisha mwonekano, hali ya usiku, sarafu, Kiswahili",
  },
  steps: [
    {
      title: {
        en: "Open Settings and pick your language",
        sw: "Fungua Mipangilio na uchague lugha",
      },
      body: {
        en: "Tap “More” at the bottom right, then “Settings” near the end of the list. To change the language, tap “Language” there first and choose English or Kiswahili. Everything on this page is then easier to find.",
        sw: "Gusa “Zaidi” (More) chini kulia, kisha “Mipangilio” (Settings) karibu na mwisho wa orodha. Kama programu iko kwa Kiingereza, gusa kwanza Language hapo na uchague Kiswahili.",
      },
    },
    {
      title: {
        en: "Add your name, currency and rate",
        sw: "Weka jina, sarafu na kiwango chako",
      },
      body: {
        en: "Under Your studio, tap “Name, currency and rate”. Write your studio's name and what one hour of your work costs. The calculator uses that rate later.",
        sw: "Chini ya Studio yako, gusa “Jina, sarafu na kiwango”. Andika jina la studio yako na bei ya saa yako moja ya kazi. Kikokotoo kitatumia kiwango hicho baadaye.",
      },
      shot: "studio-settings",
      alt: {
        en: "The settings for your studio's name, hourly rate and currency",
        sw: "Mipangilio ya jina la studio, kiwango cha saa na sarafu",
      },
    },
    {
      title: {
        en: "Say how clients pay you",
        sw: "Eleza jinsi wateja wanavyokulipa",
      },
      body: {
        en: "Tap “How clients pay you”, then “Add payment details”. Put in your mobile money or bank number and the name on it. It is printed on your invoices, so clients know where to send the money.",
        sw: "Gusa “Jinsi wateja wanavyokulipa”, kisha “Weka maelezo ya malipo”. Weka namba yako ya pesa kwa simu au ya benki na jina lililosajiliwa. Inachapishwa kwenye ankara zako, ili wateja wajue pa kutuma pesa.",
      },
    },
    {
      title: { en: "Choose a look", sw: "Chagua mwonekano" },
      body: {
        en: "At the top, tap “Change appearance”. Tap a look to try it: Easelbook Studio, Studio Minimal and Creative Spectrum are free. Choose “Day”, “Night” or “Auto”, pick a Home layout, then tap “Apply”. Nothing changes until you do.",
        sw: "Juu, gusa “Badilisha mwonekano”. Gusa mwonekano kuujaribu: Easelbook Studio, Studio Minimal na Creative Spectrum ni bure. Chagua “Mchana”, “Usiku” au “Kifaa”, chagua mpangilio wa Mwanzo, kisha gusa “Tumia”. Hakuna kinachobadilika hadi ufanye hivyo.",
      },
      shot: "appearance",
      alt: {
        en: "The page where you try a look before you use it",
        sw: "Ukurasa wa kujaribu mwonekano kabla ya kuutumia",
      },
    },
  ],
  result: {
    en: "Easelbook in your colours and your language, with your studio's name on your invoices.",
    sw: "Easelbook kwa rangi na lugha yako, na jina la studio yako kwenye ankara.",
  },
  tip: {
    en: "Is the text too small? In Settings, open “Text size and movement”.",
    sw: "Maandishi ni madogo? Kwenye Mipangilio, fungua “Ukubwa wa maandishi na mwendo”.",
  },
  trouble: [
    {
      q: { en: "A look says Pro", sw: "Mwonekano unaonyesha Pro" },
      a: {
        en: "Modern Professional, Gallery Luxe and Soft Contemporary are part of Pro. You can still try them on this page before you decide.",
        sw: "Modern Professional, Gallery Luxe na Soft Contemporary ni sehemu ya Pro. Bado unaweza kuzijaribu kwenye ukurasa huu kabla ya kuamua.",
      },
    },
    {
      q: {
        en: "Do old invoices change currency?",
        sw: "Je, ankara za zamani hubadilika sarafu?",
      },
      a: {
        en: "No. Invoices and quotes you already made keep their own currency.",
        sw: "Hapana. Ankara na nukuu ulizokwisha kutengeneza zinabaki na sarafu zake.",
      },
    },
  ],
  open: "/settings",
  next: "create-a-project",
} satisfies TutorialBody;
