import type { TutorialBody } from "../types";

export default {
  updated: "2026-12-30",
  keywords: {
    en: "artist portfolio page, art portfolio website free, portfolio QR code, PDF catalogue",
    sw: "ukurasa wa kazi za msanii, tovuti ya msanii, msimbo wa QR, katalogi ya PDF",
  },
  steps: [
    {
      title: { en: "Add your best works", sw: "Ongeza kazi zako bora" },
      body: {
        en: "Tap “More”, “Portfolio”, then “Add a work”. Pick pictures from your phone or from your projects, then tap “Go on with 1 picture”. Give the work a title.\nThe first picture you pick is shown first.",
        sw: "Gusa “Zaidi”, “Kazi zangu”, kisha “Ongeza kazi”. Chagua picha kutoka kwenye simu yako au miradi yako, kisha gusa “Endelea na picha 1”. Ipe kazi jina.\nPicha ya kwanza kuchagua ndiyo inayoonyeshwa kwanza.",
      },
      shot: "portfolio-add",
      alt: {
        en: "Picking pictures for the portfolio",
        sw: "Kuchagua picha za ukurasa wa kazi",
      },
    },
    {
      title: {
        en: "Choose if it is public, and save",
        sw: "Chagua kama itaonekana, na uhifadhi",
      },
      body: {
        en: "Leave “Show on my public page” on if visitors may see it, then tap “Add to portfolio”. A private work never appears on your page. Do the same for your other works.",
        sw: "Acha “Ionyeshe kwenye ukurasa wangu wa umma” ikiwa imewashwa kama wageni wanaruhusiwa kuiona, kisha gusa “Ongeza kwenye kazi zangu”. Kazi ya faragha haionekani kamwe kwenye ukurasa wako. Fanya vivyo hivyo kwa kazi zako nyingine.",
      },
    },
    {
      title: { en: "Design the page", sw: "Pamba ukurasa" },
      body: {
        en: "Tap “Design”. Choose a template, then colours under “Style”, the parts under “Sections” and your text under “Words”. “Preview” shows it as a visitor sees it.",
        sw: "Gusa “Muundo”. Chagua kiolezo, kisha rangi kwenye “Mtindo”, sehemu kwenye “Sehemu” na maandishi yako kwenye “Maneno”. “Tazama” inaonyesha kama mgeni atakavyoona.",
      },
      shot: "portfolio-design",
      alt: {
        en: "The templates for a portfolio page",
        sw: "Violezo vya ukurasa wa kazi",
      },
    },
    {
      title: { en: "Publish it", sw: "Uchapishe" },
      body: {
        en: "The first time, open your profile. Under “Your public artist page” tap “Set it up”, choose the address, switch on “Page is public” and save.\nThen go back to your design and tap “Publish” at the top, then “Publish the portfolio”. Now your page has its own address.",
        sw: "Mara ya kwanza, fungua wasifu wako. Chini ya “Ukurasa wako wa msanii” gusa “Uandae”, chagua anwani, washa “Ukurasa uko wazi kwa umma” na uhifadhi.\nKisha rudi kwenye muundo wako, gusa “Chapisha” juu, halafu “Chapisha ukurasa”. Sasa ukurasa wako una anwani yake.",
      },
    },
    {
      title: { en: "Share it", sw: "Ushirikishe" },
      body: {
        en: "Send the link with “Share”, or use “QR code” on a business card or beside a painting. “PDF catalogue” makes a file to print or send.",
        sw: "Tuma kiungo kwa “Shiriki”, au tumia “Msimbo wa QR” kwenye kadi ya biashara au pembeni ya mchoro. “Katalogi ya PDF” hutengeneza faili la kuchapa au kutuma.",
      },
      shot: "portfolio-publish",
      alt: {
        en: "The published page's address and the ways to share it",
        sw: "Anwani ya ukurasa uliochapishwa na njia za kuushirikisha",
      },
    },
  ],
  result: {
    en: "“Published”, with an address anyone can open.",
    sw: "“Umechapishwa”, na anwani ambayo mtu yeyote anaweza kuifungua.",
  },
  tip: {
    en: "Five strong works say more than thirty. You can change the choice whenever you like.",
    sw: "Kazi tano nzuri zinasema zaidi ya thelathini. Unaweza kubadilisha uchaguzi wakati wowote.",
  },
  trouble: [
    {
      q: {
        en: "My changes don't show on the page",
        sw: "Mabadiliko yangu hayaonekani kwenye ukurasa",
      },
      a: {
        en: "Changes stay in your draft until you tap “Update the published page”.",
        sw: "Mabadiliko yanabaki kwenye rasimu yako hadi uguse “Sasisha ukurasa uliochapishwa”.",
      },
    },
    {
      q: { en: "Do I need Pro?", sw: "Je, nahitaji Pro?" },
      a: {
        en: "The public page is part of Pro. During the launch offer every Pro feature is free.",
        sw: "Ukurasa wa umma ni sehemu ya Pro. Wakati wa ofa ya uzinduzi vipengele vyote vya Pro ni bure.",
      },
    },
  ],
  open: "/portfolio",
  next: "find-ideas-with-spark",
} satisfies TutorialBody;
