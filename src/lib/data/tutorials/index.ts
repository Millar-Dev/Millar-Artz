import type { TutorialBody, TutorialCard, TutorialGroup } from "./types";
import type { Bi } from "@/lib/data/guides";

export type {
  TutorialBody,
  TutorialCard,
  TutorialGroup,
  TutorialStep,
} from "./types";

export const tutorialPath = (slug: string) => `/easelbook/learn/${slug}`;

export const tutorialGroups: { id: TutorialGroup; title: Bi; line: Bi }[] = [
  {
    id: "start",
    title: { en: "Get started", sw: "Anza hapa" },
    line: {
      en: "Install it and make it yours",
      sw: "Isakinishe na uiweke upendavyo",
    },
  },
  {
    id: "create",
    title: { en: "Make your art", sw: "Tengeneza sanaa yako" },
    line: {
      en: "Projects, murals, ideas and your journal",
      sw: "Miradi, kazi za ukutani, mawazo na shajara yako",
    },
  },
  {
    id: "money",
    title: { en: "Prices and money", sw: "Bei na fedha" },
    line: {
      en: "Know your price, send the invoice, record the payment",
      sw: "Jua bei yako, tuma ankara, rekodi malipo",
    },
  },
  {
    id: "clients",
    title: { en: "Clients and sharing", sw: "Wateja na kushirikisha" },
    line: {
      en: "Keep clients informed and show your work",
      sw: "Wajulishe wateja na uonyeshe kazi zako",
    },
  },
];

/** The four to begin with, in this order. */
export const firstTutorials = [
  "install-easelbook",
  "set-up-your-studio",
  "create-a-project",
  "price-your-work",
];

