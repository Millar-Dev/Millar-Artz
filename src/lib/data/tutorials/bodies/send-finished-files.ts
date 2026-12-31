import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-31",
  keywords: {
    en: "send finished artwork files to client, deliver art files, client download link",
    sw: "tuma faili za kazi iliyokamilika, mteja kupakua kazi, kiungo cha kupakua",
  },
  before: {
    en: "Internet, a project or a mural, and the file on your phone",
    sw: "Intaneti, mradi au mchoro wa ukutani, na faili kwenye simu yako",
  },
  steps: [
    {
      title: {
        en: "Open “Share with client”",
        sw: "Fungua “Shiriki na mteja”",
      },
      body: {
        en: "Open the project, tap the three dots at the top right and choose “Share with client”. On a mural the button stands at the top.",
        sw: "Fungua mradi, gusa nukta tatu juu kulia na uchague “Shiriki na mteja”. Kwenye mchoro wa ukutani kitufe kiko juu.",
      },
    },
    {
      title: {
        en: "Add the finished files",
        sw: "Ongeza faili zilizokamilika",
      },
      body: {
        en: "Under “Finished files” tap “Choose files”. You can add up to 3 files: JPEG, PNG, WebP or PDF, up to 10 MB each and 15 MB together. Give each one a name your client will understand.",
        sw: "Chini ya “Faili za kazi iliyokamilika” gusa “Chagua faili”. Unaweza kuongeza hadi faili 3: JPEG, PNG, WebP au PDF, kila moja hadi MB 10 na zote pamoja hadi MB 15. Ipe kila faili jina ambalo mteja ataelewa.",
      },
      shot: "finished-files",
      alt: {
        en: "A finished file chosen for the client, with the name they will see",
        sw: "Faili iliyochaguliwa kwa ajili ya mteja, na jina atakaloona",
      },
    },
    {
      title: {
        en: "Make the link and send it",
        sw: "Tengeneza kiungo na ukitume",
      },
      body: {
        en: "Choose how long the link stays open and the client's language, then tap “Make the link”. Send it with “WhatsApp” or “E-mail”, or tap “Copy”. Check the files first: once the link is made, you can't add or replace them.",
        sw: "Chagua kiungo kitakaa wazi kwa muda gani na lugha ya mteja, kisha gusa “Tengeneza kiungo”. Kitume kwa “WhatsApp” au “Barua pepe”, au gusa “Nakili”. Kagua faili kwanza: kiungo kikishatengenezwa, huwezi kuongeza au kubadilisha faili.",
      },
    },
    {
      title: { en: "Your client downloads them", sw: "Mteja anapakua faili" },
      body: {
        en: "The client opens the link in any browser, with no account, and taps “Download”. The file arrives exactly as you added it. On your project you can see when a download was started.",
        sw: "Mteja anafungua kiungo kwenye kivinjari chochote, bila akaunti, na anagusa “Pakua”. Faili inafika kama ulivyoiweka. Kwenye mradi wako unaweza kuona upakuaji ulianza lini.",
      },
      shot: "client-files",
      alt: {
        en: "What the client sees: the painting and a button to download the file",
        sw: "Anachoona mteja: mchoro na kitufe cha kupakua faili",
      },
    },
  ],
  result: {
    en: "The link listed on the project, with each file and whether its download was started.",
    sw: "Kwenye mradi utaona kiungo, kila faili na kama upakuaji wake umeanza.",
  },
  tip: {
    en: "Easelbook looks at the invoices and payments you recorded. If money is still owed, or it can't check, it tells you before you make the link. You decide whether to send the files now or after the payment.",
    sw: "Easelbook hukagua ankara na malipo uliyorekodi. Kama bado kuna salio, au haiwezi kukagua, inakuambia kabla hujatengeneza kiungo. Wewe unaamua kutuma faili sasa au baada ya malipo.",
  },
  trouble: [
    {
      q: { en: "My file is too large", sw: "Faili yangu ni kubwa mno" },
      a: {
        en: "Each file can be up to 10 MB. Save a smaller copy, for example as JPEG, and choose that one.",
        sw: "Kila faili inaweza kuwa hadi MB 10. Hifadhi nakala ndogo, kwa mfano kama JPEG, na uchague hiyo.",
      },
    },
    {
      q: {
        en: "I sent the wrong file or the wrong person got it",
        sw: "Nimetuma faili isiyo sahihi au kwa mtu asiye sahihi",
      },
      a: {
        en: "Open the project, find the link and tap “Withdraw”. It stops working at once. Then make a new link. A file that was already downloaded can't be taken back.",
        sw: "Fungua mradi, tafuta kiungo na uguse “Ondoa”. Kinaacha kufanya kazi mara moja. Kisha tengeneza kiungo kipya. Faili iliyokwisha kupakuliwa haiwezi kurudishwa.",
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
