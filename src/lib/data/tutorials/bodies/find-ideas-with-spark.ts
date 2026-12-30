import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "art prompts, drawing ideas, painting ideas, artist block, Spark Easelbook",
    sw: "mawazo ya kuchora, mawazo ya sanaa, Cheche Easelbook, changamoto za kuchora",
  },
  steps: [
    {
      title: { en: "Open Spark", sw: "Fungua Cheche" },
      body: {
        en: "Tap “More” and choose “Spark”. Today's spark is one idea in four parts: a subject, a mood, a constraint and a medium.",
        sw: "Gusa “Zaidi” na uchague “Cheche”. Cheche ya leo ni wazo moja lenye sehemu nne: mada, hisia, sharti na nyenzo.",
      },
      shot: "spark",
      alt: {
        en: "Today's idea in four parts, with its buttons",
        sw: "Wazo la leo lenye sehemu nne, na vitufe vyake",
      },
    },
    {
      title: {
        en: "Change it until you like it",
        sw: "Libadilishe hadi ulipende",
      },
      body: {
        en: "Tap a part you want to keep, so it is locked. Then tap “Shuffle”: only the other parts change. Do it as often as you like.",
        sw: "Gusa sehemu unayotaka kubaki nayo, ili ifungwe. Kisha gusa “Changanya”: sehemu nyingine tu ndizo hubadilika. Fanya mara nyingi upendavyo.",
      },
    },
    {
      title: {
        en: "Start it, or keep it for later",
        sw: "Lianze, au lihifadhi kwa baadaye",
      },
      body: {
        en: "“Start this” makes a project from the idea, with small steps to begin with. “Save for later” puts it in your Idea Vault, lower on the same page.",
        sw: "“Anza hili” hutengeneza mradi kutoka kwenye wazo, na hatua ndogo za kuanzia. “Hifadhi kwa baadaye” huliweka kwenye Hazina ya Mawazo, chini kwenye ukurasa huohuo.",
      },
    },
    {
      title: {
        en: "Save an idea of your own",
        sw: "Hifadhi wazo lako mwenyewe",
      },
      body: {
        en: "In the Idea Vault, tap “New idea”. One line is enough; add a photo if you have one. When you are ready, tap “Start it”.",
        sw: "Kwenye Hazina ya Mawazo, gusa “Wazo jipya”. Mstari mmoja unatosha; ongeza picha kama unayo. Ukiwa tayari, gusa “Lianzishe”.",
      },
      shot: "spark-vault",
      alt: {
        en: "Challenges, and the vault with your saved ideas",
        sw: "Changamoto, na hazina ya mawazo uliyohifadhi",
      },
    },
  ],
  result: {
    en: "Your idea in the Idea Vault, or as a new project with its first steps.",
    sw: "Wazo lako kwenye Hazina ya Mawazo, au kama mradi mpya wenye hatua zake za kwanza.",
  },
  tip: {
    en: "Going big? “Squares for enlarging” on the same page works out a grid, to copy a small drawing onto a wall or canvas.",
    sw: "Unachora kubwa? “Miraba ya kukuza mchoro” kwenye ukurasa huohuo hukokotoa miraba, ili unakili mchoro mdogo ukutani au kwenye turubai.",
  },
  trouble: [
    {
      q: {
        en: "I can't draw what it suggests",
        sw: "Siwezi kuchora inachopendekeza",
      },
      a: {
        en: "Tap “Learn and practise”. The short guides cover hands, faces, light, colour and more, and they work without internet.",
        sw: "Gusa “Jifunze na ufanye mazoezi”. Miongozo mifupi inahusu mikono, nyuso, mwanga, rangi na zaidi, na inafanya kazi bila intaneti.",
      },
    },
    {
      q: {
        en: "Does Spark make pictures for me?",
        sw: "Je, Cheche hunitengenezea picha?",
      },
      a: {
        en: "No. It gives you ideas and helps you practise. The art is yours.",
        sw: "Hapana. Inakupa mawazo na kukusaidia kufanya mazoezi. Sanaa ni yako.",
      },
    },
  ],
  open: "/spark",
  next: "write-and-search-your-journal",
} satisfies TutorialBody;
