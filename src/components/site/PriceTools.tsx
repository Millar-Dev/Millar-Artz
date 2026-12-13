import { Link } from "@tanstack/react-router";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowUpRight, Check, Copy, MessageCircle } from "lucide-react";
import { useCurrency } from "@/components/site/CurrencyProvider";
import { currencyInfo, type CurrencyCode } from "@/lib/currency";
import { useT } from "@/lib/i18n";

/**
 * Shared pieces for the free pricing calculators (/tools/...): sliders with
 * a typed value, a currency picker, the live result card and the share row.
 *
 * Inputs are remembered in the visitor's browser so a returning artist sees
 * their own rates at once; nothing is sent anywhere.
 */

export const CALC_CURRENCIES: CurrencyCode[] = [
  "TZS",
  "KES",
  "UGX",
  "RWF",
  "USD",
  "EUR",
  "GBP",
  "ZAR",
];

/** Whole currencies (shillings, francs) vs ones with small units (dollars). */
export const isSmallUnit = (c: CurrencyCode) =>
  ["USD", "EUR", "GBP", "ZAR", "CHF", "CAD", "AUD"].includes(c);

/** State that survives a reload, read after hydration so SSR stays stable. */
export function useStoredState<T extends object>(key: string, initial: T) {
  const [value, setValue] = useState<T>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) setValue({ ...initial, ...JSON.parse(raw) });
    } catch {
      /* private mode or bad data: start fresh */
    }
    setReady(true);
    // initial is a constant per page
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore */
    }
  }, [key, value, ready]);
  const patch = (p: Partial<T>) => setValue((v) => ({ ...v, ...p }));
  return [value, patch, setValue] as const;
}

/** The visitor's site currency if the calculators offer it, else shillings. */
export function useDefaultCalcCurrency(): CurrencyCode {
  const { currency } = useCurrency();
  return CALC_CURRENCIES.includes(currency) ? currency : "TZS";
}

/** "TSh 520,000" / "US$910". */
export function money(n: number, c: CurrencyCode) {
  const { symbol } = currencyInfo(c);
  const x = Number.isFinite(n) ? n : 0;
  // Small rates (a dollar price per cm²) keep two decimals; prices don't.
  const v =
    x > 0 && x < 10
      ? x.toLocaleString("en-US", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
      : Math.round(x).toLocaleString("en-US");
  return /[A-Za-z]$/.test(symbol) ? `${symbol} ${v}` : `${symbol}${v}`;
}

/** A price a person would quote: 3 significant figures, rounded up. */
export function quoteRound(n: number) {
  if (!Number.isFinite(n) || n <= 0) return 0;
  const step = Math.max(1, 10 ** (Math.floor(Math.log10(n)) - 2));
  return Math.ceil(n / step) * step;
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={`glass rounded-3xl p-5 md:p-7 ${className}`}>
      {children}
    </div>
  );
}

export function CardTitle({
  n,
  children,
}: {
  n?: number;
  children: ReactNode;
}) {
  return (
    <h2 className="flex items-center gap-3 font-display text-2xl text-ink">
      {n !== undefined && (
        <span className="grid h-8 w-8 place-items-center rounded-full bg-gold font-sans text-sm font-semibold text-on-gold">
          {n}
        </span>
      )}
      {children}
    </h2>
  );
}

/** A labelled number with a slider under it. Typing past the slider's
 *  range is allowed: the slider is a quick way in, not a limit. */
export function SliderField({
  label,
  hint,
  value,
  onChange,
  min = 0,
  max,
  step = 1,
  prefix,
  suffix,
}: {
  label: string;
  hint?: string;
  value: number;
  onChange: (v: number) => void;
  min?: number;
  max: number;
  step?: number;
  prefix?: string;
  suffix?: string;
}) {
  const id = `f-${label.replace(/\W+/g, "-").toLowerCase()}`;
  return (
    <div className="space-y-2">
      <div className="flex items-end justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium text-ink/80">
          {label}
          {hint && (
            <span className="block text-xs font-normal text-ink/55">
              {hint}
            </span>
          )}
        </label>
        <div className="flex items-center gap-1.5 rounded-full border border-ink/15 bg-canvas/60 px-3 py-1.5 focus-within:border-gold">
          {prefix && <span className="text-sm text-ink/55">{prefix}</span>}
          <input
            id={id}
            type="number"
            inputMode="decimal"
            min={min}
            step={step}
            value={Number.isFinite(value) ? value : 0}
            onChange={(e) =>
              onChange(Math.max(min, Number(e.target.value) || 0))
            }
            className="w-24 bg-transparent text-right font-sans text-base font-semibold tabular-nums text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
          />
          {suffix && <span className="text-sm text-ink/55">{suffix}</span>}
        </div>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={Math.max(max, value)}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-gold"
      />
    </div>
  );
}