export const tutorials: TutorialCard[] = [
  {
    slug: "install-easelbook",
    cover: ["signup", 30],
    group: "start",
    minutes: 3,
    title: {
      en: "Install Easelbook and create your account",
      sw: "Sakinisha Easelbook na ufungue akaunti",
    },
    goal: {
      en: "Easelbook is on your phone and you are signed in.",
      sw: "Easelbook iko kwenye simu yako na umeingia.",
    },
  },
  {
    slug: "set-up-your-studio",
    cover: ["appearance", 3],
    group: "start",
    minutes: 5,
    title: {
      en: "Set up your studio and choose its look",
      sw: "Andaa studio yako na uchague mwonekano",
    },
    goal: {
      en: "Your name, picture, currency, language and colours are right.",
      sw: "Jina, picha, sarafu, lugha na rangi zako ziko sawa.",
    },
  },
  {
    slug: "work-offline-and-back-up",
    cover: ["backup", 11],
    group: "start",
    minutes: 3,
    title: {
      en: "Work without internet and keep a backup",
      sw: "Fanya kazi bila intaneti na uhifadhi nakala",
    },
    goal: {
      en: "You know what works offline and have your own copy.",
      sw: "Unajua kinachofanya kazi bila mtandao na una nakala yako.",
    },
  },
  {
    slug: "create-a-project",
    cover: ["create-menu", 30],
    group: "create",
    minutes: 3,
    title: {
      en: "Create your first project",
      sw: "Unda mradi wako wa kwanza",
    },
    goal: {
      en: "Your artwork is in Easelbook, with its photo and progress.",
      sw: "Kazi yako iko Easelbook, na picha na hatua zake.",
    },
  },
  {
    slug: "find-ideas-with-spark",
    cover: ["spark", 18],
    group: "create",
    minutes: 3,
    title: {
      en: "Find an idea with Spark",
      sw: "Pata wazo kwa Cheche (Spark)",
    },
    goal: {
      en: "You have an idea you like, saved or started as a project.",
      sw: "Una wazo unalolipenda, limehifadhiwa au limeanza kuwa mradi.",
    },
  },
  {
    slug: "run-a-mural",
    cover: ["mural", 3],
    group: "create",
    minutes: 5,
    title: {
      en: "Run a mural, wall by wall",
      sw: "Simamia kazi ya ukutani, ukuta kwa ukuta",
    },
    goal: {
      en: "Every wall has its size, its state and its photos.",
      sw: "Kila ukuta una ukubwa, hali na picha zake.",
    },
  },
  {
    slug: "write-and-search-your-journal",
    cover: ["journal-form", 3],
    group: "create",
    minutes: 2,
    title: {
      en: "Write in your journal and find it again",
      sw: "Andika kwenye shajara na uipate tena",
    },
    goal: {
      en: "A note is saved, and one word brings it back.",
      sw: "Dokezo limehifadhiwa, na neno moja linalirudisha.",
    },
  },
  {
    slug: "price-your-work",
    cover: ["price-result", 6],
    group: "money",
    minutes: 4,
    title: { en: "Work out a price", sw: "Kokotoa bei ya kazi" },
    goal: {
      en: "A price that pays for your time, materials and profit.",
      sw: "Bei inayolipia muda, vifaa na faida yako.",
    },
  },
  {
    slug: "send-an-invoice",
    cover: ["invoice-preview", 4],
    group: "money",
    minutes: 4,
    pro: true,
    title: {
      en: "Create and send an invoice",
      sw: "Tengeneza na utume ankara",
    },
    goal: {
      en: "Your client has an invoice they can pay from.",
      sw: "Mteja wako ana ankara anayoweza kulipa.",
    },
  },
  {
    slug: "record-a-payment",
    cover: ["payment", 11],
    group: "money",
    minutes: 2,
    pro: true,
    title: { en: "Record a payment", sw: "Rekodi malipo" },
    goal: {
      en: "Easelbook shows what is paid and what is still owed.",
      sw: "Easelbook inaonyesha kilicholipwa na kinachodaiwa.",
    },
  },
  {
    slug: "expenses-and-reports",
    cover: ["reports", 9],
    group: "money",
    minutes: 3,
    title: {
      en: "Record expenses and see your profit",
      sw: "Rekodi matumizi na uone faida yako",
    },
    goal: {
      en: "You know what you earned, spent and kept.",
      sw: "Unajua ulichopata, ulichotumia na kilichobaki.",
    },
  },
  {
    slug: "keep-your-clients",
    cover: ["client", 2],
    group: "clients",
    minutes: 3,
    title: {
      en: "Keep your clients in one place",
      sw: "Weka wateja wako mahali pamoja",
    },
    goal: {
      en: "A client with their number, work and invoices together.",
      sw: "Mteja na namba yake, kazi na ankara zake pamoja.",
    },
  },
  {
    slug: "share-progress-with-a-client",
    cover: ["client-view", 8],
    group: "clients",
    minutes: 3,
    title: {
      en: "Share progress with a private link",
      sw: "Shirikisha maendeleo kwa kiungo cha faragha",
    },
    goal: {
      en: "Your client sees the work and can approve it, with no account.",
      sw: "Mteja anaona kazi na anaweza kuikubali, bila akaunti.",
    },
  },
  {
    slug: "send-finished-files",
    cover: ["client-files", 0],
    group: "clients",
    minutes: 3,
    title: {
      en: "Send the finished files",
      sw: "Tuma faili za kazi iliyokamilika",
    },
    goal: {
      en: "Your client downloads the original files from their private link.",
      sw: "Mteja anapakua faili za asili kutoka kwenye kiungo chake cha faragha.",
    },
  },
  {
    slug: "publish-your-portfolio",
    cover: ["portfolio-design", 29],
    group: "clients",
    minutes: 4,
    pro: true,
    title: {
      en: "Publish your portfolio page",
      sw: "Chapisha ukurasa wa kazi zako",
    },
    goal: {
      en: "One link that shows your best work to anyone.",
      sw: "Kiungo kimoja kinachoonyesha kazi zako bora kwa yeyote.",
    },
  },
];

export const tutorialBySlug = (slug: string) =>
  tutorials.find((t) => t.slug === slug);

const bodies = import.meta.glob<{ default: TutorialBody }>("./bodies/*.ts");

/** A tutorial's own words, fetched only when its page is opened. */
export async function loadTutorial(slug: string): Promise<TutorialBody | null> {
  const load = bodies[`./bodies/${slug}.ts`];
  return load ? (await load()).default : null;
}
