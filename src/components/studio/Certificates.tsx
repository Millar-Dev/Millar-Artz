import {
  IMAGE_ACCEPT,
  imageFormData,
  uploadErrorText,
} from "@/lib/image-prep";
import { dropRing, useImageDrop } from "@/components/ImageDrop";
import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  FileBadge,
  Loader2,
  PenLine,
  Search,
  ShieldOff,
  Upload,
  X,
} from "lucide-react";
import { sized } from "@/lib/images";
import type { Artwork } from "@/lib/gallery-data";
import {
  issueCertificate,
  listCertificates,
  revokeCertificate,
  verifyUrl,
  type CertificateRow,
} from "@/lib/data/certificates";
import {
  getSiteImage,
  updateSiteImage,
  uploadSiteImage,
} from "@/lib/data/site-images";
import { listClientNames } from "@/lib/data/crm";

/**
 * Studio → Certificates of authenticity.
 *
 * Issue: tap the artwork, confirm the edition and date, optionally note who
 * it is for (kept private) and whether to print the signature. The artwork's
 * details are copied onto the certificate at that moment.
 * Manage: open and print any certificate, copy its verification link, or
 * revoke it with a reason (revoked certificates stay on record and the
 * public check says so).
 */
const EDITIONS = [
  "Original — unique work",
  "Commissioned original",
  "Study — unique work",
];

export function CertificatesPanel({ artworks }: { artworks: Artwork[] }) {
  const [state, setState] = useState<{
    ready: boolean;
    rows: CertificateRow[];
  } | null>(null);
  const [error, setError] = useState("");
  const [issuing, setIssuing] = useState(false);
  const [signature, setSignature] = useState<string | null>(null);

  async function load() {
    setError("");
    try {
      setState(await listCertificates());
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load certificates.");
    }
  }
  useEffect(() => {
    void load();
    getSiteImage({ data: "certificate_signature" })
      .then((s) => setSignature(s?.image_path || null))
      .catch(() => setSignature(null));
  }, []);

  return (
    <section
      id="certificates"
      className="mt-16 scroll-mt-24 border-t border-ink/15 pt-10"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-3xl text-ink">
            Certificates of authenticity
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-ink/70">
            Issue a numbered certificate for any artwork in the archive. Each
            carries a QR code and check code that open the public page at
            millerartz.com/verify.
          </p>
        </div>
        {state?.ready && !issuing && (
          <button
            type="button"
            onClick={() => setIssuing(true)}
            className="inline-flex items-center gap-2 bg-gold px-5 py-2.5 text-sm font-medium text-on-gold hover:bg-gold-soft"
          >
            <FileBadge size={16} /> Issue a certificate
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="mt-4 text-sm text-gold">
          {error}
        </p>
      )}
      {!state && !error && (
        <p className="mt-4 inline-flex items-center gap-2 text-sm text-ink/70">
          <Loader2 size={14} className="animate-spin" /> Loading…
        </p>
      )}
      {state && !state.ready && (
        <div className="mt-6 border-l-2 border-gold bg-paper p-5 text-sm text-ink">
          <p className="font-medium">One database step first.</p>
          <p className="mt-1 text-ink/80">
            Open the Supabase SQL editor, paste the contents of{" "}
            <code>supabase/migrations/20261213_certificates.sql</code> and run
            it. Then reload this page.
          </p>
        </div>
      )}

      {state?.ready && (
        <>
          <SignatureControl signature={signature} onChange={setSignature} />
          {issuing && (
            <IssueForm
              artworks={artworks}
              existing={state.rows}
              hasSignature={Boolean(signature)}
              onCancel={() => setIssuing(false)}
              onIssued={async (row) => {
                setIssuing(false);
                await load();
                window.open(
                  `/studio/certificate/${row.number}`,
                  "_blank",
                  "noopener",
                );
              }}
            />
          )}
          <CertificateList rows={state.rows} onChanged={load} />
        </>
      )}
    </section>
  );
}

