import {
  IMAGE_ACCEPT,
  prepareImage,
  uploadErrorText,
} from "@/lib/image-prep";
import { dropRing, useImageDrop } from "@/components/ImageDrop";
import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  Check,
  Copy,
  ImagePlus,
  KeyRound,
  Loader2,
  Mail,
  MessageCircle,
  Send,
  ShieldOff,
  Trash2,
} from "lucide-react";
import type { ClientRow, CommissionCard } from "@/lib/data/crm";
import {
  addCommissionUpdate,
  cancelClientInvites,
  createClientInvite,
  deleteCommissionUpdate,
  getClientPortal,
  markClientMessagesRead,
  setClientAccess,
  studioReply,
  type ClientPortalInfo,
} from "@/lib/data/portal-studio";

/**
 * The "Client account" part of a client's profile in the Studio: their
 * sign-in, the message thread, and the progress photos and concepts shared
 * with them.
 */

const btn =
  "inline-flex items-center gap-2 bg-gold px-4 py-2 text-sm font-medium text-on-gold transition-colors hover:bg-gold-soft disabled:opacity-50";
const quiet =
  "inline-flex items-center gap-1.5 border border-ink/25 px-3 py-1.5 text-sm hover:border-ink disabled:opacity-50";
const field =
  "w-full border-b border-ink/30 bg-transparent py-2 text-sm text-ink placeholder:text-ink/60 focus:border-ink focus:outline-none";
const when = (iso: string | null | undefined) =>
  iso
    ? new Date(iso).toLocaleString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

const APPROVAL_LABEL: Record<string, string> = {
  pending: "Waiting for the client",
  approved: "Approved",
  changes: "Changes asked for",
};

