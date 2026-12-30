import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "artist journal app, art diary, search notes, private journal",
    sw: "shajara ya msanii, andika maelezo, tafuta kwenye shajara",
  },
  steps: [
    {
      title: { en: "Open your journal", sw: "Fungua shajara yako" },
      body: {
        en: "Tap “More” and choose “Journal”. Only you can see what is in it.",
        sw: "Gusa “Zaidi” na uchague “Shajara”. Ni wewe tu unayeona kilichomo.",
      },
    },
    {
      title: { en: "Write a few words", sw: "Andika maneno machache" },
      body: {
        en: "Tap “New entry”. Write your thoughts, and add a title, photos or how it felt if you like. You can also choose which piece it is about. Then tap “Save”.",
        sw: "Gusa “Andiko jipya”. Andika mawazo yako, na ukipenda ongeza kichwa, picha au ulivyojisikia. Unaweza pia kuchagua linahusu kazi gani. Kisha gusa “Hifadhi”.",
      },
      shot: "journal-form",
      alt: {
        en: "A new journal entry, with room for words, photos and a feeling",
        sw: "Andiko jipya la shajara, na nafasi ya maneno, picha na hisia",
      },
    },
    {
      title: {
        en: "Find it again from anywhere",
        sw: "Lipate tena kutoka popote",
      },
      body: {
        en: "Tap “More” and type a word in the box at the top. Easelbook looks through your journal, projects, clients and invoices. Tap a result to open it.",
        sw: "Gusa “Zaidi” na uandike neno kwenye kisanduku cha juu. Easelbook inatafuta kwenye shajara, miradi, wateja na ankara zako. Gusa jibu kulifungua.",
      },
      shot: "search",
      alt: {
        en: "Searching for the word blue finds a journal entry and a project",
        sw: "Kutafuta neno blue kunaonyesha andiko la shajara na mradi",
      },
    },
  ],
  result: {
    en: "Your entry under its month, and in the search when you type one of its words.",
    sw: "Andiko lako chini ya mwezi wake, na kwenye utafutaji unapoandika neno lake moja.",
  },
  tip: {
    en: "On a project you can tap “Write about this piece”. The note is then tied to that work by itself.",
    sw: "Kwenye mradi unaweza kugusa “Andika kuhusu kazi hii”. Dokezo linaunganishwa na kazi hiyo lenyewe.",
  },
  trouble: [
    {
      q: {
        en: "The search doesn't find my note",
        sw: "Utafutaji hauoni dokezo langu",
      },
      a: {
        en: "Try one word instead of a whole sentence. If you wrote the note on another phone, connect that phone to the internet first.",
        sw: "Jaribu neno moja badala ya sentensi nzima. Kama uliandika dokezo kwenye simu nyingine, iunganishe simu hiyo na intaneti kwanza.",
      },
    },
  ],
  open: "/journal",
  next: "work-offline-and-back-up",
} satisfies TutorialBody;
