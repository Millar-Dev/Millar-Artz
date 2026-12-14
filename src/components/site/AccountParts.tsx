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
