import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { Layout } from "@/components/site/Layout";
import {
  LessonCard,
  action,
  ink,
  quietLink,
  sizesOf,
  sectionTitle,
  phone,
} from "@/components/site/EaselbookLessons";
import { LessonFilm, filmFile } from "@/components/site/LessonFilm";
import { films } from "@/lib/data/tutorials/films";
import {
  tutorialBySlug,
  tutorialPath,
  loadTutorial,
} from "@/lib/data/tutorials";
import { langOf, translator, useLang, useT, localizePath } from "@/lib/i18n";
import { absoluteUrl, canonical, seoMeta, jsonLd } from "@/lib/seo";

const picture = (lang: string, shot: string) =>
  `/easelbook/tutorials/${lang}/${shot}.webp`;
export const Route = createFileRoute("/easelbook_/learn_/$slug")({
  loader: async ({ params }) => {
    const card = tutorialBySlug(params.slug);
    if (!card) throw notFound();
    const body = await loadTutorial(card.slug);
    if (!body) throw notFound();
    return { card, body };
  },
  head: ({ matches, loaderData }) => {
    if (!loaderData) return {};
    const { card, body } = loaderData;
    const lang = langOf(matches),
      t = translator(lang),
      path = tutorialPath(card.slug);
    const name = card.title[lang],
      description = card.goal[lang];
    const url = (p: string) => absoluteUrl(localizePath(p, lang));
    const film = films[card.slug]?.[lang];
    return {
      meta: [
        { name: "keywords", content: body.keywords[lang] },
        ...seoMeta(
          name + " | Easelbook · MillerArtz",
          description,
          path,
          undefined,
          lang,
        ),
      ],
      links: [canonical(path, lang)],
      scripts: [
        jsonLd({
          "@context": "https://schema.org",
          "@type": "HowTo",
          name,
          description,
          inLanguage: lang,
          url: url(path),
          dateModified: body.updated,
          totalTime: `PT${card.minutes}M`,
          step: body.steps.map((s, i) => ({
            "@type": "HowToStep",
            position: i + 1,
            name: s.title[lang],
            text: s.body[lang],
            url: url(path) + "#step-" + (i + 1),
            ...(s.shot ? { image: absoluteUrl(picture(lang, s.shot)) } : {}),
          })),
        }),
        ...(film
          ? [
              jsonLd({
                "@context": "https://schema.org",
                "@type": "VideoObject",
                name,
                description,
                inLanguage: lang,
                duration: `PT${film[0]}S`,
                uploadDate: `${film[2]}T12:00:00+03:00`,
                contentUrl: absoluteUrl(filmFile(lang, card.slug, "mp4")),
                thumbnailUrl: absoluteUrl(filmFile(lang, card.slug, "webp")),
              }),
            ]
          : []),
        jsonLd({
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: [
            ["Easelbook", "/easelbook"],
            [t("Learn Easelbook"), "/easelbook/learn"],
            [name, path],
          ].map(([label, p], i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: label,
            item: url(p),
          })),
        }),
      ],
    };
  },
  component: Lesson,
});
function labels(text: string) {
  return text.split(/“([^”]+)”/g).map((part, i) =>
    i % 2 ? (
      <strong
        key={i}
        className="box-decoration-clone rounded-lg bg-[#38304f] px-1.5 py-0.5 text-[.93em] text-white"
      >
        {part}
      </strong>
    ) : (
      part
    ),
  );
}
function Lesson() {
  const { card, body } = Route.useLoaderData();
  const lang = useLang(),
    t = useT(),
    next = body.next ? tutorialBySlug(body.next) : undefined;
  const chip = "rounded-3xl bg-[#242230] px-4 py-2 text-sm text-[#e4daff]";
  return (
    <Layout>
      <article className={ink + " lesson"}>
        <style>{`@media print {
@page {margin: 15mm}
html:has(.lesson),body:has(.lesson),body:has(.lesson) * {background:white!important;color:black!important;box-shadow:none!important}
body:has(.lesson) :is(.site-ground > :not(main),nav,button,.print-hide){display:none!important}
.lesson li,.lesson details {break-inside:avoid}
.lesson img {width:125px;border:0}
.lesson details::details-content {content-visibility:visible!important}
}`}</style>
        <div className="mx-auto max-w-4xl px-5 py-12 md:py-20 print:py-0">
          <nav className="mb-8 flex flex-wrap items-center gap-3">
            <Link className={quietLink} to="/easelbook">
              Easelbook
            </Link>{" "}
            /{" "}
            <Link className={quietLink} to="/easelbook/learn">
              {t("Learn Easelbook")}
            </Link>
          </nav>
          <h1 className="font-display text-4xl text-white md:text-6xl">
            {card.title[lang]}
          </h1>
          <p className="mt-5 text-xl">{labels(card.goal[lang])}</p>
          <div className="my-7 flex flex-wrap gap-2">
            <span className={chip}>
              {card.minutes} {t("min")}
            </span>
            {card.pro && (
              <span className={chip}>
                {t("Pro feature after the launch offer")}
              </span>
            )}
            {body.before && (
              <span className={chip}>
                {t("Before you start")} · {labels(body.before[lang])}
              </span>
            )}
          </div>
          <LessonFilm
            key={lang + card.slug}
            slug={card.slug}
            title={card.title[lang]}
          />
          <ol>
            {body.steps.map((step, i) => (
              <li
                key={i}
                id={"step-" + (i + 1)}
                className="grid scroll-mt-24 items-start gap-6 border-t border-white/15 py-10 md:grid-cols-[1fr_auto] print:grid-cols-[1fr_auto] print:py-4"
              >
                <div className="md:sticky md:top-28 print:static">
                  <span className="inline-grid size-11 place-items-center rounded-full bg-[#af93fb] font-bold text-[#140e20]">
                    {i + 1}
                  </span>
                  <h2 className="mt-4 font-display text-3xl text-white">
                    {labels(step.title[lang])}
                  </h2>
                  <p className="mt-4 max-w-prose whitespace-pre-line text-lg leading-relaxed">
                    {labels(step.body[lang])}
                  </p>
                  {step.link && (
                    <Link
                      to="/easelbook"
                      hash={step.link.to}
                      className={quietLink + " mt-2"}
                    >
                      {step.link.label[lang]}
                    </Link>
                  )}
                </div>
                {step.shot && (
                  <img
                    className={phone + " mx-auto"}
                    {...sizesOf(picture(lang, step.shot), "320px")}
                    width={780}
                    height={1688}
                    loading={i ? "lazy" : "eager"}
                    decoding="async"
                    alt={step.alt?.[lang] ?? step.title[lang]}
                  />
                )}
              </li>
            ))}
          </ol>
          <section className="rounded-3xl bg-[#1e1a2c] p-6 leading-relaxed">
            <h2 className="font-display text-2xl text-[#c9b6ff]">
              {t("You should now see")}
            </h2>
            <p className="mt-3">{labels(body.result[lang])}</p>
            {body.tip && (
              <p className="mt-5">
                <strong>{t("Tip")}</strong> · {labels(body.tip[lang])}
              </p>
            )}
          </section>
          {body.trouble.length > 0 && (
            <section className="mt-12">
              <h2 className="mb-5 font-display text-3xl">
                {t("If it doesn't work")}
              </h2>
              {body.trouble.map((item) => (
                <details key={item.q.en} className="border-b border-white/15">
                  <summary className="cursor-pointer py-4 font-semibold marker:text-[#af93fb]">
                    {labels(item.q[lang])}
                  </summary>
                  <p className="pb-5 leading-relaxed">{labels(item.a[lang])}</p>
                </details>
              ))}
            </section>
          )}
          <p className="mt-10 text-sm text-[#c7c5d4]">
            {t(
              "The paintings and murals are by Miller S.K. The clients and amounts are examples.",
            )}
          </p>
          <div className="print-hide">
            <div className="my-14 text-center">
              <a
                className={action}
                href={"https://www.easelbookapp.com" + body.open}
              >
                {t("Open in Easelbook on the web")}
              </a>
              <p className="mt-3 text-sm text-[#c7c5d4]">
                {t("or open the app on your phone")}
              </p>
            </div>
            {next && (
              <section>
                <h2 className={sectionTitle + " mb-6"}>{t("Next tutorial")}</h2>
                <div className="sm:max-w-sm">
                  <LessonCard card={next} />
                </div>
              </section>
            )}
            <Link className={quietLink + " mt-6"} to="/easelbook/learn">
              {t("All tutorials")}
            </Link>
          </div>
        </div>
      </article>
    </Layout>
  );
}
