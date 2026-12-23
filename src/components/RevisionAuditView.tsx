import React, { useMemo, useState } from "react";
import { Check, Copy, Loader2, RefreshCw } from "lucide-react";
import { CitationStyle, GeneratedPaper } from "../types";
import { auditAcademicText, paperToFullText } from "../utils/academicAudit";
import { RichText } from "./RichText";

interface RevisionAuditViewProps {
  activePaper: GeneratedPaper | null;
  citationStyle: CitationStyle;
}

type RevisionMode = "humanize" | "paraphrase" | "apa7";

export const RevisionAuditView: React.FC<RevisionAuditViewProps> = ({
  activePaper,
  citationStyle,
}) => {
  const [bodyText, setBodyText] = useState("");
  const [refsText, setRefsText] = useState("");
  const [mode, setMode] = useState<RevisionMode>("humanize");
  const [isRevising, setIsRevising] = useState(false);
  const [revisedText, setRevisedText] = useState("");
  const [notes, setNotes] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const report = useMemo(
    () => auditAcademicText(bodyText, refsText),
    [bodyText, refsText]
  );

  const handleLoadActive = () => {
    if (!activePaper) return;
    setBodyText(paperToFullText(activePaper));
    setRefsText(activePaper.references.join("\n"));
    setRevisedText("");
    setNotes([]);
  };

  const handleRunRevision = async () => {
    const combined =
      mode === "apa7" && refsText.trim()
        ? `${bodyText.trim()}\n\nDAFTAR PUSTAKA\n${refsText.trim()}`
        : bodyText.trim() || refsText.trim();

    if (!combined) return;
    setIsRevising(true);
    setError(null);
    setRevisedText("");
    setNotes([]);

    try {
      const response = await fetch("/api/paper/humanize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          draftText: combined,
          mode,
          citationStyle,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal memproses revisi naskah.");
      }
      setRevisedText(data.revisedText || "");
      setNotes(Array.isArray(data.notes) ? data.notes : []);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Gagal memproses revisi naskah."
      );
    } finally {
      setIsRevising(false);
    }
  };

  const handleCopyRevised = async () => {
    if (!revisedText) return;
    await navigator.clipboard.writeText(revisedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E1E5EC] pb-5">
        <div>
          <p className="text-xs text-[#525C6C] mb-1">
            Detektor klise AI instan · Parafrase anti-patchwriting · Audit APA Edisi ke-7
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141923] tracking-tight">
            Revisi Kritis &amp; Audit Akademik
          </h1>
        </div>
        {activePaper && (
          <button
            type="button"
            onClick={handleLoadActive}
            className="px-3.5 py-2 rounded-md border border-[#CFD6E2] bg-white hover:bg-[#F7F9FC] text-xs font-medium text-[#183B7A] whitespace-nowrap transition-colors"
          >
            Muat dari Makalah Aktif
          </button>
        )}
      </div>

      {/* Mode Selector + Audit Summary Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Mode revisi"
          className="inline-flex flex-wrap items-center gap-1 p-1 bg-[#EAEFF5] rounded-md"
        >
          {(
            [
              { id: "humanize", label: "Hapus Klise AI & Pertajam" },
              { id: "paraphrase", label: "Parafrase Anti-Patchwriting" },
              { id: "apa7", label: "Rapikan Sitasi & APA 7" },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={mode === item.id}
              onClick={() => setMode(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                mode === item.id
                  ? "bg-white text-[#183B7A] shadow-xs"
                  : "text-[#525C6C] hover:text-[#141923]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Quiet unboxed metrics */}
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#525C6C]">
          <span className="font-mono tabular-nums text-[#141923]">
            {report.wordCount.toLocaleString("id-ID")} kata
          </span>
          <span aria-hidden="true">·</span>
          <span className={report.clicheCount > 0 ? "text-[#8E2A2A] font-medium" : ""}>
            {report.clicheCount} klise AI
          </span>
          <span aria-hidden="true">·</span>
          <span className={report.apaIssueCount > 0 ? "text-[#8E2A2A] font-medium" : ""}>
            {report.apaIssueCount} isu APA 7
          </span>
          <span aria-hidden="true">·</span>
          <span
            className={report.blacklistedCount > 0 ? "text-[#8E2A2A] font-medium" : ""}
          >
            {report.blacklistedCount} sumber terlarang
          </span>
        </div>
      </div>

      {/* Main Editor + Audit Findings */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-white border border-[#E1E5EC] rounded-md p-5 space-y-4">
            <div>
              <label
                htmlFor="audit-body"
                className="block text-xs font-semibold text-[#141923] mb-1.5"
              >
                Teks Isi Makalah / Paragraf yang Diperiksa
              </label>
              <textarea
                id="audit-body"
                rows={10}
                value={bodyText}
                onChange={(e) => setBodyText(e.target.value)}
                placeholder="Tempel isi makalah, draf Tugas Tutorial, atau kutipan paragraf di sini untuk pemindaian instan dan revisi kritis..."
                className="w-full px-3.5 py-2.5 text-sm leading-relaxed text-[#141923] border border-[#D4DAE4] rounded-md resize-y"
              />
            </div>

            <div>
              <label
                htmlFor="audit-refs"
                className="block text-xs font-semibold text-[#141923] mb-1.5"
              >
                Daftar Pustaka{" "}
                <span className="font-normal text-[#737E90]">
                  (opsional — untuk cek sinkronisasi sitasi &amp; aturan APA 7)
                </span>
              </label>
              <textarea
                id="audit-refs"
                rows={4}
                value={refsText}
                onChange={(e) => setRefsText(e.target.value)}
                placeholder="Tempel entri Daftar Pustaka di sini (satu entri per baris)..."
                className="w-full px-3.5 py-2 text-sm leading-relaxed font-manuscript text-[#141923] border border-[#D4DAE4] rounded-md resize-y"
              />
            </div>

            {error && (
              <p
                role="alert"
                className="text-xs text-[#8E2A2A] bg-[#FDF2F2] border border-[#F2CACA] rounded-md px-3 py-2"
              >
                {error}
              </p>
            )}

            <button
              type="button"
              onClick={handleRunRevision}
              disabled={isRevising || (!bodyText.trim() && !refsText.trim())}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-[#183B7A] hover:bg-[#122E61] disabled:bg-[#8DA0C2] text-white text-sm font-medium transition-colors"
            >
              {isRevising ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memproses revisi...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Jalankan Revisi AI</span>
                </>
              )}
            </button>
          </div>

          {/* Revised Output */}
          {revisedText && (
            <div className="bg-white border border-[#E1E5EC] rounded-md p-6 space-y-4">
              <div className="flex items-center justify-between border-b border-[#ECEFF4] pb-3">
                <h2 className="text-sm font-semibold text-[#141923]">
                  Hasil Revisi Akademik
                </h2>
                <button
                  type="button"
                  onClick={handleCopyRevised}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#183B7A] hover:underline"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#14532D]" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Hasil</span>
                    </>
                  )}
                </button>
              </div>

              <div className="font-manuscript text-[13.5px] leading-[1.7] text-black whitespace-pre-wrap text-justify">
                <RichText text={revisedText} />
              </div>

              {notes.length > 0 && (
                <div className="pt-4 border-t border-[#ECEFF4]">
                  <p className="text-xs font-semibold text-[#141923] mb-1.5">
                    Catatan Perbaikan
                  </p>
                  <ul className="list-disc pl-4 space-y-1 text-xs text-[#525C6C]">
                    {notes.map((n, i) => (
                      <li key={i}>{n}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Instant Audit Findings */}
        <aside className="lg:col-span-5 bg-white border border-[#E1E5EC] rounded-md p-6">
          <h2 className="text-sm font-semibold text-[#141923] pb-3 border-b border-[#ECEFF4]">
            Hasil Pemindaian Otomatis ({report.issues.length} temuan)
          </h2>

          {!bodyText.trim() && !refsText.trim() ? (
            <p className="py-10 text-center text-xs text-[#525C6C] leading-relaxed">
              Mulai tempel draf di kolom kiri untuk memeriksa klise AI, kata terlarang,
              kesalahan format APA 7, dan sumber daftar hitam secara langsung.
            </p>
          ) : report.issues.length === 0 ? (
            <div className="py-8 text-center space-y-1.5">
              <p className="text-sm font-medium text-[#14532D]">
                Tidak ada klise AI atau kesalahan APA 7 dasar terdeteksi.
              </p>
              <p className="text-xs text-[#525C6C]">
                Tetap lakukan pemeriksaan akhir atas keaslian data dan tautan DOI.
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-[#ECEFF4]">
              {report.issues.map((issue) => (
                <li key={issue.id} className="py-3.5 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#141923]">
                      {issue.title}
                    </span>
                    <span
                      className={`text-[11px] font-medium shrink-0 ${
                        issue.severity === "tinggi"
                          ? "text-[#8E2A2A]"
                          : issue.severity === "sedang"
                            ? "text-[#9A6B16]"
                            : "text-[#183B7A]"
                      }`}
                    >
                      {issue.severity === "tinggi"
                        ? "Prioritas tinggi"
                        : issue.severity === "sedang"
                          ? "Perlu tinjauan"
                          : "Pengingat"}
                    </span>
                  </div>
                  <p className="text-xs font-mono text-[#525C6C] bg-[#F7F9FC] px-2 py-1 rounded break-words">
                    {issue.match}
                  </p>
                  <p className="text-xs text-[#525C6C] leading-relaxed">
                    {issue.suggestion}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </main>
  );
};
