import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, useApi } from "../lib/api";

const control =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md border border-[#d8cbb8] px-4 py-2 text-sm transition-colors hover:bg-[#eee5d7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#b08a4e] disabled:opacity-50";

export default function Legal() {
  const me = useApi("/me");
  const [exporting, setExporting] = useState(false);
  const [erasureOpen, setErasureOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    document.title = "Privacy, Terms & Data Rights | Hoe Studio";
  }, []);

  async function handleDownloadData() {
    setExporting(true);
    setNotice("");
    try {
      const data = await api("/me/export");
      const blob = new Blob([JSON.stringify(data, null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `hoe-studio-personal-data-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setNotice("Your NDPA 2023 personal data archive has been downloaded.");
    } catch (e) {
      setNotice(`Export failed: ${e.message}`);
    } finally {
      setExporting(false);
    }
  }

  async function handleErasureRequest(e) {
    e.preventDefault();
    setSubmitting(true);
    setNotice("");
    try {
      const res = await api("/me/erasure-request", {
        method: "POST",
        body: JSON.stringify({ reason }),
      });
      setNotice(res.message);
      setErasureOpen(false);
      setReason("");
    } catch (err) {
      setNotice(`Request failed: ${err.message}`);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto min-h-[75vh] max-w-4xl px-4 pb-20 pt-28 font-body text-[#241c16] sm:px-8 sm:pt-32">
      <header className="border-b border-[#ded4c5] pb-6">
        <p className="text-xs uppercase tracking-widest text-[#9a8a74]">
          Federal Republic of Nigeria • Regulatory & Constitutional Compliance
        </p>
        <h1 className="mt-1 font-display text-3xl sm:text-4xl">
          Privacy Policy, Terms of Service & Data Rights
        </h1>
        <p className="mt-2 text-sm text-[#80705d]">
          Effective Date: December 2026 • Governed by the Constitution of the
          Federal Republic of Nigeria 1999 (as amended), the Nigeria Data
          Protection Act (NDPA) 2023, the Copyright Act 2022, and the Evidence
          Act 2011 (as amended 2023).
        </p>
      </header>

      <div className="mt-8 space-y-10 text-sm leading-relaxed text-[#46372a]">
        <section>
          <h2 className="font-display text-xl text-[#241c16]">
            1. Constitutional Privacy & Data Collection (Section 37 & NDPA 2023)
          </h2>
          <p className="mt-2">
            In compliance with <strong>Section 37 of the 1999 Constitution</strong>{" "}
            (guaranteeing the privacy of citizens, their homes, correspondence,
            and electronic communications) and the{" "}
            <strong>Nigeria Data Protection Act (NDPA) 2023</strong>, Hoe Studio
            collects only the personal data strictly necessary to deliver
            commissioned photography and videography projects:
          </p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5">
            <li>
              <strong>Account & Delivery Identifiers:</strong> Email addresses
              of project owners, approved recipients (maximum 3 per project),
              and authorized studio editors/managers.
            </li>
            <li>
              <strong>Commissioned Media Files:</strong> High-resolution
              photographs and videos uploaded to private encrypted cloud buckets,
              verified with SHA-256 cryptographic checksums.
            </li>
            <li>
              <strong>Security & Statutory Traffic Logs:</strong> IP addresses,
              session hashes, timestamps, and file access events retained for{" "}
              <strong>two (2) years</strong> in an append-only tamper-evident
              ledger pursuant to{" "}
              <strong>
                Section 38 of the Cybercrimes (Prohibition, Prevention, etc.)
                (Amendment) Act 2024
              </strong>
              .
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-display text-xl text-[#241c16]">
            2. Lawful Basis & Explicit Portfolio Consent
          </h2>
          <p className="mt-2">
            Private client galleries are processed under{" "}
            <strong>contractual necessity</strong>. No client photograph or
            video is ever displayed on our public portfolio without the project
            owner&apos;s explicit, revocable opt-in toggle (
            <code>public_consent</code>). Withdrawing consent immediately
            removes the project&apos;s media from public endpoints and records
            the withdrawal timestamp.
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl text-[#241c16]">
            3. Intellectual Property & Consumer Terms (Copyright Act 2022 & FCCPA 2018)
          </h2>
          <p className="mt-2">
            Under the <strong>Copyright Act 2022</strong>, Hoe Studio retains
            statutory copyright in original photographic and audiovisual works
            unless assigned in writing, while granting commissioned clients a
            perpetual, royalty-free personal license to download, print, and
            share their delivered files with approved recipients. All service
            packages, prices in Nigerian Naira (<strong>NGN</strong>), and
            deliverable scopes are disclosed prior to project creation in
            accordance with the{" "}
            <strong>
              Federal Competition and Consumer Protection Act (FCCPA) 2018
            </strong>
            .
          </p>
        </section>

        <section>
          <h2 className="font-display text-xl text-[#241c16]">
            4. Data Breach Response & Cross-Border Processors
          </h2>
          <p className="mt-2">
            Encrypted media objects and database records may be hosted on
            enterprise cloud infrastructure (including Cloudflare R2) bound by
            written Data Processing Agreements ensuring adequacy safeguards
            under Part VI of the NDPA 2023. In the unlikely event of a personal
            data breach posing a risk to individual rights, Hoe Studio notifies
            the <strong>Nigeria Data Protection Commission (NDPC)</strong>{" "}
            within <strong>72 hours</strong> and alerts affected clients without
            undue delay.
          </p>
        </section>

        <section className="rounded-lg border border-[#e0d6c8] bg-[#fffdf9] p-6">
          <h2 className="font-display text-xl text-[#241c16]">
            5. Exercise Your NDPA 2023 Data Subject Rights
          </h2>
          <p className="mt-2 text-[#5d4f42]">
            Under Part IV of the Nigeria Data Protection Act 2023, you have the
            right to access, port, rectify, or request erasure of your personal
            data, as well as the right to lodge a complaint with the{" "}
            <strong>Nigeria Data Protection Commission (NDPC)</strong>.
          </p>

          {notice && (
            <p
              className="mt-4 rounded-md border border-[#c7d3bc] bg-[#eef3e8] p-3 text-xs text-[#3b4d2b]"
              role="status"
            >
              {notice}
            </p>
          )}

          {me.data ? (
            <div className="mt-5 space-y-4">
              <p className="text-xs text-[#80705d]">
                Signed in as <strong>{me.data.email}</strong>
              </p>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleDownloadData}
                  disabled={exporting}
                  className={`${control} border-[#241c16] bg-[#241c16] text-[#fbf8f2] hover:bg-[#46372a]`}
                >
                  {exporting ? "Preparing archive…" : "Download My Data (JSON)"}
                </button>
                <button
                  type="button"
                  onClick={() => setErasureOpen((v) => !v)}
                  className={control}
                >
                  Request Account Erasure
                </button>
              </div>

              {erasureOpen && (
                <form
                  onSubmit={handleErasureRequest}
                  className="mt-4 space-y-3 border-t border-[#e0d6c8] pt-4"
                >
                  <label className="block text-xs font-medium text-[#241c16]">
                    Reason or specific projects to erase (optional)
                    <textarea
                      rows={3}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      placeholder="Specify any details for our Data Protection Officer…"
                      className="mt-1.5 w-full rounded-md border border-[#d8cbb8] bg-transparent p-2.5 text-sm outline-none focus:border-[#b08a4e]"
                    />
                  </label>
                  <p className="text-xs text-[#80705d]">
                    Note: Personal profile and gallery files are erased upon
                    verification, while immutable security audit entries
                    mandated by Section 38 of the Cybercrimes (Amendment) Act
                    2024 are retained for the statutory 2-year window.
                  </p>
                  <button
                    type="submit"
                    disabled={submitting}
                    className={`${control} border-[#934c39] bg-[#934c39] text-white hover:bg-[#7a3c2c]`}
                  >
                    {submitting
                      ? "Submitting request…"
                      : "Submit NDPA Erasure Request"}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div className="mt-4">
              <Link to="/login" className={control}>
                Sign in to download or manage your personal data
              </Link>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}