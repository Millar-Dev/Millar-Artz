import { createFileRoute, Link } from "@tanstack/react-router";
import { Layout } from "@/components/site/Layout";
import {
  FirstSteps,
  LessonCard,
  action,
  ink,
  quietLink,
  sectionTitle,
} from "@/components/site/EaselbookLessons";
import { tutorialGroups, tutorials } from "@/lib/data/tutorials";
import { langOf, translator, useLang, useT } from "@/lib/i18n";
import { canonical, seoMeta } from "@/lib/seo";

const path = "/easelbook/learn";
export const Route = createFileRoute("/easelbook_/learn")({
  head: ({ matches }) => {
    const lang = langOf(matches),
      t = translator(lang);
    return {
      meta: seoMeta(
        t("Learn Easelbook") + " | MillerArtz",
        t(
          "Follow short tutorials to set up your studio, price work, send invoices and share progress with clients.",
        ),
        path,
        undefined,
        lang,
      ),
      links: [canonical(path, lang)],
    };
  },
  component: Learn,
});
function Learn() {
  const lang = useLang(),
    t = useT();
  return (
    <Layout>
      <div className={ink}>
        <div className="mx-auto max-w-6xl px-5 py-10 md:py-20">
          <Link to="/easelbook" className={quietLink}>
            Easelbook
          </Link>
          <h1 className="my-4 font-display text-5xl text-white md:text-7xl">
            {t("Learn Easelbook")}
          </h1>
          <p className="text-xl text-[#c7c5d4]">
            {t("What do you want to do?")}{" "}
            {t("Read it with pictures, or watch the short film.")}
          </p>
          <section className="mt-10">
            <h2 className="font-display text-3xl">
              {t("New here? Start with these four")}
            </h2>
            <FirstSteps />
          </section>
          {tutorialGroups.map((group) => (
            <section
              key={group.id}
              className="mt-16 border-t border-white/15 pt-12"
            >
              <h2 className={sectionTitle}>{group.title[lang]}</h2>
              <p className="mt-3 text-lg text-[#c7c5d4]">{group.line[lang]}</p>
              <div
                className={`mt-7 grid gap-4 sm:grid-cols-2 ${tutorials.filter((card) => card.group === group.id).length % 3 ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}
              >
                {tutorials
                  .filter((card) => card.group === group.id)
                  .map((card) => (
                    <LessonCard key={card.slug} card={card} />
                  ))}
              </div>
            </section>
          ))}
          <div className="mt-14 flex flex-wrap items-center gap-6">
            <Link className={quietLink} to="/contact">
              {t("Still stuck?")}
            </Link>
            <Link className={action} to="/easelbook" hash="download">
              {t("Download Easelbook free")}
            </Link>
          </div>
        </div>
      </div>
    </Layout>
  );
}