function SignatureControl({
  signature,
  onChange,
}: {
  signature: string | null;
  onChange: (s: string | null) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function upload(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    setError("");
    try {
      // A signature needn't be huge; transparency is kept.
      const fd = await imageFormData(file, { maxEdge: 1600 });
      const { imagePath } = await uploadSiteImage({ data: fd });
      await updateSiteImage({
        data: {
          id: "certificate_signature",
          imagePath,
          caption: "Artist signature for certificates",
        },
      });
      onChange(imagePath);
    } catch (e) {
      setError(uploadErrorText(e));
    } finally {
      setBusy(false);
    }
  }
  const drop = useImageDrop((f) => void upload(f));
  return (
    <div className="mt-6 flex flex-wrap items-center gap-4 text-sm">
      <span className="text-ink/70">Signature for printed certificates:</span>
      {signature ? (
        <img
          src={signature}
          alt="Current signature"
          className="h-10 w-auto bg-paper px-2"
        />
      ) : (
        <span className="text-ink/70">
          none uploaded — certificates print a line to sign by hand
        </span>
      )}
      <label
        {...drop.dropProps}
        className={`inline-flex cursor-pointer items-center gap-2 border border-ink/30 px-3 py-1.5 hover:border-ink ${dropRing(drop.dragging)}`}
      >
        {busy ? (
          <Loader2 size={14} className="animate-spin" />
        ) : (
          <Upload size={14} />
        )}
        {signature ? "Replace" : "Upload signature"}
        <input
          type="file"
          accept={IMAGE_ACCEPT}
          className="sr-only"
          onChange={(e) => upload(e.target.files?.[0])}
        />
      </label>
      {error && (
        <span role="alert" className="text-gold">
          {error}
        </span>
      )}
    </div>
  );
}

function IssueForm({
  artworks,
  existing,
  hasSignature,
  onCancel,
  onIssued,
}: {
  artworks: Artwork[];
  existing: CertificateRow[];
  hasSignature: boolean;
  onCancel: () => void;
  onIssued: (row: CertificateRow) => void;
}) {
  const [query, setQuery] = useState("");
  const [artworkId, setArtworkId] = useState("");
  const [edition, setEdition] = useState(EDITIONS[0]);
  const [issuedOn, setIssuedOn] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [collector, setCollector] = useState("");
  const [clientId, setClientId] = useState("");
  const [clients, setClients] = useState<{ id: string; name: string }[]>([]);
  useEffect(() => {
    listClientNames()
      .then(setClients)
      .catch(() => setClients([]));
  }, []);
  const [notes, setNotes] = useState("");
  const [signed, setSigned] = useState(hasSignature);
  const [confirmDuplicate, setConfirmDuplicate] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return artworks.filter(
      (a) =>
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.medium.toLowerCase().includes(q),
    );
  }, [artworks, query]);
  const chosen = artworks.find((a) => a.id === artworkId);
  const already = existing.filter(
    (c) => c.artwork_id === artworkId && c.status === "valid",
  );

  async function submit() {
    if (!chosen) return;
    if (already.length && !confirmDuplicate)
      return setError(
        `This work already has a valid certificate (${already[0].number}). Tick the box to issue another anyway.`,
      );
    setBusy(true);
    setError("");
    try {
      const row = await issueCertificate({
        data: {
          clientId: clientId || null,
          artworkId,
          edition,
          issuedOn,
          collectorName: collector,
          notes,
          signed: signed && hasSignature,
        },
      });
      onIssued(row);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Couldn't issue the certificate.",
      );
    } finally {
      setBusy(false);
    }
  }

  const chip = (on: boolean) =>
    `border px-3 py-1.5 text-sm ${on ? "border-ink bg-ink text-canvas" : "border-ink/25 hover:border-ink"}`;
  const input =
    "w-full border-b border-ink/30 bg-transparent py-2 text-sm text-ink placeholder:text-ink/60 focus:border-ink focus:outline-none";

  return (
    <div className="mt-6 border border-ink/15 bg-paper p-5 md:p-6">
      <div className="flex items-center justify-between">
        <h3 className="font-display text-2xl text-ink">New certificate</h3>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel"
          className="p-1 text-ink/70 hover:text-ink"
        >
          <X size={18} />
        </button>
      </div>

      <p className="mt-4 text-sm font-medium text-ink">1 · The artwork</p>
      <label className="relative mt-2 block max-w-sm">
        <Search
          size={14}
          className="absolute left-0 top-1/2 -translate-y-1/2 text-ink/60"
        />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Find by title or medium"
          aria-label="Find artwork"
          className={`${input} pl-6`}
        />
      </label>
      <ul className="mt-3 grid max-h-72 grid-cols-4 gap-2 overflow-y-auto sm:grid-cols-6 lg:grid-cols-8">
        {shown.map((a) => (
          <li key={a.id}>
            <button
              type="button"
              onClick={() => {
                setArtworkId(a.id);
                setConfirmDuplicate(false);
                setError("");
              }}
              aria-pressed={artworkId === a.id}
              title={a.title}
              className={`relative flex aspect-square w-full items-center justify-center bg-canvas p-1 ${artworkId === a.id ? "outline outline-2 outline-gold" : "opacity-85 hover:opacity-100"}`}
            >
              <img
                src={sized(a.image, 160)}
                alt={a.title}
                className="h-full w-full object-contain"
              />
              {existing.some(
                (c) => c.artwork_id === a.id && c.status === "valid",
              ) && (
                <span
                  className="absolute bottom-1 right-1 bg-ink px-1 text-[10px] text-canvas"
                  title="Already certified"
                >
                  ✓
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {chosen && (
        <>
          <p className="mt-4 text-sm text-ink">
            <em className="font-display text-lg">{chosen.title}</em>,{" "}
            {chosen.year} · {chosen.medium}
            {chosen.widthCm && chosen.heightCm
              ? ` · ${chosen.widthCm} × ${chosen.heightCm} cm`
              : " · no size recorded — add it to the artwork first if it should appear"}
          </p>

          <p className="mt-6 text-sm font-medium text-ink">
            2 · Edition and date
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {EDITIONS.map((e) => (
              <button
                key={e}
                type="button"
                onClick={() => setEdition(e)}
                aria-pressed={edition === e}
                className={chip(edition === e)}
              >
                {e}
              </button>
            ))}
          </div>
          <div className="mt-3 grid max-w-xl gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="text-xs text-ink/70">
                Edition wording (printed)
              </span>
              <input
                value={edition}
                onChange={(e) => setEdition(e.target.value.slice(0, 120))}
                className={input}
              />
            </label>
            <label className="block">
              <span className="text-xs text-ink/70">Date of issue</span>
              <input
                type="date"
                value={issuedOn}
                onChange={(e) => setIssuedOn(e.target.value)}
                className={input}
              />
            </label>
          </div>

          <p className="mt-6 text-sm font-medium text-ink">
            3 · For the studio's records (never printed or shown publicly)
          </p>
          <div className="mt-2 grid max-w-xl gap-4 sm:grid-cols-2">
            {clients.length > 0 && (
              <label className="block sm:col-span-2">
                <span className="text-xs text-ink/70">
                  Client (from Studio → Clients)
                </span>
                <select
                  value={clientId}
                  onChange={(e) => {
                    setClientId(e.target.value);
                    const c = clients.find((x) => x.id === e.target.value);
                    if (c && !collector) setCollector(c.name);
                  }}
                  className={input}
                >
                  <option value="">Not linked</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            <label className="block">
              <span className="text-xs text-ink/70">Collector's name</span>
              <input
                value={collector}
                onChange={(e) => setCollector(e.target.value.slice(0, 160))}
                className={input}
              />
            </label>
            <label className="block">
              <span className="text-xs text-ink/70">Notes</span>
              <input
                value={notes}
                onChange={(e) => setNotes(e.target.value.slice(0, 2000))}
                placeholder="e.g. sold 12 Dec, collected in person"
                className={input}
              />
            </label>
          </div>

          <label
            className={`mt-6 flex items-center gap-2 text-sm ${hasSignature ? "text-ink" : "text-ink/60"}`}
          >
            <input
              type="checkbox"
              checked={signed && hasSignature}
              disabled={!hasSignature}
              onChange={(e) => setSigned(e.target.checked)}
              className="h-4 w-4 accent-[var(--color-gold)]"
            />
            <PenLine size={14} /> Print my signature on this certificate{" "}
            {hasSignature ? "" : "(upload a signature above first)"}
          </label>

          {already.length > 0 && (
            <label className="mt-4 flex items-start gap-2 border-l-2 border-gold pl-3 text-sm text-ink">
              <input
                type="checkbox"
                checked={confirmDuplicate}
                onChange={(e) => setConfirmDuplicate(e.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[var(--color-gold)]"
              />
              This work already has a valid certificate (
              {already.map((c) => c.number).join(", ")}). Issue another anyway —
              for example a replacement; consider revoking the old one.
            </label>
          )}
        </>
      )}

      {error && (
        <p role="alert" className="mt-4 text-sm text-gold">
          {error}
        </p>
      )}
      <div className="mt-6 flex items-center gap-4">
        <button
          type="button"
          onClick={submit}
          disabled={!chosen || busy}
          className="inline-flex items-center gap-2 bg-gold px-5 py-2.5 text-sm font-medium text-on-gold disabled:opacity-50"
        >
          {busy ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Check size={14} />
          )}{" "}
          Issue certificate
        </button>
        <span className="text-xs text-ink/70">
          It opens ready to print in a new tab.
        </span>
      </div>
    </div>
  );
}

function CertificateList({
  rows,
  onChanged,
}: {
  rows: CertificateRow[];
  onChanged: () => Promise<void>;
}) {
  const [revoking, setRevoking] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState("");
  const [error, setError] = useState("");

  async function revoke(id: string) {
    setBusy(true);
    setError("");
    try {
      await revokeCertificate({ data: { id, reason } });
      setRevoking(null);
      setReason("");
      await onChanged();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't revoke.");
    } finally {
      setBusy(false);
    }
  }

  if (rows.length === 0)
    return (
      <p className="mt-6 text-sm text-ink/70">No certificates issued yet.</p>
    );
  return (
    <div className="mt-6">
      {error && (
        <p role="alert" className="mb-3 text-sm text-gold">
          {error}
        </p>
      )}
      <ul className="divide-y divide-ink/10 border-y border-ink/10">
        {rows.map((c) => (
          <li key={c.id} className="py-3">
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
              <span className="w-32 font-brand text-sm font-bold tracking-wide text-ink">
                {c.number}
              </span>
              <span className="min-w-0 flex-1 text-sm text-ink">
                <em className="font-display text-base">{c.title}</em>
                <span className="text-ink/70">
                  {" "}
                  · issued {c.issued_on}
                  {c.collector_name ? ` · ${c.collector_name}` : ""}
                </span>
              </span>
              <span
                className={`text-xs ${c.status === "valid" ? "text-ink" : "text-gold"}`}
              >
                {c.status === "valid"
                  ? "Valid"
                  : `Revoked ${c.revoked_on ?? ""}`}
              </span>
              <a
                href={`/studio/certificate/${c.number}`}
                target="_blank"
                rel="noopener"
                className="inline-flex items-center gap-1 text-sm text-ink/80 hover:text-ink"
              >
                Open & print <ExternalLink size={13} />
              </a>
              <button
                type="button"
                onClick={async () => {
                  await navigator.clipboard
                    ?.writeText(verifyUrl(c.number, c.check_code))
                    .catch(() => undefined);
                  setCopied(c.id);
                  setTimeout(() => setCopied(""), 2000);
                }}
                className="inline-flex items-center gap-1 text-sm text-ink/80 hover:text-ink"
              >
                <Copy size={13} /> {copied === c.id ? "Copied" : "Verify link"}
              </button>
              {c.status === "valid" && (
                <button
                  type="button"
                  onClick={() => setRevoking(revoking === c.id ? null : c.id)}
                  className="inline-flex items-center gap-1 text-sm text-ink/80 hover:text-gold"
                >
                  <ShieldOff size={13} /> Revoke
                </button>
              )}
            </div>
            {c.status === "revoked" && c.revoked_reason && (
              <p className="mt-1 pl-32 text-xs text-ink/70">
                Reason: {c.revoked_reason}
              </p>
            )}
            {revoking === c.id && (
              <div className="mt-3 flex flex-wrap items-end gap-3 border-l-2 border-gold pl-3">
                <label className="block min-w-[16rem] flex-1">
                  <span className="text-xs text-ink/70">
                    Why is it being revoked? (kept on record, not shown
                    publicly)
                  </span>
                  <input
                    value={reason}
                    onChange={(e) => setReason(e.target.value.slice(0, 300))}
                    className="w-full border-b border-ink/30 bg-transparent py-2 text-sm focus:border-ink focus:outline-none"
                  />
                </label>
                <button
                  type="button"
                  disabled={!reason.trim() || busy}
                  onClick={() => revoke(c.id)}
                  className="bg-gold px-4 py-2 text-sm text-on-gold disabled:opacity-50"
                >
                  {busy ? "Revoking…" : "Revoke certificate"}
                </button>
                <button
                  type="button"
                  onClick={() => setRevoking(null)}
                  className="text-sm text-ink/70 hover:text-ink"
                >
                  Cancel
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