export function PortalPanel({
  client,
  commissions,
}: {
  client: ClientRow;
  commissions: CommissionCard[];
}) {
  const [info, setInfo] = useState<ClientPortalInfo | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [invite, setInvite] = useState<{
    url: string;
    expiresAt: string;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const next = await getClientPortal({ data: client.id });
      setInfo(next);
      if (next.messages.some((m) => m.sender === "client" && !m.read_at)) {
        void markClientMessagesRead({ data: client.id });
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't load the account.");
    }
  }, [client.id]);
  useEffect(() => {
    setInfo(null);
    setInvite(null);
    void load();
  }, [load]);

  async function run(key: string, fn: () => Promise<unknown>) {
    setBusy(key);
    setError("");
    try {
      await fn();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy("");
    }
  }

  const makeInvite = () =>
    run("invite", async () => {
      const r = await createClientInvite({ data: client.id });
      setInvite({
        url: `${window.location.origin}${r.path}`,
        expiresAt: r.expiresAt,
      });
      setCopied(false);
      await load();
    });

  const wa = client.phone.replace(/[^\d]/g, "");
  const first = client.name.split(/\s+/)[0] || client.name;
  const inviteMessage = invite
    ? `Hello ${first}, here is your private MillerArtz account: ${invite.url}\nOpen it to set up your account. The link works once and expires on ${new Date(invite.expiresAt).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.`
    : "";

  if (error && !info)
    return (
      <section className="mt-8 border-t border-ink/15 pt-6">
        <h3 className="font-display text-2xl text-ink">Client account</h3>
        <p role="alert" className="mt-2 text-sm text-gold">
          {error}
        </p>
      </section>
    );
  if (!info)
    return (
      <section className="mt-8 border-t border-ink/15 pt-6">
        <h3 className="font-display text-2xl text-ink">Client account</h3>
        <p className="mt-2 inline-flex items-center gap-2 text-sm text-ink/70">
          <Loader2 size={14} className="animate-spin" /> Loading…
        </p>
      </section>
    );

  const a = info.account;
  return (
    <section
      className="mt-8 border-t border-ink/15 pt-6"
      aria-label="Client account"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="font-display text-2xl text-ink">Client account</h3>
        <span className="text-sm text-ink/75">
          {a
            ? a.disabled
              ? "Access turned off"
              : `Active${a.lastLoginAt ? ` · last signed in ${when(a.lastLoginAt)}` : ""}`
            : info.openInvite
              ? `Invited · link open until ${when(info.openInvite.expiresAt)}`
              : "No account yet"}
        </span>
      </div>
      <p className="mt-1 text-sm text-ink/70">
        Their own page on the website for progress photos, concept approvals,
        payments, certificates, viewing rooms and messages. They sign in with{" "}
        {client.email ? (
          <strong className="font-medium text-ink">{client.email}</strong>
        ) : (
          "their email"
        )}{" "}
        and a password they choose from your invitation link.
      </p>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={makeInvite}
          disabled={busy === "invite"}
          className={btn}
        >
          {busy === "invite" ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <KeyRound size={14} />
          )}
          {a
            ? "New sign-in link (password reset)"
            : info.openInvite
              ? "New invitation link"
              : "Invite to an account"}
        </button>
        {info.openInvite && !invite && (
          <button
            type="button"
            className={quiet}
            disabled={busy === "cancel"}
            onClick={() =>
              run("cancel", async () => {
                await cancelClientInvites({ data: client.id });
                await load();
              })
            }
          >
            Cancel open link
          </button>
        )}
        {a && (
          <button
            type="button"
            className={quiet}
            disabled={busy === "access"}
            onClick={() =>
              run("access", async () => {
                if (
                  !a.disabled &&
                  !window.confirm(
                    `Turn off ${first}'s access? They'll be signed out everywhere.`,
                  )
                )
                  return;
                await setClientAccess({
                  data: { id: client.id, disabled: !a.disabled },
                });
                await load();
              })
            }
          >
            <ShieldOff size={14} />{" "}
            {a.disabled ? "Turn access back on" : "Turn off access"}
          </button>
        )}
      </div>

      {invite && (
        <div className="mt-4 border-l-2 border-gold bg-paper p-4 text-sm">
          <p className="font-medium text-ink">
            Send this link to {first}. It's shown only now.
          </p>
          <p className="mt-1 text-ink/75">
            It works once and expires {when(invite.expiresAt)}. Making a new one
            cancels this one.
          </p>
          <div className="mt-3 flex items-center gap-2">
            <input
              readOnly
              value={invite.url}
              onFocus={(e) => e.currentTarget.select()}
              className={`${field} font-mono text-xs`}
              aria-label="Invitation link"
            />
            <button
              type="button"
              className={quiet}
              onClick={async () => {
                await navigator.clipboard
                  .writeText(invite.url)
                  .catch(() => undefined);
                setCopied(true);
              }}
            >
              {copied ? <Check size={14} /> : <Copy size={14} />}{" "}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {wa.length >= 9 && (
              <a
                className={quiet}
                target="_blank"
                rel="noopener"
                href={`https://wa.me/${wa}?text=${encodeURIComponent(inviteMessage)}`}
              >
                <MessageCircle size={14} /> Send on WhatsApp
              </a>
            )}
            {client.email && (
              <a
                className={quiet}
                href={`mailto:${client.email}?subject=${encodeURIComponent("Your MillerArtz account")}&body=${encodeURIComponent(inviteMessage)}`}
              >
                <Mail size={14} /> Send by email
              </a>
            )}
          </div>
        </div>
      )}

      {a && (
        <p className="mt-4 text-sm text-ink/75">
          Signs in with{" "}
          {[
            a.hasPassword ? "email and password" : "",
            a.googleEmail ? `Google (${a.googleEmail})` : "",
          ]
            .filter(Boolean)
            .join(" or ")}
          .
        </p>
      )}
      {a && (
        <p className="mt-1 text-sm text-ink/75">
          Prefers{" "}
          {a.contactPref === "phone"
            ? "a phone call"
            : a.contactPref === "email"
              ? "email"
              : "WhatsApp"}{" "}
          · progress updates {a.notifyProgress ? "wanted" : "not wanted"} ·
          viewing-room invitations {a.notifyRooms ? "wanted" : "not wanted"} ·
          studio news {a.notifyNews ? "wanted" : "not wanted"} ·{" "}
          {a.lang === "sw" ? "Kiswahili" : "English"}
        </p>
      )}
      {info.rooms.length > 0 && (
        <p className="mt-2 text-sm text-ink/75">
          In viewing rooms:{" "}
          {info.rooms.map((r, i) => (
            <span key={r.id}>
              {i > 0 && ", "}
              <Link
                to="/studio/rooms"
                search={{ open: r.id }}
                className="underline underline-offset-2 hover:text-gold"
              >
                {r.title}
              </Link>
            </span>
          ))}
        </p>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-gold">
          {error}
        </p>
      )}

      <Messages
        info={info}
        clientId={client.id}
        first={first}
        hasAccount={Boolean(a)}
        onSent={(m) => setInfo({ ...info, messages: [...info.messages, m] })}
      />

      <Updates
        commissions={commissions}
        updates={info.updates}
        onAdded={(u) => setInfo({ ...info, updates: [u, ...info.updates] })}
        onRemoved={(id) =>
          setInfo({ ...info, updates: info.updates.filter((u) => u.id !== id) })
        }
      />
    </section>
  );
}

