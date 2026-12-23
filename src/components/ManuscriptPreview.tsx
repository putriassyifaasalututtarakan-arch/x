import React, { useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Edit3,
  FileText,
  Loader2,
  Printer,
  RefreshCw,
} from "lucide-react";
import {
  GeneratedPaper,
  PaperFormState,
  ReferenceItem,
} from "../types";
import {
  auditAcademicText,
  paperToFullText,
} from "../utils/academicAudit";
import { RichText } from "./RichText";

type PreviewView = "all" | "cover" | "body" | "refs";

interface ManuscriptPreviewProps {
  form: PaperFormState;
  paper: GeneratedPaper | null;
  isGenerating: boolean;
  isExporting: boolean;
  onExportDocx: () => void;
  onUpdatePaper: (next: GeneratedPaper) => void;
  onOpenAudit: () => void;
  onOpenReferenceSearch: () => void;
  onLoadSample: () => void;
  references: ReferenceItem[];
}

export const ManuscriptPreview: React.FC<ManuscriptPreviewProps> = ({
  form,
  paper,
  isGenerating,
  isExporting,
  onExportDocx,
  onUpdatePaper,
  onOpenAudit,
  onOpenReferenceSearch,
  onLoadSample,
  references,
}) => {
  const [view, setView] = useState<PreviewView>("all");
  const [editMode, setEditMode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [revisingSectionKey, setRevisingSectionKey] = useState<string | null>(null);
  const [reviseMessage, setReviseMessage] = useState<string | null>(null);
  const [reviseError, setReviseError] = useState<string | null>(null);

  const audit = useMemo(() => {
    if (!paper) return null;
    return auditAcademicText(
      paperToFullText(paper),
      paper.references.join("\n")
    );
  }, [paper]);

  const handleCopyText = async () => {
    if (!paper) return;
    const sections: string[] = [
      paper.title.toUpperCase(),
      `Mata Kuliah: ${form.courseCode} ${form.courseName}`.trim(),
      `Disusun oleh: ${form.studentName || "[Nama]"} (${form.studentNim || "[NIM]"})`,
      "",
    ];
    if (form.includePreface && paper.preface.length > 0) {
      sections.push("KATA PENGANTAR", ...paper.preface, "");
    }
    sections.push(
      "BAB I PENDAHULUAN",
      "1.1 Latar Belakang",
      ...paper.introduction.background,
      "1.2 Rumusan Masalah",
      ...paper.introduction.problemFormulation.map((q, i) => `${i + 1}. ${q}`),
      "1.3 Tujuan Penulisan",
      ...paper.introduction.objectives.map((o, i) => `${i + 1}. ${o}`),
      "",
      "BAB II PEMBAHASAN"
    );
    for (const sec of paper.discussionSections) {
      sections.push(sec.heading, ...sec.paragraphs, "");
    }
    sections.push(
      "BAB III PENUTUP",
      "3.1 Kesimpulan",
      ...paper.conclusion.summary,
      "3.2 Saran",
      ...paper.conclusion.recommendations.map((r, i) => `${i + 1}. ${r}`),
      "",
      "DAFTAR PUSTAKA",
      ...paper.references
    );
    await navigator.clipboard.writeText(sections.join("\n\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleReviseSection = async (
    key: string,
    heading: string,
    paragraphs: string[],
    applyUpdate: (updatedParagraphs: string[]) => void
  ) => {
    setRevisingSectionKey(key);
    setReviseMessage(null);
    setReviseError(null);
    try {
      const response = await fetch("/api/paper/revise-section", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          heading,
          paragraphs,
          citationStyle: form.citationStyle,
          references,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal merevisi bagian ini.");
      }
      if (Array.isArray(data.paragraphs) && data.paragraphs.length > 0) {
        applyUpdate(data.paragraphs);
        setReviseMessage(
          `${heading} diperbarui: ${(data.changesSummary || []).join(" · ")}`
        );
      }
    } catch (err) {
      setReviseError(
        err instanceof Error ? err.message : "Gagal merevisi bagian ini."
      );
    } finally {
      setRevisingSectionKey(null);
    }
  };

  // Loading state while generating manuscript
  if (isGenerating) {
    return (
      <section className="flex-1 bg-[#F4F6F9] lg:h-[calc(100vh-4rem)] overflow-y-auto px-4 sm:px-8 py-8 flex items-start justify-center">
        <div className="w-full max-w-[794px] bg-white border border-[#E1E5EC] shadow-sm rounded-xs px-10 sm:px-14 py-14 space-y-6">
          <div className="flex items-center justify-between text-xs text-[#525C6C] border-b border-[#ECEFF4] pb-4">
            <span className="font-medium text-[#183B7A]">
              Menyusun argumen kritis &amp; memeriksa struktur UT...
            </span>
            <Loader2 className="w-4 h-4 animate-spin text-[#183B7A]" />
          </div>
          <div className="space-y-3 animate-pulse">
            <div className="h-6 bg-[#ECEFF4] rounded w-3/4 mx-auto" />
            <div className="h-4 bg-[#F1F3F7] rounded w-1/2 mx-auto" />
            <div className="pt-8 space-y-2.5">
              <div className="h-3.5 bg-[#ECEFF4] rounded w-full" />
              <div className="h-3.5 bg-[#ECEFF4] rounded w-[94%]" />
              <div className="h-3.5 bg-[#ECEFF4] rounded w-[89%]" />
              <div className="h-3.5 bg-[#ECEFF4] rounded w-[96%]" />
              <div className="h-3.5 bg-[#ECEFF4] rounded w-4/5" />
            </div>
            <div className="pt-6 space-y-2.5">
              <div className="h-3.5 bg-[#ECEFF4] rounded w-full" />
              <div className="h-3.5 bg-[#ECEFF4] rounded w-[92%]" />
              <div className="h-3.5 bg-[#ECEFF4] rounded w-[85%]" />
            </div>
          </div>
          <p className="text-xs text-[#737E90] pt-4 text-center">
            Naskah bebas klise AI dan patuh pada anti-halusinasi referensi sedang disusun.
          </p>
        </div>
      </section>
    );
  }

  // Empty initial state — clear instructional editorial desk
  if (!paper) {
    return (
      <section className="flex-1 bg-[#F4F6F9] lg:h-[calc(100vh-4rem)] overflow-y-auto px-6 py-12 flex items-center justify-center">
        <div className="w-full max-w-[600px] bg-white border border-[#E1E5EC] rounded-md px-8 sm:px-10 py-10">
          <div className="w-10 h-10 rounded-md bg-[#F1F5FC] flex items-center justify-center text-[#183B7A] mb-5">
            <FileText className="w-5 h-5" />
          </div>
          <h2 className="font-display text-2xl font-semibold text-[#141923] tracking-tight text-balance">
            Meja Naskah Akademik Universitas Terbuka
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#525C6C]">
            Isi judul atau tempel instruksi soal Tuton di panel kiri untuk menyusun
            draf makalah, Tugas Tutorial, atau Karil siap sunting sesuai Lampiran
            Peraturan Rektor UT Nomor 202 Tahun 2022 dan APA Edisi ke-7.
          </p>

          <dl className="mt-7 divide-y divide-[#ECEFF4] border-y border-[#ECEFF4] text-xs">
            <div className="py-3 grid grid-cols-3 gap-4">
              <dt className="font-semibold text-[#141923]">Penalaran Kritis</dt>
              <dd className="col-span-2 text-[#525C6C]">
                Paragraf naratif kohesif berbasis Klaim–Bukti–Penalaran, bebas pembuka
                klise AI dan kata sifat hiperbolis.
              </dd>
            </div>
            <div className="py-3 grid grid-cols-3 gap-4">
              <dt className="font-semibold text-[#141923]">Anti-Halusinasi</dt>
              <dd className="col-span-2 text-[#525C6C]">
                Tidak pernah mengarang nama penulis, halaman, DOI, atau judul BMP UT.
                Klaim tanpa sumber diberi penanda eksplisit.
              </dd>
            </div>
            <div className="py-3 grid grid-cols-3 gap-4">
              <dt className="font-semibold text-[#141923]">Ekspor Siap Kirim</dt>
              <dd className="col-span-2 text-[#525C6C]">
                Unduh langsung ke Microsoft Word (.docx) kertas A4, Times New Roman
                12pt, spasi 1,5, dan hanging indent Daftar Pustaka 1,27 cm.
              </dd>
            </div>
          </dl>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onLoadSample}
              className="px-4 py-2 rounded-md bg-[#183B7A] hover:bg-[#122E61] text-white text-sm font-medium whitespace-nowrap transition-colors"
            >
              Muat Contoh Tugas MK UT
            </button>
            <button
              type="button"
              onClick={onOpenReferenceSearch}
              className="px-4 py-2 rounded-md border border-[#CFD6E2] bg-white hover:bg-[#F7F9FC] text-[#141923] text-sm font-medium whitespace-nowrap transition-colors"
            >
              Cari Jurnal SINTA / BMP
            </button>
          </div>
        </div>
      </section>
    );
  }

  const docHeading =
    form.docType === "karil"
      ? "KARYA ILMIAH"
      : form.docType === "tuton"
        ? "TUGAS TUTORIAL"
        : "MAKALAH";

  const showCover = view === "all" || view === "cover";
  const showBody = view === "all" || view === "body";
  const showRefs = view === "all" || view === "refs";

  const tocEntries = [
    { label: "HALAMAN JUDUL", page: "i", major: true },
    ...(form.includePreface && paper.preface.length > 0
      ? [{ label: "KATA PENGANTAR", page: "ii", major: true }]
      : []),
    {
      label: "DAFTAR ISI",
      page: form.includePreface && paper.preface.length > 0 ? "iii" : "ii",
      major: true,
    },
    { label: "BAB I PENDAHULUAN", page: "1", major: true },
    { label: "1.1 Latar Belakang", page: "1", major: false },
    { label: "1.2 Rumusan Masalah", page: "2", major: false },
    { label: "1.3 Tujuan Penulisan", page: "2", major: false },
    { label: "BAB II PEMBAHASAN", page: "3", major: true },
    ...paper.discussionSections.map((sec, idx) => ({
      label: sec.heading,
      page: String(3 + idx),
      major: false,
    })),
    {
      label: "BAB III PENUTUP",
      page: String(3 + paper.discussionSections.length),
      major: true,
    },
    {
      label: "3.1 Kesimpulan",
      page: String(3 + paper.discussionSections.length),
      major: false,
    },
    {
      label: "3.2 Saran",
      page: String(3 + paper.discussionSections.length),
      major: false,
    },
    {
      label: "DAFTAR PUSTAKA",
      page: String(4 + paper.discussionSections.length),
      major: true,
    },
  ];

  return (
    <section className="flex-1 min-w-0 bg-[#F4F6F9] lg:h-[calc(100vh-4rem)] flex flex-col">
      {/* Workspace Document Toolbar */}
      <div className="no-print bg-white border-b border-[#E1E5EC] px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Tampilan halaman"
          className="inline-flex items-center gap-0.5 p-0.5 bg-[#F2F4F8] rounded-md"
        >
          {(
            [
              { id: "all", label: "Semua" },
              { id: "cover", label: "Cover" },
              { id: "body", label: "Isi" },
              { id: "refs", label: "Pustaka" },
            ] as Array<{ id: PreviewView; label: string }>
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={view === item.id}
              onClick={() => setView(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                view === item.id
                  ? "bg-white text-[#183B7A] shadow-xs"
                  : "text-[#525C6C] hover:text-[#141923]"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          <button
            type="button"
            onClick={() => setEditMode((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border whitespace-nowrap transition-colors ${
              editMode
                ? "border-[#183B7A] bg-[#EEF2F9] text-[#183B7A]"
                : "border-[#DCE2EC] bg-white text-[#141923] hover:bg-[#F7F9FC]"
            }`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>{editMode ? "Selesai Sunting" : "Sunting Langsung"}</span>
          </button>
          <button
            type="button"
            onClick={handleCopyText}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#DCE2EC] bg-white text-[#141923] hover:bg-[#F7F9FC] whitespace-nowrap transition-colors"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#14532D]" />
                <span>Tersalin</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Salin</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#DCE2EC] bg-white text-[#141923] hover:bg-[#F7F9FC] whitespace-nowrap transition-colors"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>Cetak / PDF</span>
          </button>
          <button
            type="button"
            onClick={onExportDocx}
            disabled={isExporting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#183B7A] hover:bg-[#122E61] text-white whitespace-nowrap transition-colors"
          >
            {isExporting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Download className="w-3.5 h-3.5" />
            )}
            <span>.docx</span>
          </button>
        </div>
      </div>

      {/* Zero-pill quiet metadata & live audit strip */}
      {audit && (
        <div className="no-print bg-[#FAFBFD] border-b border-[#E6EAF0] px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-[#525C6C]">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span className="font-mono tabular-nums text-[#141923]">
              {audit.wordCount.toLocaleString("id-ID")} kata
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {paper.references.length} pustaka
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={
                audit.clicheCount === 0
                  ? "text-[#14532D] font-medium"
                  : "text-[#8E2A2A] font-medium"
              }
            >
              {audit.clicheCount} klise AI
            </span>
            <span aria-hidden="true">·</span>
            <span
              className={
                audit.placeholderCount === 0
                  ? "text-[#525C6C]"
                  : "text-[#7D540B] font-medium"
              }
            >
              {audit.placeholderCount} sumber perlu dilengkapi
            </span>
            {audit.apaIssueCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#8E2A2A] font-medium">
                  {audit.apaIssueCount} catatan APA 7
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={onOpenAudit}
            className="text-[#183B7A] font-medium hover:underline whitespace-nowrap shrink-0"
          >
            Buka Audit Lengkap
          </button>
        </div>
      )}

      {/* Feedback messages for section revision */}
      {(reviseMessage || reviseError) && (
        <div
          className={`no-print px-4 sm:px-6 py-2 text-xs border-b ${
            reviseError
              ? "bg-[#FDF2F2] text-[#8E2A2A] border-[#F2CACA]"
              : "bg-[#F1F5FC] text-[#183B7A] border-[#D4E0F4]"
          }`}
        >
          {reviseError || reviseMessage}
        </div>
      )}

      {/* A4 Manuscript Canvas */}
      <div className="print-only-root flex-1 overflow-y-auto rail-scroll px-3 sm:px-6 lg:px-10 py-6 sm:py-8 space-y-6">
        {/* Editor notes from AI (non-printable) */}
        {paper.editorNotes && paper.editorNotes.length > 0 && (
          <div className="no-print max-w-[794px] mx-auto bg-white border border-[#E1E5EC] rounded-md px-5 py-4">
            <p className="text-xs font-semibold text-[#141923] mb-2">
              Catatan Verifikasi Sebelum Pengumpulan
            </p>
            <ul className="space-y-1 text-xs text-[#525C6C] list-disc pl-4 leading-relaxed">
              {paper.editorNotes.map((note, idx) => (
                <li key={idx}>{note}</li>
              ))}
            </ul>
          </div>
        )}

        {/* PAGE 1: COVER UT */}
        {showCover && (
          <article className="a4-sheet max-w-[794px] mx-auto bg-white border border-[#DCE2EC] shadow-xs px-10 sm:px-[2.7cm] py-14 sm:py-[2.5cm] min-h-[1040px] flex flex-col justify-between font-manuscript text-black text-center">
            <div className="space-y-4">
              <p className="text-[14pt] font-bold tracking-wide">{docHeading}</p>
              {editMode ? (
                <textarea
                  value={paper.title}
                  onChange={(e) => onUpdatePaper({ ...paper, title: e.target.value })}
                  rows={3}
                  className="w-full text-center text-[14pt] font-bold uppercase leading-snug border border-[#183B7A]/40 rounded p-2 font-manuscript"
                />
              ) : (
                <h1 className="text-[14pt] font-bold uppercase leading-[1.45] max-w-[540px] mx-auto">
                  {paper.title}
                </h1>
              )}
              {(form.courseCode || form.courseName) && (
                <p className="text-[12pt] pt-2">
                  Mata Kuliah: {form.courseCode ? `${form.courseCode} – ` : ""}
                  {form.courseName}
                </p>
              )}
              {form.tutorName.trim() && (
                <p className="text-[12pt]">Tutor Pengampu: {form.tutorName}</p>
              )}
            </div>

            {/* Logo slot */}
            <div className="my-10 flex items-center justify-center">
              {form.coverLogoDataUrl ? (
                <img
                  src={form.coverLogoDataUrl}
                  alt="Logo Universitas"
                  className="w-40 h-40 object-contain"
                />
              ) : (
                <div className="w-36 h-36 rounded-full border border-[#183B7A]/25 flex flex-col items-center justify-center text-[#183B7A] px-3">
                  <span className="font-display text-2xl font-semibold tracking-tight">
                    UT
                  </span>
                  <span className="font-sans text-[10px] text-[#525C6C] mt-1 leading-tight">
                    Unggah logo resmi di panel kiri bila diperlukan
                  </span>
                </div>
              )}
            </div>

            <div className="space-y-12">
              <div className="text-[12pt] leading-relaxed">
                <p>Disusun oleh:</p>
                <p className="font-bold mt-2">
                  {form.studentName.trim() || "[Nama Lengkap Mahasiswa]"}
                </p>
                <p>NIM: {form.studentNim.trim() || "[Nomor Induk Mahasiswa]"}</p>
              </div>

              <div className="text-[12pt] font-bold uppercase leading-[1.5]">
                <p>Program Studi {form.studyProgram}</p>
                <p>{form.faculty}</p>
                <p>Universitas Terbuka</p>
                <p>UT {form.upbjjCity.trim() || "Daerah"}</p>
                <p>{form.year}</p>
              </div>
            </div>
          </article>
        )}

        {/* ABSTRACT (Karil only) */}
        {showBody && form.docType === "karil" && paper.abstract.trim() && (
          <article className="a4-sheet max-w-[794px] mx-auto bg-white border border-[#DCE2EC] shadow-xs px-10 sm:px-[2.7cm] py-14 sm:py-[2.4cm] font-manuscript text-black">
            <h2 className="text-[13pt] font-bold text-center uppercase mb-6">
              Abstrak
            </h2>
            {editMode ? (
              <textarea
                value={paper.abstract}
                onChange={(e) => onUpdatePaper({ ...paper, abstract: e.target.value })}
                rows={7}
                className="w-full text-[12pt] leading-[1.5] text-justify border border-[#183B7A]/40 rounded p-2 font-manuscript"
              />
            ) : (
              <p className="text-[12pt] leading-[1.5] text-justify">
                <RichText text={paper.abstract} />
              </p>
            )}
            {paper.keywords.length > 0 && (
              <p className="text-[12pt] mt-4 italic">
                <strong className="not-italic">Kata kunci:</strong>{" "}
                {paper.keywords.join("; ")}
              </p>
            )}
          </article>
        )}

        {/* KATA PENGANTAR & DAFTAR ISI */}
        {showBody && form.includePreface && paper.preface.length > 0 && (
          <article className="a4-sheet max-w-[794px] mx-auto bg-white border border-[#DCE2EC] shadow-xs px-10 sm:px-[2.7cm] py-14 sm:py-[2.4cm] font-manuscript text-black">
            <h2 className="text-[13pt] font-bold text-center uppercase mb-6">
              Kata Pengantar
            </h2>
            <div className="space-y-4 text-[12pt] leading-[1.55] text-justify">
              {paper.preface.map((para, idx) =>
                editMode ? (
                  <textarea
                    key={idx}
                    value={para}
                    rows={4}
                    onChange={(e) => {
                      const next = [...paper.preface];
                      next[idx] = e.target.value;
                      onUpdatePaper({ ...paper, preface: next });
                    }}
                    className="w-full border border-[#183B7A]/40 rounded p-2 font-manuscript text-[12pt] leading-[1.5]"
                  />
                ) : (
                  <p key={idx} className="ut-paragraph-indent">
                    <RichText text={para} />
                  </p>
                )
              )}
            </div>
            <div className="mt-10 text-right text-[12pt] leading-[1.6]">
              <p>
                {form.upbjjCity.trim() || "Kota"}, {form.year}
              </p>
              <p className="mt-12">{form.studentName.trim() || "Penulis"}</p>
            </div>
          </article>
        )}

        {showBody && form.includeToc && (
          <article className="a4-sheet max-w-[794px] mx-auto bg-white border border-[#DCE2EC] shadow-xs px-10 sm:px-[2.7cm] py-14 sm:py-[2.4cm] font-manuscript text-black">
            <h2 className="text-[13pt] font-bold text-center uppercase mb-6">
              Daftar Isi
            </h2>
            <div className="space-y-2 text-[12pt] leading-[1.55]">
              {tocEntries.map((item, idx) => (
                <div
                  key={idx}
                  className={`flex items-baseline gap-2 ${
                    item.major ? "font-bold mt-2" : "pl-6"
                  }`}
                >
                  <span className="shrink-0">{item.label}</span>
                  <span className="flex-1 border-b border-dotted border-black/35 mb-1" />
                  <span className="shrink-0 font-mono text-[10.5pt] tabular-nums">
                    {item.page}
                  </span>
                </div>
              ))}
            </div>
            <p className="no-print text-[10pt] italic text-[#525C6C] font-sans mt-8">
              Nomor halaman di atas bersifat estimasi dan akan menyesuaikan tata letak
              otomatis ketika dibuka di Microsoft Word.
            </p>
          </article>
        )}

        {/* BAB I, II, III */}
        {showBody && (
          <article className="a4-sheet max-w-[794px] mx-auto bg-white border border-[#DCE2EC] shadow-xs px-10 sm:px-[2.7cm] py-14 sm:py-[2.5cm] font-manuscript text-black space-y-10">
            {/* BAB I */}
            <section>
              <div className="text-center font-bold text-[13pt] uppercase leading-[1.4] mb-6">
                <p>BAB I</p>
                <p>PENDAHULUAN</p>
              </div>

              <div className="flex items-center justify-between mb-3">
                <h3 className="text-[12pt] font-bold">1.1 Latar Belakang</h3>
                <button
                  type="button"
                  disabled={revisingSectionKey === "bg"}
                  onClick={() =>
                    handleReviseSection(
                      "bg",
                      "1.1 Latar Belakang",
                      paper.introduction.background,
                      (updated) =>
                        onUpdatePaper({
                          ...paper,
                          introduction: { ...paper.introduction, background: updated },
                        })
                    )
                  }
                  className="no-print inline-flex items-center gap-1 text-[11px] font-sans font-medium text-[#183B7A] hover:underline disabled:opacity-50"
                >
                  {revisingSectionKey === "bg" ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <RefreshCw className="w-3 h-3" />
                  )}
                  <span>Pertajam</span>
                </button>
              </div>

              <div className="space-y-3 text-[12pt] leading-[1.55] text-justify">
                {paper.introduction.background.map((para, idx) =>
                  editMode ? (
                    <textarea
                      key={idx}
                      value={para}
                      rows={5}
                      onChange={(e) => {
                        const next = [...paper.introduction.background];
                        next[idx] = e.target.value;
                        onUpdatePaper({
                          ...paper,
                          introduction: { ...paper.introduction, background: next },
                        });
                      }}
                      className="w-full border border-[#183B7A]/40 rounded p-2 font-manuscript text-[12pt] leading-[1.5]"
                    />
                  ) : (
                    <p key={idx} className="ut-paragraph-indent">
                      <RichText text={para} />
                    </p>
                  )
                )}
              </div>

              <h3 className="text-[12pt] font-bold mt-6 mb-2.5">
                1.2 Rumusan Masalah
              </h3>
              <ol className="list-decimal pl-6 space-y-1.5 text-[12pt] leading-[1.55] text-justify">
                {paper.introduction.problemFormulation.map((item, idx) => (
                  <li key={idx}>
                    {editMode ? (
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => {
                          const next = [...paper.introduction.problemFormulation];
                          next[idx] = e.target.value;
                          onUpdatePaper({
                            ...paper,
                            introduction: {
                              ...paper.introduction,
                              problemFormulation: next,
                            },
                          });
                        }}
                        className="w-full border border-[#183B7A]/40 rounded px-2 py-1 font-manuscript text-[12pt]"
                      />
                    ) : (
                      <RichText text={item} />
                    )}
                  </li>
                ))}
              </ol>

              <h3 className="text-[12pt] font-bold mt-6 mb-2.5">
                1.3 Tujuan Penulisan
              </h3>
              <ol className="list-decimal pl-6 space-y-1.5 text-[12pt] leading-[1.55] text-justify">
                {paper.introduction.objectives.map((item, idx) => (
                  <li key={idx}>
                    {editMode ? (
                      <input
                        type="text"
                        value={item}
                        onChange={(e) => {
                          const next = [...paper.introduction.objectives];
                          next[idx] = e.target.value;
                          onUpdatePaper({
                            ...paper,
                            introduction: { ...paper.introduction, objectives: next },
                          });
                        }}
                        className="w-full border border-[#183B7A]/40 rounded px-2 py-1 font-manuscript text-[12pt]"
                      />
                    ) : (
                      <RichText text={item} />
                    )}
                  </li>
                ))}
              </ol>
            </section>

            {/* BAB II */}
            <section className="pt-6 border-t border-black/10 print:border-t-0 print:break-before-page">
              <div className="text-center font-bold text-[13pt] uppercase leading-[1.4] mb-6">
                <p>BAB II</p>
                <p>PEMBAHASAN</p>
              </div>

              <div className="space-y-7">
                {paper.discussionSections.map((sec, sIdx) => {
                  const key = `disc-${sIdx}`;
                  return (
                    <div key={key}>
                      <div className="flex items-start justify-between gap-3 mb-3">
                        {editMode ? (
                          <input
                            type="text"
                            value={sec.heading}
                            onChange={(e) => {
                              const next = [...paper.discussionSections];
                              next[sIdx] = { ...sec, heading: e.target.value };
                              onUpdatePaper({ ...paper, discussionSections: next });
                            }}
                            className="w-full text-[12pt] font-bold border border-[#183B7A]/40 rounded px-2 py-1 font-manuscript"
                          />
                        ) : (
                          <h3 className="text-[12pt] font-bold">{sec.heading}</h3>
                        )}
                        <button
                          type="button"
                          disabled={revisingSectionKey === key}
                          onClick={() =>
                            handleReviseSection(
                              key,
                              sec.heading,
                              sec.paragraphs,
                              (updated) => {
                                const next = [...paper.discussionSections];
                                next[sIdx] = { ...sec, paragraphs: updated };
                                onUpdatePaper({ ...paper, discussionSections: next });
                              }
                            )
                          }
                          className="no-print inline-flex items-center gap-1 text-[11px] font-sans font-medium text-[#183B7A] hover:underline shrink-0 disabled:opacity-50"
                        >
                          {revisingSectionKey === key ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <RefreshCw className="w-3 h-3" />
                          )}
                          <span>Pertajam</span>
                        </button>
                      </div>

                      <div className="space-y-3 text-[12pt] leading-[1.55] text-justify">
                        {sec.paragraphs.map((para, pIdx) =>
                          editMode ? (
                            <textarea
                              key={pIdx}
                              value={para}
                              rows={5}
                              onChange={(e) => {
                                const next = [...paper.discussionSections];
                                const nextParas = [...sec.paragraphs];
                                nextParas[pIdx] = e.target.value;
                                next[sIdx] = { ...sec, paragraphs: nextParas };
                                onUpdatePaper({ ...paper, discussionSections: next });
                              }}
                              className="w-full border border-[#183B7A]/40 rounded p-2 font-manuscript text-[12pt] leading-[1.5]"
                            />
                          ) : (
                            <p key={pIdx} className="ut-paragraph-indent">
                              <RichText text={para} />
                            </p>
                          )
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* BAB III */}
            <section className="pt-6 border-t border-black/10 print:border-t-0 print:break-before-page">
              <div className="text-center font-bold text-[13pt] uppercase leading-[1.4] mb-6">
                <p>BAB III</p>
                <p>PENUTUP</p>
              </div>

              <h3 className="text-[12pt] font-bold mb-3">3.1 Kesimpulan</h3>
              <div className="space-y-3 text-[12pt] leading-[1.55] text-justify">
                {paper.conclusion.summary.map((para, idx) =>
                  editMode ? (
                    <textarea
                      key={idx}
                      value={para}
                      rows={4}
                      onChange={(e) => {
                        const next = [...paper.conclusion.summary];
                        next[idx] = e.target.value;
                        onUpdatePaper({
                          ...paper,
                          conclusion: { ...paper.conclusion, summary: next },
                        });
                      }}
                      className="w-full border border-[#183B7A]/40 rounded p-2 font-manuscript text-[12pt] leading-[1.5]"
                    />
                  ) : (
                    <p key={idx} className="ut-paragraph-indent">
                      <RichText text={para} />
                    </p>
                  )
                )}
              </div>

              <h3 className="text-[12pt] font-bold mt-6 mb-2.5">3.2 Saran</h3>
              <ol className="list-decimal pl-6 space-y-2 text-[12pt] leading-[1.55] text-justify">
                {paper.conclusion.recommendations.map((rec, idx) => (
                  <li key={idx}>
                    {editMode ? (
                      <textarea
                        value={rec}
                        rows={2}
                        onChange={(e) => {
                          const next = [...paper.conclusion.recommendations];
                          next[idx] = e.target.value;
                          onUpdatePaper({
                            ...paper,
                            conclusion: { ...paper.conclusion, recommendations: next },
                          });
                        }}
                        className="w-full border border-[#183B7A]/40 rounded p-1.5 font-manuscript text-[12pt]"
                      />
                    ) : (
                      <RichText text={rec} />
                    )}
                  </li>
                ))}
              </ol>
            </section>
          </article>
        )}

        {/* DAFTAR PUSTAKA */}
        {showRefs && (
          <article className="a4-sheet max-w-[794px] mx-auto bg-white border border-[#DCE2EC] shadow-xs px-10 sm:px-[2.7cm] py-14 sm:py-[2.5cm] font-manuscript text-black">
            <h2 className="text-[13pt] font-bold text-center uppercase mb-6">
              Daftar Pustaka
            </h2>
            {paper.references.length === 0 ? (
              <p className="text-[12pt] text-[#525C6C] font-sans italic text-center">
                Belum ada referensi terverifikasi yang dicantumkan. Tambahkan BMP UT
                atau jurnal SINTA dari tab Referensi.
              </p>
            ) : (
              <div className="space-y-3 text-[12pt] leading-[1.55] text-left">
                {paper.references.map((refLine, idx) =>
                  editMode ? (
                    <textarea
                      key={idx}
                      value={refLine}
                      rows={2}
                      onChange={(e) => {
                        const next = [...paper.references];
                        next[idx] = e.target.value;
                        onUpdatePaper({ ...paper, references: next });
                      }}
                      className="w-full border border-[#183B7A]/40 rounded p-2 font-manuscript text-[12pt]"
                    />
                  ) : (
                    <p key={idx} className="apa-hanging break-words">
                      <RichText text={refLine} />
                    </p>
                  )
                )}
              </div>
            )}
          </article>
        )}
      </div>
    </section>
  );
};
