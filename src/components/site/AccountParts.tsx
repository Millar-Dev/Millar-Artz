import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useT } from "@/lib/i18n";

/** Shared bits of the client account pages and viewing rooms. */

export const card = "glass rounded-3xl p-5 md:p-7";
export const fieldCls =
  "w-full rounded-2xl border border-ink/20 bg-canvas/60 px-4 py-3 text-[15px] text-ink placeholder:text-ink/55 focus:border-ink focus:outline-none";
export const pill = (on: boolean) =>
  `rounded-full border px-4 py-2 text-sm transition-colors ${on ? "border-ink bg-ink text-canvas" : "border-ink/25 text-ink/85 hover:border-ink"}`;

/** The private pages answer with these headers: never cached by a shared
 *  cache, never indexed, and their links (which can hold a one-time token)
 *  never sent on as a referrer. */
export const privateHeaders = () => ({
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "Referrer-Policy": "no-referrer",
});
export const privateMeta = [
  { name: "robots", content: "noindex, nofollow" },
  { name: "referrer", content: "no-referrer" },
];

export function PasswordInput({
  value,
  onChange,
  label,
  autoComplete,
  autoFocus,
}: {
  value: string;
  onChange: (v: string) => void;
  label: string;
  autoComplete: string;
  autoFocus?: boolean;
}) {
  const t = useT();
  const [shown, setShown] = useState(false);
  return (
    <label className="block">
      <span className="text-sm text-ink/75">{label}</span>
      <span className="relative mt-1.5 block">
        <input
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          required
          className={`${fieldCls} pr-12`}
        />
        <button
          type="button"
          onClick={() => setShown(!shown)}
          aria-label={shown ? t("Hide password") : t("Show password")}
          className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink/60 hover:text-ink"
        >
          {shown ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </span>
    </label>
  );
}

/** Translates a message from the server when there's a translation for it. */
export function useErrorText() {
  const t = useT();
  return (e: unknown, fallback: string) =>
    t(e instanceof Error && e.message ? e.message : fallback);
}

/** Google's own "G", as Google asks sign-in buttons to show it. */
function GoogleG() {
  return (
    <svg viewBox="0 0 48 48" width="18" height="18" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

/** A full-width "Continue with Google" button. A plain link: the server
 *  takes it from there and sends the visitor to Google. */
export function GoogleButton({ href, label }: { href: string; label: string }) {
  return (
    <a
      href={href}
      className="flex w-full items-center justify-center gap-3 rounded-full border border-ink/20 bg-white px-6 py-3.5 text-[15px] font-medium text-[#1f1f1f] shadow-sm transition hover:border-ink/40 hover:shadow"
    >
      <GoogleG /> {label}
    </a>
  );
}

export function OrDivider({ label }: { label: string }) {
  return (
    <div
      className="my-6 flex items-center gap-3 text-sm text-ink/60"
      role="separator"
    >
      <span className="h-px flex-1 bg-ink/15" />
      {label}
      <span className="h-px flex-1 bg-ink/15" />
    </div>
  );
}

/** What a `?google=` result on the account page means. */
export const GOOGLE_RESULT: Record<string, string> = {
  off: "Google sign-in isn't switched on yet. Please use your email and password.",
  cancelled: "Google sign-in was cancelled.",
  failed: "Google sign-in didn't work. Please try again.",
  expired:
    "This invitation has expired or was already used. Ask the studio for a new one.",
  taken:
    "That Google account is already connected to another MillerArtz account.",
  "no-account":
    "There's no MillerArtz account for that Google account. Accounts are by invitation — ask the studio, or sign in with your email and password.",
  connected: "Google is connected. Next time, just tap Continue with Google.",
};