function Messages({
  info,
  clientId,
  first,
  hasAccount,
  onSent,
}: {
  info: ClientPortalInfo;
  clientId: string;
  first: string;
  hasAccount: boolean;
  onSent: (m: ClientPortalInfo["messages"][number]) => void;
}) {
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef<HTMLOListElement>(null);
  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight });
  }, [info.messages.length]);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!draft.trim()) return;
    setBusy(true);
    setError("");
    try {
      onSent(await studioReply({ data: { clientId, body: draft } }));
      setDraft("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't send.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-6">
      <h4 className="font-display text-xl text-ink">Messages</h4>
      {info.messages.length === 0 ? (
        <p className="mt-1 text-sm text-ink/70">
          No messages yet.{" "}
          {hasAccount
            ? `${first} sees what you write here on their account page.`
            : `${first} will see these once they set up their account.`}
        </p>
      ) : (
        <ol
          ref={listRef}
          className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1"
        >
          {info.messages.map((m) => (
            <li
              key={m.id}
              className={`flex ${m.sender === "studio" ? "justify-end" : ""}`}
            >
              <div
                className={`max-w-[85%] px-3 py-2 text-sm ${m.sender === "studio" ? "bg-gold/15 text-ink" : "bg-paper text-ink"}`}
              >
                <p className="whitespace-pre-wrap">{m.body}</p>
                <p className="mt-1 text-[11px] text-ink/60">
                  {m.sender === "studio" ? "You" : first} · {when(m.created_at)}
                </p>
              </div>
            </li>
          ))}
        </ol>
      )}
      <form onSubmit={send} className="mt-3 flex items-end gap-2">
        <textarea
          rows={2}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={`Write to ${first}…`}
          aria-label={`Message to ${first}`}
          className={`${field} resize-y`}
        />
        <button type="submit" disabled={busy || !draft.trim()} className={btn}>
          {busy ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Send size={14} />
          )}{" "}
          Send
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-sm text-gold">
          {error}
        </p>
      )}
    </div>
  );
}

