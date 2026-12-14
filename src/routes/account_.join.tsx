import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { z } from "zod";
import { KeyRound, Loader2 } from "lucide-react";
import { Layout } from "@/components/site/Layout";
import { btnPrimary, container } from "@/components/site/Editorial";
import {
  card,
  GoogleButton,
  OrDivider,
  PasswordInput,
  privateHeaders,
  privateMeta,
  useErrorText,
} from "@/components/site/AccountParts";
import { acceptInvite, checkInvite } from "@/lib/data/portal";
import { markAccountSignedIn } from "@/lib/saved";
import { langOf, translator, useLang, useT } from "@/lib/i18n";

/**
 * Where a client lands from the studio's invitation (or password-reset)
 * link: they choose a password and are signed in. The link works once and
 * expires; only a hash of it is stored.
 */
export const Route = createFileRoute("/account_/join")({
  validateSearch: z.object({ t: z.string().max(100).optional() }),
  loaderDeps: ({ search }) => ({ t: search.t ?? "" }),
  loader: async ({ deps }) =>
    deps.t
      ? await checkInvite({ data: deps.t }).catch(() => ({
          valid: false as const,
          firstName: "",
          email: "",
        }))
      : { valid: false as const, firstName: "", email: "" },
  staleTime: 0,
  gcTime: 0,
  headers: privateHeaders,
  head: ({ matches }) => {
    const t = translator(langOf(matches));
    return {
      meta: [{ title: t("Set up your account | MillerArtz") }, ...privateMeta],
    };
  },
  component: Join,
});

function Join() {
  const t = useT();
  const errorText = useErrorText();
  const navigate = useNavigate();
  const invite = Route.useLoaderData();
  const { t: token = "" } = Route.useSearch();
  const lang = useLang();
  const googleHref = `/account/google?${new URLSearchParams({
    invite: token,
    ...(lang === "sw" ? { lang: "sw" } : {}),
  })}`;
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (password !== confirm)
      return setError(t("The two passwords don't match."));
    setBusy(true);
    setError("");
    try {
      const r = await acceptInvite({ data: { token, password } });
      if (!r.ok) return setError(t(r.error));
      markAccountSignedIn(true);
      await navigate({ to: "/account", search: {}, replace: true });
    } catch (err) {
      setError(errorText(err, "Something went wrong — please try again."));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Layout>
      <section
        className={`${container} grid place-items-center py-14 md:py-24`}
      >
        {invite.valid ? (
          <form onSubmit={submit} className={`${card} w-full max-w-md`}>
            <KeyRound size={24} className="text-gold" aria-hidden="true" />
            <h1 className="mt-4 font-display text-4xl leading-tight text-ink">
              {invite.firstName
                ? t("Welcome, {name}.", { name: invite.firstName })
                : t("Welcome.")}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink/75">
              {t(
                "Choose a password for your MillerArtz account. You'll sign in with {email}.",
                { email: invite.email },
              )}
            </p>
            {invite.google && (
              <div className="mt-6">
                <GoogleButton
                  href={googleHref}
                  label={t("Continue with Google")}
                />
                <p className="mt-2 text-center text-sm text-ink/65">
                  {t("No password needed.")}
                </p>
                <OrDivider label={t("or choose a password")} />
              </div>
            )}
            <div className={`${invite.google ? "" : "mt-6 "}space-y-4`}>
              <PasswordInput
                label={t("Password (at least 10 characters)")}
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
                autoFocus={!invite.google}
              />
              <PasswordInput
                label={t("The same password again")}
                value={confirm}
                onChange={setConfirm}
                autoComplete="new-password"
              />
            </div>
            <p className="mt-3 text-sm text-ink/65">
              {t("A short sentence you'll remember makes a strong password.")}
            </p>
            {error && (
              <p role="alert" className="mt-4 text-sm text-gold">
                {error}
              </p>
            )}
            <button
              type="submit"
              disabled={busy}
              className={`${btnPrimary} mt-6 w-full justify-center disabled:opacity-60`}
            >
              {busy && <Loader2 size={16} className="animate-spin" />}{" "}
              {t("Open my account")}
            </button>
          </form>
        ) : (
          <div className={`${card} w-full max-w-md`}>
            <h1 className="font-display text-4xl leading-tight text-ink">
              {t("This link has expired.")}
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-ink/75">
              {t(
                "Invitation links work once and only for a few days. Ask the studio for a new one — or sign in if you've already set your password.",
              )}
            </p>
            <div className="mt-6 flex flex-wrap gap-4">
              <Link to="/account" className={btnPrimary}>
                {t("Sign in")}
              </Link>
              <Link
                to="/contact"
                className="self-center text-[15px] underline underline-offset-2 hover:text-gold"
              >
                {t("Contact the studio")}
              </Link>
            </div>
          </div>
        )}
      </section>
    </Layout>
  );
}
