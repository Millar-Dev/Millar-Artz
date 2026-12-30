import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "install Easelbook, Easelbook APK, Easelbook iPhone, art business app sign up",
    sw: "sakinisha Easelbook, pakua Easelbook, Easelbook Android, jisajili Easelbook",
  },
  before: {
    en: "An internet connection and an email address or Google account",
    sw: "Intaneti, na barua pepe au akaunti ya Google",
  },
  steps: [
    {
      title: {
        en: "Download it for your device",
        sw: "Pakua inayofaa kifaa chako",
      },
      body: {
        en: "Open the Easelbook download page on this website. Your own device comes first in the list. On Android, tap “Download for Android”: you get a file called Easelbook.apk. On a computer you get an installer.",
        sw: "Fungua ukurasa wa kupakua Easelbook kwenye tovuti hii. Kifaa chako kinaonyeshwa kwanza kwenye orodha. Kwenye Android, gusa “Pakua kwa Android”: unapata faili liitwalo Easelbook.apk. Kwenye kompyuta unapata faili la kusakinisha.",
      },
      link: {
        label: { en: "Go to the downloads", sw: "Nenda kwenye upakuaji" },
        to: "download",
      },
    },
    {
      title: { en: "Install it", sw: "Isakinishe" },
      body: {
        en: "Android: open Easelbook.apk from your notifications or the Files app. If your phone asks, allow installs from your browser, then tap Install.\niPhone or iPad: use Safari. Tap “Open in Safari” on the download page. When Easelbook itself opens, tap Safari's Share button, then Add to Home Screen.",
        sw: "Android: fungua Easelbook.apk kutoka kwenye arifa au programu ya Files. Simu ikiuliza, ruhusu usakinishaji kutoka kwenye kivinjari chako, kisha gusa Install.\niPhone au iPad: tumia Safari. Gusa “Fungua kwenye Safari” kwenye ukurasa wa kupakua. Easelbook yenyewe ikifunguka, gusa kitufe cha kushiriki cha Safari, kisha Add to Home Screen.",
      },
    },
    {
      title: { en: "Create your account", sw: "Fungua akaunti yako" },
      body: {
        en: "Open Easelbook. The quickest way is “Sign up with Google”. Or fill in your name, email and a password of at least 6 characters, then tap “Create my studio”.",
        sw: "Fungua Easelbook. Njia ya haraka ni “Jisajili kwa Google”. Au jaza jina, barua pepe na nenosiri la angalau herufi 6, kisha gusa “Fungua studio yangu”.",
      },
      shot: "signup",
      alt: {
        en: "The page where you create your account, with Google or with email",
        sw: "Ukurasa wa kufungua akaunti, kwa Google au kwa barua pepe",
      },
    },
    {
      title: {
        en: "Type the code from your email",
        sw: "Andika namba uliyotumiwa",
      },
      body: {
        en: "If you used your email, Easelbook sends you a 6-digit code. Type it in and your studio opens. With Google you don't need a code.",
        sw: "Ukitumia barua pepe, Easelbook inakutumia namba ya tarakimu 6. Iandike na studio yako itafunguka. Ukitumia Google huhitaji namba.",
      },
    },
  ],
  result: {
    en: "Your own Home page. At the bottom are “Home”, “Community”, a plus button, “Projects”, “Invoices” and “More”.",
    sw: "Ukurasa wako wa nyumbani. Chini kuna “Nyumbani”, “Jumuiya”, kitufe cha kujumlisha, “Miradi”, “Ankara” na “Zaidi”.",
  },
  tip: {
    en: "Use the same account on your phone and your computer. Your studio is the same on both.",
    sw: "Tumia akaunti ileile kwenye simu na kompyuta. Studio yako ni moja kwenye vyote.",
  },
  trouble: [
    {
      q: { en: "The code doesn't arrive", sw: "Namba haifiki" },
      a: {
        en: "Look in Spam or Promotions. Then tap “Send a new code” and use the newest one.",
        sw: "Angalia kwenye Spam au Promotions. Kisha gusa “Tuma namba mpya” na utumie namba ya karibuni zaidi.",
      },
    },
    {
      q: {
        en: "Android won't install the file",
        sw: "Android inakataa kusakinisha faili",
      },
      a: {
        en: "Open your phone's Settings, search for Install unknown apps, choose your browser and allow it. Then open the file again.",
        sw: "Fungua mipangilio ya simu yako, tafuta Install unknown apps, chagua kivinjari chako na uruhusu. Kisha fungua faili tena.",
      },
    },
    {
      q: {
        en: "It says my email already has an account",
        sw: "Inasema barua pepe yangu ina akaunti tayari",
      },
      a: {
        en: "Tap “Sign in” instead. If you forgot the password, choose “Forgot password?” there.",
        sw: "Gusa “Ingia” badala yake. Ukisahau nenosiri, chagua “Umesahau nenosiri?” hapo.",
      },
    },
  ],
  open: "/signup",
  next: "set-up-your-studio",
} satisfies TutorialBody;