function Updates({
  commissions,
  updates,
  onAdded,
  onRemoved,
}: {
  commissions: CommissionCard[];
  updates: ClientPortalInfo["updates"];
  onAdded: (u: ClientPortalInfo["updates"][number]) => void;
  onRemoved: (id: string) => void;
}) {
  const live = commissions.filter((c) => c.stage !== "archived");
  const [commissionId, setCommissionId] = useState(live[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const [approval, setApproval] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);
  const [preparing, setPreparing] = useState(false);
  // Converted as soon as it's chosen, so HEIC and other formats preview too.
  async function pick(raw: File | null | undefined) {
    if (!raw) return;
    setPreparing(true);
    setError("");
    try {
      setFile(await prepareImage(raw));
    } catch (e) {
      setError(uploadErrorText(e));
    } finally {
      setPreparing(false);
    }
  }
  const drop = useImageDrop((f) => void pick(f));

  useEffect(() => {
    if (!file) return setPreview("");
    const url = URL.createObjectURL(file);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  if (!live.length)
    return (
      <div className="mt-6">
        <h4 className="font-display text-xl text-ink">Progress & concepts</h4>
        <p className="mt-1 text-sm text-ink/70">
          Open a commission for this client to share progress photos and
          concepts with them.
        </p>
      </div>
    );

  async function share(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const fd = new FormData();
      fd.set("commissionId", commissionId);
      fd.set("title", title);
      fd.set("body", body);
      fd.set("needsApproval", approval ? "1" : "0");
      if (file) fd.set("file", file);
      onAdded(await addCommissionUpdate({ data: fd }));
      setTitle("");
      setBody("");
      setFile(null);
      setApproval(false);
      if (fileRef.current) fileRef.current.value = "";
    } catch (err) {
      setError(uploadErrorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mt-8">
      <h4 className="font-display text-xl text-ink">Progress & concepts</h4>
      <p className="mt-1 text-sm text-ink/70">
        Photos are stored privately and shown only to this client, through links
        that expire after an hour.
      </p>
      <form onSubmit={share} className="mt-3 space-y-3 bg-paper p-4">
        {live.length > 1 && (
          <div
            className="flex flex-wrap gap-2"
            role="group"
            aria-label="Commission"
          >
            {live.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={commissionId === c.id}
                onClick={() => setCommissionId(c.id)}
                className={`border px-3 py-1.5 text-sm ${commissionId === c.id ? "border-ink bg-ink text-canvas" : "border-ink/25 text-ink/85 hover:border-ink"}`}
              >
                {c.title}
              </button>
            ))}
          </div>
        )}
        <div className="flex flex-wrap items-start gap-4">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            {...drop.dropProps}
            className={`grid h-28 w-28 shrink-0 place-items-center overflow-hidden border border-dashed border-ink/40 text-ink/70 hover:border-ink ${dropRing(drop.dragging)}`}
            aria-label={file ? "Change photo" : "Add a photo"}
          >
            {preparing ? (
              <Loader2 size={20} className="animate-spin" />
            ) : preview ? (
              <img
                src={preview}
                alt=""
                className="h-full w-full object-cover"
              />
            ) : (
              <ImagePlus size={22} />
            )}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept={IMAGE_ACCEPT}
            className="hidden"
            onChange={(e) => void pick(e.target.files?.[0])}
          />
          <div className="min-w-0 flex-1 space-y-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Title — e.g. Underpainting done"
              aria-label="Update title"
              className={field}
            />
            <textarea
              rows={2}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="A few words for the client"
              aria-label="Update text"
              className={`${field} resize-y`}
            />
          </div>
        </div>
        <label className="flex items-center gap-2 text-sm text-ink/85">
          <input
            type="checkbox"
            checked={approval}
            onChange={(e) => setApproval(e.target.checked)}
            className="h-4 w-4 accent-[var(--color-gold)]"
          />
          Ask the client to approve this (a concept or sketch)
        </label>
        <button type="submit" disabled={busy} className={btn}>
          {busy ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Send size={14} />
          )}{" "}
          Share with the client
        </button>
        {error && (
          <p role="alert" className="text-sm text-gold">
            {error}
          </p>
        )}
      </form>

      {updates.length > 0 && (
        <ul className="mt-4 divide-y divide-ink/10 border-y border-ink/10">
          {updates.map((u) => (
            <li key={u.id} className="flex gap-3 py-3">
              {u.image ? (
                <a
                  href={u.image}
                  target="_blank"
                  rel="noopener"
                  className="shrink-0"
                >
                  <img
                    src={u.image}
                    alt=""
                    className="h-16 w-16 object-cover"
                    loading="lazy"
                  />
                </a>
              ) : null}
              <div className="min-w-0 flex-1 text-sm">
                <p className="text-ink">
                  {u.title || "Update"}{" "}
                  <span className="text-xs text-ink/60">
                    · {commissions.find((c) => c.id === u.commission_id)?.title}{" "}
                    · {when(u.created_at)}
                  </span>
                </p>
                {u.body && (
                  <p className="mt-0.5 whitespace-pre-wrap text-ink/80">
                    {u.body}
                  </p>
                )}
                {u.needs_approval && (
                  <p
                    className={`mt-1 text-xs ${u.approval === "changes" ? "text-gold" : "text-ink/75"}`}
                  >
                    {APPROVAL_LABEL[u.approval] ?? u.approval}
                    {u.client_response ? ` — “${u.client_response}”` : ""}
                  </p>
                )}
              </div>
              <button
                type="button"
                aria-label="Remove this update"
                className="self-start text-ink/60 hover:text-gold"
                onClick={async () => {
                  if (
                    !window.confirm(
                      "Remove this update? The client will no longer see it.",
                    )
                  )
                    return;
                  try {
                    await deleteCommissionUpdate({ data: u.id });
                    onRemoved(u.id);
                  } catch (err) {
                    setError(
                      err instanceof Error ? err.message : "Couldn't remove.",
                    );
                  }
                }}
              >
                <Trash2 size={15} />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
