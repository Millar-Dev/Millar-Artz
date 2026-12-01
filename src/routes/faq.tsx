import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef } from "react";
import { ChevronDown } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import { btnPrimary, container, PageHeader } from "@/components/site/Editorial";
import { canonical, faqGraph, jsonLd, seoMeta } from "@/lib/seo";
import { translator, useT, langOf } from "@/lib/i18n";

export const Route = createFileRoute("/faq")({
  head: ({ matches }) => {
    const lang = langOf(matches);
    const t = translator(lang);
    return {
      meta: seoMeta(
        t("FAQ — Commissioning Art from MillerArtz"),
        t("How commissions work at MillerArtz, the Arusha art studio of Miller S.K.: process, pricing, timelines, international delivery and payment."),
        "/faq",
        undefined,
        lang,
      ),
      links: [canonical("/faq", lang)],
      // FAQPage markup — these can surface as expandable answers in search,
      // in the language the page is in.
      scripts: [
        jsonLd(faqGraph(groups.flatMap((g) => g.items).map((i) => ({ q: t(i.q), a: t(i.a) })))),
      ],
    };
  },
  component: Faq,
});

const groups: { heading: string; items: { q: string; a: string; id?: string }[] }[] = [
  {
    heading: "Commissions",
    items: [
      {
        q: "How do I commission a piece?",
        a: "Send your reference photos or describe the idea through the Contact page, along with the style, rough size and any deadline. A quotation and timeline follow within a few days. Nothing is committed until you approve that quotation.",
      },
      {
        q: "What can be commissioned?",
        a: "Anything across the five disciplines — painting, music, dance, sculpture and acrobatics. Within painting that covers hyperrealistic portraits, wildlife, traditional and cultural pieces, abstract, illusional, modern, cartoons, and murals. If you have an idea that doesn't sit neatly in one of them, ask anyway.",
      },
      {
        q: "What makes a good reference photo?",
        a: "Good light and sharp focus matter far more than an expensive camera. For portraits, a photo taken in daylight, facing the light, at eye level gives the most to work from. Send several if you have them — the best reference isn't always the most flattering one.",
      },
      {
        q: "Can I see progress while it's being made?",
        a: "Yes. Progress photos are shared along the way for portraits and larger commissions, so there are no surprises at the end.",
      },
    ],
  },
  {
    heading: "Pricing & payment",
    items: [
      {
        q: "How much does a commission cost?",
        a: "It depends on size, medium and detail — a small graphite study and a full exterior mural are very different pieces of work. Share what you have in mind and you'll get a firm quotation rather than a guess.",
      },
      {
        q: "Why do some pieces say “Not for sale”?",
        a: "Some pieces were commissioned by a client, and some aren't offered for sale. If one speaks to you, ask about commissioning something similar.",
      },
      {
        q: "What currency are prices in?",
        a: "Pieces for sale are priced in US dollars. On the Gallery, painting and Contact pages you can show prices in Tanzanian shillings or about twenty other currencies — East African shillings and francs, euros and pounds, yuan, yen, won, rupees, dirhams, riyals and more. Those figures are converted at the studio's current rate and are a guide; the listed price, or your quotation for a commission, is what applies.",
      },
      {
        id: "payment",
        q: "How is payment handled?",
        a: "For a finished piece, tap “Buy this piece” to confirm on WhatsApp that it's still available, then pay in full before delivery — by M-Pesa or other mobile money, Equity Bank Lipa Namba, or from abroad by a PayPal invoice, which can be paid by card. The details are listed under every piece for sale. Commissions are normally split: a deposit to begin, the balance on completion before delivery. Payment details are arranged directly when you approve the quotation.",
      },
    ],
  },
  {
    heading: "Timelines & delivery",
    items: [
      {
        q: "How long does a piece take?",
        a: "Most commissioned portraits take a few weeks; larger paintings and murals take longer. Hyperrealism in particular is slow by nature — the detail is the work. You'll get a realistic timeline with your quotation, and rush requests are worth asking about.",
      },
      {
        id: "delivery",
        q: "Do you deliver outside Tanzania?",
        a: "Yes. Local pieces can be collected from the studio or delivered by arrangement. International shipping is quoted per piece, since size and framing change the cost considerably.",
      },
      {
        id: "packaging",
        q: "How is work packaged?",
        a: "Pieces are prepared for transit — framed, mounted or rolled depending on the medium and destination. Murals are painted on site, so delivery there means scheduling the work rather than shipping it.",
      },
    ],
  },
];

function Faq() {
  const t = useT();
  return (
    <Layout>
      <PageHeader
        trail={t("Questions")}
        title={t("Before you commission.")}
        intro={t("The things most people ask before ordering a piece. If your question isn't here, just ask — it's a short reply either way.")}
      />

      {/* Groups listed on the left (and kept in view on wide screens), the
          questions on the right. */}
      <section className={`${container} grid gap-10 border-t border-ink/15 py-10 md:py-14 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16`}>
        <nav aria-label={t("Questions")} className="lg:sticky lg:top-24 lg:self-start">
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-[15px] lg:block lg:space-y-2">
            {groups.map((group) => (
              <li key={group.heading}>
                <a href={`#${slugifyHeading(group.heading)}`} className="text-ink/70 underline decoration-ink/25 underline-offset-4 hover:text-ink">
                  {t(group.heading)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="max-w-3xl space-y-14">
          {groups.map((group) => (
            <div key={group.heading} id={slugifyHeading(group.heading)} className="scroll-mt-24">
              <h2 className="font-display text-3xl text-ink">{t(group.heading)}</h2>
              <div className="mt-5 divide-y divide-ink/15 border-y border-ink/15">
                {group.items.map((item) => (
                  <FaqItem key={item.q} id={item.id} question={t(item.q)} answer={t(item.a)} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-paper text-ink">
        <div className={`${container} grid gap-6 py-12 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:py-16`}>
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl md:text-4xl">{t("Still have a question?")}</h2>
            <p className="mt-3 text-ink/80">
              {t("Ask directly — no obligation, and no pressure to commit to anything.")}
            </p>
          </div>
          <Link to="/contact" search={{ type: "commission" }} className={btnPrimary}>
            {t("Get in touch")}
          </Link>
        </div>
      </section>
    </Layout>
  );
}

/**
 * One question. A native <details>, so the answer is in the page's HTML from
 * the server — readable by search engines and by anyone without JavaScript —
 * and only visually collapsed until opened.
 */
function FaqItem({ question, answer, id }: { question: string; answer: string; id?: string }) {
  const ref = useRef<HTMLDetailsElement>(null);
  // Arriving from a link like /faq#payment opens that answer.
  useEffect(() => {
    if (id && window.location.hash === `#${id}` && ref.current) ref.current.open = true;
  }, [id]);
  return (
    <details ref={ref} id={id} className="group scroll-mt-32">
      <summary className="flex w-full cursor-pointer list-none items-center justify-between gap-4 py-5 text-left [&::-webkit-details-marker]:hidden">
        <span className="text-[17px] text-ink">{question}</span>
        <ChevronDown
          size={18}
          className="shrink-0 text-ink/60 transition-transform group-open:rotate-180"
        />
      </summary>
      <p className="max-w-2xl pb-6 text-[15px] leading-relaxed text-ink/75">{answer}</p>
    </details>
  );
}

/** "Pricing & payment" → "pricing-payment", for the jump list. */
function slugifyHeading(h: string) {
  return h.toLowerCase().replace(/&/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
