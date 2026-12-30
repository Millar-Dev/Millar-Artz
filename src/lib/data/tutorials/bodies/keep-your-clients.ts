import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "client list for artists, art client manager, follow up with clients",
    sw: "orodha ya wateja wa msanii, simamia wateja, kumbusha wateja",
  },
  steps: [
    {
      title: { en: "Add a client", sw: "Ongeza mteja" },
      body: {
        en: "Tap the plus button, then “Add client”. A name is enough. With a phone number you can call or write on WhatsApp straight from Easelbook.",
        sw: "Gusa kitufe cha kujumlisha, kisha “Ongeza mteja”. Jina linatosha. Ukiweka namba ya simu unaweza kupiga au kuandika WhatsApp moja kwa moja kutoka Easelbook.",
      },
      shot: "client-form",
      alt: {
        en: "Adding a client with name, phone and email",
        sw: "Kuongeza mteja na jina, simu na barua pepe",
      },
    },
    {
      title: { en: "Open their page", sw: "Fungua ukurasa wake" },
      body: {
        en: "Tap “More”, “Clients”, then the client. You see what they paid, what they owe, and their history with you.",
        sw: "Gusa “Zaidi”, “Wateja”, kisha mteja. Unaona alicholipa, anachodaiwa, na historia yake nawe.",
      },
      shot: "client",
      alt: {
        en: "A client's page with ways to reach them, a next step and their figures",
        sw: "Ukurasa wa mteja na njia za kumfikia, hatua inayofuata na takwimu zake",
      },
    },
    {
      title: { en: "Set a next step", sw: "Panga hatua inayofuata" },
      body: {
        en: "Under Next step, choose for example “Send pictures” or “Ask about payment”, and a day. Easelbook reminds you; it never writes to the client by itself.",
        sw: "Chini ya Hatua inayofuata, chagua kwa mfano “Tuma picha” au “Uliza kuhusu malipo”, na siku. Easelbook inakukumbusha wewe; haimwandikii mteja yenyewe.",
      },
    },
    {
      title: { en: "Write down what was said", sw: "Andika mlichozungumza" },
      body: {
        en: "Under History, tap “Call”, “Meeting”, “Message” or “Note” and write one line. Next time you know where you left off.",
        sw: "Chini ya Historia, gusa “Simu”, “Mkutano”, “Ujumbe” au “Maelezo” na uandike mstari mmoja. Wakati ujao utajua mlipoishia.",
      },
    },
  ],
  result: {
    en: "One page per client, with their number, their work and their invoices.",
    sw: "Ukurasa mmoja kwa kila mteja, na namba yake, kazi zake na ankara zake.",
  },
  tip: {
    en: "Tags, such as school or hotel, help you find clients of the same kind. Tap “+ Add tag” on their page.",
    sw: "Lebo, kama shule au hoteli, hukusaidia kupata wateja wa aina moja. Gusa “+ Ongeza lebo” kwenye ukurasa wake.",
  },
  trouble: [
    {
      q: {
        en: "I have the same client twice",
        sw: "Nina mteja mmoja mara mbili",
      },
      a: {
        en: "Open the three dots beside one of them on the Clients page and choose “Join with another record”. Their projects, invoices and notes come together.",
        sw: "Kwenye ukurasa wa Wateja, fungua nukta tatu pembeni ya mmoja wao na uchague “Unganisha na rekodi nyingine”. Miradi, ankara na maelezo yao yanakuwa pamoja.",
      },
    },
    {
      q: {
        en: "Can my clients see this page?",
        sw: "Je, wateja wangu wanaona ukurasa huu?",
      },
      a: { en: "No. It is only for you.", sw: "Hapana. Ni wako peke yako." },
    },
  ],
  open: "/customers",
  next: "share-progress-with-a-client",
} satisfies TutorialBody;