/** A row of pill choices. */
export function Chips<V extends string | number>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { value: V; label: string }[];
  value: V;
  onChange: (v: V) => void;
}) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium text-ink/80">{label}</p>
      <div
        className="flex flex-wrap gap-2"
        role="radiogroup"
        aria-label={label}
      >
        {options.map((o) => {
          const on = o.value === value;
          return (
            <button
              key={String(o.value)}
              type="button"
              role="radio"
              aria-checked={on}
              onClick={() => onChange(o.value)}
              className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                on
                  ? "bg-gold text-on-gold"
                  : "border border-ink/15 text-ink/80 hover:border-gold hover:text-ink"
              }`}
            >
              {o.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function CurrencyChips({
  value,
  onChange,
}: {
  value: CurrencyCode;
  onChange: (c: CurrencyCode) => void;
}) {
  const t = useT();
  return (
    <Chips
      label={t("Currency")}
      value={value}
      onChange={onChange}
      options={CALC_CURRENCIES.map((c) => ({
        value: c,
        label: currencyInfo(c).symbol,
      }))}
    />
  );
}

/** One line of the cost breakdown. */
export function Line({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div
      className={`flex items-baseline justify-between gap-4 py-2 ${
        strong
          ? "border-t border-ink/15 pt-3 font-semibold text-ink"
          : "text-ink/75"
      }`}
    >
      <span className="text-sm">{label}</span>
      <span className="font-sans tabular-nums">{value}</span>
    </div>
  );
}

/** Copy the quote, or open WhatsApp with it typed out. */
export function ShareQuote({ text }: { text: string }) {
  const t = useT();
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };
  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        onClick={copy}
        className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2.5 text-sm font-medium text-ink transition hover:border-gold"
      >
        {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
        {copied ? t("Copied") : t("Copy the quote")}
      </button>
      <a
        href={`https://wa.me/?text=${encodeURIComponent(text)}`}
        target="_blank"
        rel="noopener"
        className="inline-flex items-center gap-2 rounded-full border border-ink/20 px-4 py-2.5 text-sm font-medium text-ink transition hover:border-gold"
      >
        <MessageCircle className="h-4 w-4" />
        {t("Send on WhatsApp")}
      </a>
    </div>
  );
}

/** The Easelbook call to action every tool and guide ends with. */
export function EaselbookCta({ line }: { line?: string }) {
  const t = useT();
  return (
    <div className="glass-dark relative overflow-hidden rounded-3xl p-6 text-[#e6eee9] md:p-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-4">
          <img
            src="/easelbook/icon.svg"
            alt=""
            width={56}
            height={56}
            className="h-14 w-14 shrink-0"
          />
          <div>
            <p className="font-display text-2xl text-white md:text-3xl">
              {t("Save it as a quote, invoice it, get paid.")}
            </p>
            <p className="mt-2 max-w-xl text-sm text-[#e6eee9]/75">
              {line ??
                t(
                  "Easelbook, the free studio business app for artists, does this pricing for every job, turns it into a quote and an invoice, and tracks each payment, your expenses and your profit.",
                )}
            </p>
          </div>
        </div>
        <Link
          to="/easelbook"
          hash="download"
          className="inline-flex shrink-0 items-center gap-2 self-start rounded-full bg-[#7ccba8] px-6 py-3.5 font-semibold text-[#06110d] transition hover:bg-[#9adbbe] md:self-center"
        >
          {t("Download Easelbook free")}
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </div>
  );
}
