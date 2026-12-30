import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "use Easelbook offline, back up art studio, sync, recently deleted",
    sw: "tumia Easelbook bila intaneti, nakala rudufu, usawazishaji, vilivyofutwa",
  },
  steps: [
    {
      title: {
        en: "Keep working when the signal goes",
        sw: "Endelea na kazi mtandao ukikatika",
      },
      body: {
        en: "Open Easelbook as usual. You can see your work, and add or change projects, clients and notes. Recording payments and sending email need internet.",
        sw: "Fungua Easelbook kama kawaida. Unaweza kuona kazi zako, na kuongeza au kubadilisha miradi, wateja na maelezo. Kurekodi malipo na kutuma barua pepe kunahitaji intaneti.",
      },
    },
    {
      title: {
        en: "Check that everything was sent",
        sw: "Hakikisha kila kitu kimetumwa",
      },
      body: {
        en: "When you are online again, your changes are sent by themselves. To be sure, go to “More”, “Settings”, then “Open sync” under Data and storage. It says “Everything is saved.” when nothing is waiting.",
        sw: "Ukirudi mtandaoni, mabadiliko yako yanatumwa yenyewe. Kuhakikisha, nenda “Zaidi”, “Mipangilio”, kisha “Fungua usawazishaji” chini ya Data na hifadhi. Inaandika “Kila kitu kimehifadhiwa.” ikiwa hakuna kinachosubiri.",
      },
      shot: "sync",
      alt: {
        en: "The sync page saying that everything is saved",
        sw: "Ukurasa wa usawazishaji unaosema kila kitu kimehifadhiwa",
      },
    },
    {
      title: { en: "Make your own backup", sw: "Tengeneza nakala yako" },
      body: {
        en: "In Settings, tap “Back up my studio”. Keep “Everything” chosen, so your photos are included, and tap “Make the backup”. You get one file.",
        sw: "Kwenye Mipangilio, gusa “Hifadhi nakala ya studio yangu”. Acha “Kila kitu” ikiwa imechaguliwa, ili picha zijumuishwe, kisha gusa “Tengeneza nakala”. Unapata faili moja.",
      },
      shot: "backup",
      alt: {
        en: "What a backup holds, before you make it",
        sw: "Vilivyomo kwenye nakala, kabla ya kuitengeneza",
      },
    },
    {
      title: {
        en: "Put the file somewhere safe",
        sw: "Weka faili mahali salama",
      },
      body: {
        en: "Copy it to Google Drive, a computer or a memory stick. If your phone is lost, a copy on the phone is lost too.",
        sw: "Inakili kwenye Google Drive, kompyuta au flash. Simu ikipotea, nakala iliyo kwenye simu inapotea pia.",
      },
    },
  ],
  result: {
    en: "A backup file you can find outside the app, and a sync page with nothing waiting.",
    sw: "Faili la nakala unaloweza kulipata nje ya programu, na ukurasa wa usawazishaji usio na kinachosubiri.",
  },
  tip: {
    en: "Deleted something by mistake? It is probably in “Open Recently deleted” in Settings. No backup needed.",
    sw: "Umefuta kitu kwa bahati mbaya? Huenda kipo kwenye “Fungua Vilivyofutwa karibuni” ndani ya Mipangilio. Huhitaji nakala.",
  },
  trouble: [
    {
      q: {
        en: "Something is still waiting to be sent",
        sw: "Kuna kitu bado kinasubiri kutumwa",
      },
      a: {
        en: "Check your internet, open the sync page and tap “Send now”. Don't sign out or remove the app before it says everything is saved.",
        sw: "Angalia intaneti yako, fungua ukurasa wa usawazishaji na uguse “Tuma sasa”. Usitoke wala kuondoa programu kabla haijasema kila kitu kimehifadhiwa.",
      },
    },
    {
      q: { en: "How do I put a backup back?", sw: "Ninarudishaje nakala?" },
      a: {
        en: "In Settings, tap “Restore from a backup”, then “Choose a backup file”. Easelbook checks the file first and shows you what is in it before anything changes.",
        sw: "Kwenye Mipangilio, gusa “Rejesha kutoka nakala rudufu”, kisha “Chagua faili la nakala”. Easelbook hukagua faili kwanza na kukuonyesha kilichomo kabla ya kubadilisha chochote.",
      },
    },
  ],
  open: "/settings/backup",
  next: "create-a-project",
} satisfies TutorialBody;
