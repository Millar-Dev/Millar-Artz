import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { BrandLockup } from "./BrandLogo";
import { formatSize } from "@/lib/artwork-size";
import { sized } from "@/lib/images";

/**
 * The certificate of authenticity, laid out as one A4 page.
 *
 * Ivory paper, plum ink, the doorway pattern along the head and a fine band
 * of the doorway field along the foot; the MillerArtz lockup; the artwork's
 * photograph and particulars as they were on the day of issue; the studio's
 * statement; the artist's signature (printed when authorised, otherwise a
 * line to sign by hand); and the QR code that opens the public verification
 * page with this certificate's number and check code.
 *
 * Shown on screen at a reduced scale and printed at exactly 210 × 297 mm —
 * see the `certificate-sheet` rules in styles.css.
 */
export interface CertificateView {
  number: string;
  checkCode: string;
  verifyUrl: string;
  title: string;
  artist: string;
  year: number;
  medium: string;
  widthCm: number | null;
  heightCm: number | null;
  image: string;
  edition: string;
  issuedOn: string;
  status: "valid" | "revoked";
  revokedOn?: string | null;
  /** Printed only when the certificate was issued as signed. */
  signatureUrl?: string | null;
}

const longDate = (iso: string) =>
  new Date(`${iso}T12:00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

export function CertificateDocument({ c }: { c: CertificateView }) {
  const [qr, setQr] = useState("");
  useEffect(() => {
    QRCode.toString(c.verifyUrl, {
      type: "svg",
      margin: 0,
      errorCorrectionLevel: "M",
      color: { dark: "#2E1620", light: "#0000" },
    })
      .then(setQr)
      .catch(() => setQr(""));
  }, [c.verifyUrl]);

  const size = formatSize(c.widthCm, c.heightCm);

  return (
    <article
      className="certificate-sheet relative mx-auto flex flex-col overflow-hidden bg-[#F7F3EA] text-[#2E1620]"
      aria-label={`Certificate of authenticity ${c.number}`}
    >
      {/* Head: the original doorway tile. */}
      <div aria-hidden="true" className="pattern-doorways h-[16mm] shrink-0" />

      <div className="flex flex-1 flex-col px-[16mm] pb-[10mm] pt-[10mm]">
        <header className="flex items-start justify-between gap-6">
          <BrandLockup
            className="text-[15px] text-[#2E1620]"
            markClassName="h-[13mm] w-auto"
          />
          <div className="text-right text-[9pt] leading-snug">
            <p className="uppercase tracking-[0.18em] text-[#2E1620]/70">
              Certificate no.
            </p>
            <p className="font-brand text-[13pt] font-bold tracking-wide">
              {c.number}
            </p>
          </div>
        </header>

        <div className="mt-[10mm] border-t border-[#B09260] pt-[7mm]">
          <h1 className="font-display text-[30pt] font-medium leading-none">
            Certificate of Authenticity
          </h1>
          <p className="mt-[2mm] font-display text-[13pt] italic text-[#2E1620]/75">
            Cheti cha Uhalisi
          </p>
        </div>

        <div className="mt-[8mm] grid flex-1 grid-cols-[1fr_1fr] gap-[9mm]">
          <div className="flex items-start justify-center bg-[#E7DED0] p-[5mm]">
            <img
              src={sized(c.image, 1280)}
              alt={c.title}
              className="max-h-[96mm] w-auto max-w-full object-contain"
            />
          </div>
          <dl className="text-[10pt] leading-snug">
            {(
              [
                [
                  "Title",
                  <em key="t" className="font-display text-[15pt] italic">
                    {c.title}
                  </em>,
                ],
                ["Artist", c.artist],
                ["Year", String(c.year)],
                ["Medium", c.medium],
                ...(size
                  ? ([["Dimensions", size]] as [string, React.ReactNode][])
                  : []),
                ["Edition", c.edition],
                ["Date of issue", longDate(c.issuedOn)],
              ] as [string, React.ReactNode][]
            ).map(([k, v]) => (
              <div key={k} className="border-b border-[#2E1620]/15 py-[2.2mm]">
                <dt className="text-[7.5pt] uppercase tracking-[0.16em] text-[#2E1620]/65">
                  {k}
                </dt>
                <dd className="mt-[0.5mm]">{v}</dd>
              </div>
            ))}
          </dl>
        </div>

        <p className="mt-[7mm] max-w-[150mm] text-[9.5pt] leading-relaxed">
          This certifies that the artwork described above is an original work by{" "}
          {c.artist}, made by hand at the MillerArtz studio in Arusha, Tanzania,
          and that the particulars recorded here are true as of the date of
          issue. The certificate can be checked at any time with the code below.
        </p>

        <footer className="mt-[8mm] grid grid-cols-[1fr_auto] items-end gap-[10mm]">
          <div>
            <div className="flex h-[20mm] items-end">
              {c.signatureUrl ? (
                <img
                  src={c.signatureUrl}
                  alt="Signature of Miller S.K."
                  className="max-h-[20mm] w-auto object-contain"
                />
              ) : null}
            </div>
            <div className="mt-[1mm] w-[75mm] border-t border-[#2E1620] pt-[1.5mm] text-[8.5pt]">
              Miller S.K., artist — MillerArtz, Arusha
            </div>
          </div>
          <div className="flex items-end gap-[4mm]">
            <div className="text-right text-[7.5pt] leading-snug">
              <p className="uppercase tracking-[0.16em] text-[#2E1620]/65">
                Verify
              </p>
              <p className="font-medium">millerartz.com/verify</p>
              <p className="mt-[1mm] uppercase tracking-[0.16em] text-[#2E1620]/65">
                Check code
              </p>
              <p className="font-brand text-[10pt] font-bold tracking-[0.12em]">
                {c.checkCode}
              </p>
            </div>
            <div
              className="h-[26mm] w-[26mm] [&_svg]:h-full [&_svg]:w-full"
              role="img"
              aria-label={`QR code linking to ${c.verifyUrl}`}
              dangerouslySetInnerHTML={{ __html: qr }}
            />
          </div>
        </footer>
      </div>

      {/* Foot: a fine band of the doorway field. */}
      <div
        aria-hidden="true"
        className="pattern-field h-[7mm] shrink-0 border-t border-[#B09260]/60"
      />

      {c.status === "revoked" && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 flex items-center justify-center"
        >
          <span className="-rotate-[24deg] border-[3px] border-[#8A3350] px-[8mm] py-[3mm] font-brand text-[34pt] font-bold uppercase tracking-[0.2em] text-[#8A3350]/85">
            Revoked{c.revokedOn ? ` ${c.revokedOn}` : ""}
          </span>
        </div>
      )}
    </article>
  );
}
