import React, { useRef, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  ImagePlus,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import {
  CitationStyle,
  DocumentType,
  PaperDepth,
  PaperFormState,
} from "../types";
import { CoursePreset, UT_COURSE_PRESETS, UT_FACULTIES } from "../utils/utPresets";
import { formatInTextCitation } from "../utils/apaFormatter";

interface GeneratorFormProps {
  form: PaperFormState;
  onChange: <K extends keyof PaperFormState>(key: K, value: PaperFormState[K]) => void;
  onApplyPreset: (preset: CoursePreset) => void;
  onRemoveReference: (id: string) => void;
  onOpenReferenceSearch: () => void;
  onGenerate: () => void;
  isGenerating: boolean;
  error: string | null;
}

export const GeneratorForm: React.FC<GeneratorFormProps> = ({
  form,
  onChange,
  onApplyPreset,
  onRemoveReference,
  onOpenReferenceSearch,
  onGenerate,
  isGenerating,
  error,
}) => {
  const [sectionOpen, setSectionOpen] = useState({
    identity: true,
    structure: false,
    sources: true,
  });
  const logoInputRef = useRef<HTMLInputElement>(null);

  const toggleSection = (key: keyof typeof sectionOpen) => {
    setSectionOpen((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1.5 * 1024 * 1024) {
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onChange("coverLogoDataUrl", reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const docTypes: Array<{ id: DocumentType; label: string }> = [
    { id: "makalah", label: "Makalah UT" },
    { id: "tuton", label: "Tugas Tutorial" },
    { id: "karil", label: "Karil" },
  ];

  const depthOptions: Array<{ id: PaperDepth; label: string; desc: string }> = [
    { id: "ringkas", label: "Ringkas", desc: "~1.200 kata" },
    { id: "standar", label: "Standar", desc: "~2.000 kata" },
    { id: "mendalam", label: "Mendalam", desc: "~3.000 kata" },
  ];

  const currentYear = new Date().getFullYear();

  return (
    <aside className="no-print w-full lg:w-[430px] xl:w-[450px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-[#E1E5EC] flex flex-col lg:h-[calc(100vh-4rem)]">
      <div className="flex-1 overflow-y-auto rail-scroll px-5 sm:px-6 py-5 space-y-6">
        {/* Heading + quick preset selector */}
        <div>
          <p className="text-xs font-medium text-[#525C6C] mb-2">
            Standar Peraturan Rektor UT No. 202 Tahun 2022 · APA Edisi ke-7
          </p>
          <div className="flex items-center justify-between gap-2 mb-3">
            <h1 className="font-display text-lg font-semibold text-[#141923]">
              Susun Naskah Baru
            </h1>
            <select
              aria-label="Muat contoh mata kuliah UT"
              defaultValue=""
              onChange={(e) => {
                const preset = UT_COURSE_PRESETS.find((p) => p.code === e.target.value);
                if (preset) onApplyPreset(preset);
                e.target.value = "";
              }}
              className="text-xs text-[#183B7A] bg-[#F4F6F9] hover:bg-[#EAEFF7] border border-[#DCE2EC] rounded px-2.5 py-1.5 font-medium max-w-[165px] truncate transition-colors"
            >
              <option value="" disabled>
                Contoh MK UT...
              </option>
              {UT_COURSE_PRESETS.map((preset) => (
                <option key={preset.code} value={preset.code}>
                  {preset.code} — {preset.name}
                </option>
              ))}
            </select>
          </div>

          {/* Document type segmented control */}
          <div
            role="radiogroup"
            aria-label="Jenis dokumen akademik"
            className="grid grid-cols-3 gap-1 p-1 bg-[#F2F4F8] rounded-md"
          >
            {docTypes.map((dt) => {
              const active = form.docType === dt.id;
              return (
                <button
                  key={dt.id}
                  type="button"
                  onClick={() => onChange("docType", dt.id)}
                  className={`py-2 px-2 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                    active
                      ? "bg-white text-[#183B7A] shadow-xs"
                      : "text-[#525C6C] hover:text-[#141923]"
                  }`}
                >
                  {dt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Core Task Inputs */}
        <div className="space-y-4">
          <div>
            <label
              htmlFor="paper-title"
              className="block text-xs font-semibold text-[#141923] mb-1.5"
            >
              Judul Makalah / Fokus Kajian
            </label>
            <input
              id="paper-title"
              type="text"
              value={form.title}
              onChange={(e) => onChange("title", e.target.value)}
              placeholder="Contoh: Hambatan Layanan Publik Digital di Wilayah Kepulauan"
              className="w-full px-3 py-2 text-sm text-[#141923] bg-white border border-[#D4DAE4] rounded-md placeholder:text-[#8892A2] focus:border-[#183B7A]"
            />
          </div>

          <div>
            <label
              htmlFor="topic-prompt"
              className="block text-xs font-semibold text-[#141923] mb-1.5"
            >
              Instruksi Soal Tuton / Pokok Bahasan
            </label>
            <textarea
              id="topic-prompt"
              rows={4}
              value={form.topicPrompt}
              onChange={(e) => onChange("topicPrompt", e.target.value)}
              placeholder="Tempel soal Tugas Tutorial atau jelaskan pertanyaan analisis yang wajib dijawab dalam makalah..."
              className="w-full px-3 py-2 text-sm leading-relaxed text-[#141923] bg-white border border-[#D4DAE4] rounded-md placeholder:text-[#8892A2] focus:border-[#183B7A] resize-y"
            />
          </div>

          <div>
            <label
              htmlFor="case-context"
              className="block text-xs font-semibold text-[#141923] mb-1.5"
            >
              Konteks Lapangan Indonesia{" "}
              <span className="font-normal text-[#737E90]">(opsional)</span>
            </label>
            <input
              id="case-context"
              type="text"
              value={form.caseContext}
              onChange={(e) => onChange("caseContext", e.target.value)}
              placeholder="Misal: Layanan Dukcapil daerah perbatasan / UMKM mikro"
              className="w-full px-3 py-2 text-sm text-[#141923] bg-white border border-[#D4DAE4] rounded-md placeholder:text-[#8892A2] focus:border-[#183B7A]"
            />
          </div>
        </div>

        {/* Hairline Section: Identitas Cover */}
        <div className="border-t border-[#E6EAF0] pt-4">
          <button
            type="button"
            onClick={() => toggleSection("identity")}
            className="w-full flex items-center justify-between text-left py-1"
          >
            <span className="text-xs font-semibold text-[#141923]">
              Identitas Halaman Judul &amp; Mata Kuliah
            </span>
            {sectionOpen.identity ? (
              <ChevronUp className="w-4 h-4 text-[#737E90]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#737E90]" />
            )}
          </button>

          {sectionOpen.identity && (
            <div className="mt-3 space-y-3">
              <div className="grid grid-cols-5 gap-2.5">
                <div className="col-span-2">
                  <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                    Kode MK
                  </label>
                  <input
                    type="text"
                    value={form.courseCode}
                    onChange={(e) => onChange("courseCode", e.target.value.toUpperCase())}
                    placeholder="ADPU4130"
                    className="w-full px-2.5 py-1.5 text-sm font-mono text-[#141923] border border-[#D4DAE4] rounded-md"
                  />
                </div>
                <div className="col-span-3">
                  <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                    Nama Mata Kuliah
                  </label>
                  <input
                    type="text"
                    value={form.courseName}
                    onChange={(e) => onChange("courseName", e.target.value)}
                    placeholder="Pengantar Ilmu Adm. Negara"
                    className="w-full px-2.5 py-1.5 text-sm text-[#141923] border border-[#D4DAE4] rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-5 gap-2.5">
                <div className="col-span-3">
                  <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                    Nama Mahasiswa
                  </label>
                  <input
                    type="text"
                    value={form.studentName}
                    onChange={(e) => onChange("studentName", e.target.value)}
                    placeholder="Nama lengkap"
                    className="w-full px-2.5 py-1.5 text-sm text-[#141923] border border-[#D4DAE4] rounded-md"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                    NIM
                  </label>
                  <input
                    type="text"
                    value={form.studentNim}
                    onChange={(e) => onChange("studentNim", e.target.value)}
                    placeholder="045123456"
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums text-[#141923] border border-[#D4DAE4] rounded-md"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                  Fakultas
                </label>
                <select
                  value={form.faculty}
                  onChange={(e) => onChange("faculty", e.target.value)}
                  className="w-full px-2.5 py-1.5 text-sm text-[#141923] bg-white border border-[#D4DAE4] rounded-md"
                >
                  {UT_FACULTIES.map((fac) => (
                    <option key={fac} value={fac}>
                      {fac}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                    Program Studi
                  </label>
                  <input
                    type="text"
                    value={form.studyProgram}
                    onChange={(e) => onChange("studyProgram", e.target.value)}
                    placeholder="S1 Manajemen"
                    className="w-full px-2.5 py-1.5 text-sm text-[#141923] border border-[#D4DAE4] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                    Nama Tutor{" "}
                    <span className="text-[#8892A2] font-normal">(opsional)</span>
                  </label>
                  <input
                    type="text"
                    value={form.tutorName}
                    onChange={(e) => onChange("tutorName", e.target.value)}
                    placeholder="Dr. Nama Tutor, M.Si."
                    className="w-full px-2.5 py-1.5 text-sm text-[#141923] border border-[#D4DAE4] rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="col-span-2">
                  <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                    Kota / UT Daerah (UPBJJ)
                  </label>
                  <input
                    type="text"
                    value={form.upbjjCity}
                    onChange={(e) => onChange("upbjjCity", e.target.value)}
                    placeholder="Tarakan"
                    className="w-full px-2.5 py-1.5 text-sm text-[#141923] border border-[#D4DAE4] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                    Tahun
                  </label>
                  <input
                    type="text"
                    value={form.year}
                    onChange={(e) => onChange("year", e.target.value)}
                    placeholder={String(currentYear)}
                    className="w-full px-2.5 py-1.5 text-sm font-mono tabular-nums text-[#141923] border border-[#D4DAE4] rounded-md"
                  />
                </div>
              </div>

              {/* Optional Cover Logo Upload */}
              <div className="pt-1 flex items-center justify-between gap-3">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                {form.coverLogoDataUrl ? (
                  <div className="flex items-center gap-2.5 text-xs text-[#525C6C]">
                    <img
                      src={form.coverLogoDataUrl}
                      alt="Logo halaman judul"
                      className="w-8 h-8 object-contain border border-[#E1E5EC] rounded bg-white p-0.5"
                    />
                    <span>Logo terpasang di cover</span>
                    <button
                      type="button"
                      onClick={() => onChange("coverLogoDataUrl", "")}
                      className="text-[#8E2A2A] hover:underline inline-flex items-center gap-0.5"
                    >
                      <X className="w-3.5 h-3.5" />
                      Hapus
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => logoInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#183B7A] hover:underline"
                  >
                    <ImagePlus className="w-3.5 h-3.5" />
                    Unggah Logo UT untuk Cover &amp; .docx (opsional)
                  </button>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Hairline Section: Struktur & Gaya */}
        <div className="border-t border-[#E6EAF0] pt-4">
          <button
            type="button"
            onClick={() => toggleSection("structure")}
            className="w-full flex items-center justify-between text-left py-1"
          >
            <span className="text-xs font-semibold text-[#141923]">
              Struktur &amp; Kedalaman Analisis
            </span>
            {sectionOpen.structure ? (
              <ChevronUp className="w-4 h-4 text-[#737E90]" />
            ) : (
              <ChevronDown className="w-4 h-4 text-[#737E90]" />
            )}
          </button>

          {sectionOpen.structure && (
            <div className="mt-3 space-y-4">
              <div>
                <p className="text-[11px] font-medium text-[#525C6C] mb-1.5">
                  Target Panjang Naskah
                </p>
                <div className="grid grid-cols-3 gap-1.5">
                  {depthOptions.map((opt) => {
                    const active = form.depth === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onChange("depth", opt.id)}
                        className={`px-2 py-2 rounded-md border text-center transition-colors ${
                          active
                            ? "border-[#183B7A] bg-[#F1F5FC] text-[#183B7A]"
                            : "border-[#DCE2EC] bg-white text-[#525C6C] hover:border-[#B6C0D0]"
                        }`}
                      >
                        <div className="text-xs font-semibold">{opt.label}</div>
                        <div className="text-[10px] font-mono tabular-nums opacity-80">
                          {opt.desc}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-[11px] font-medium text-[#525C6C] mb-1.5">
                  Sitasi 3 Penulis atau Lebih
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {(["dkk", "et al"] as CitationStyle[]).map((style) => {
                    const active = form.citationStyle === style;
                    return (
                      <button
                        key={style}
                        type="button"
                        onClick={() => onChange("citationStyle", style)}
                        className={`py-1.5 px-3 text-xs font-medium rounded-md border transition-colors ${
                          active
                            ? "border-[#183B7A] bg-[#F1F5FC] text-[#183B7A]"
                            : "border-[#DCE2EC] bg-white text-[#525C6C] hover:border-[#B6C0D0]"
                        }`}
                      >
                        {style === "dkk" ? "dkk. (Indonesia)" : "et al. (APA Umum)"}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <label className="flex items-center gap-2.5 text-xs text-[#141923] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.includePreface}
                    onChange={(e) => onChange("includePreface", e.target.checked)}
                    className="rounded border-[#C6CDD9] text-[#183B7A] focus:ring-[#183B7A]"
                  />
                  <span>Sertakan Kata Pengantar</span>
                </label>
                <label className="flex items-center gap-2.5 text-xs text-[#141923] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.includeToc}
                    onChange={(e) => onChange("includeToc", e.target.checked)}
                    className="rounded border-[#C6CDD9] text-[#183B7A] focus:ring-[#183B7A]"
                  />
                  <span>Sertakan Daftar Isi</span>
                </label>
                <label className="flex items-center gap-2.5 text-xs text-[#141923] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.separateLitReview}
                    onChange={(e) => onChange("separateLitReview", e.target.checked)}
                    className="rounded border-[#C6CDD9] text-[#183B7A] focus:ring-[#183B7A]"
                  />
                  <span>Pisahkan subbab Tinjauan Pustaka (2.1) di BAB II</span>
                </label>
              </div>
            </div>
          )}
        </div>

        {/* Hairline Section: Sumber Resmi (Anti-Halusinasi) */}
        <div className="border-t border-[#E6EAF0] pt-4">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => toggleSection("sources")}
              className="flex items-center gap-1.5 text-left py-1"
            >
              <span className="text-xs font-semibold text-[#141923]">
                Referensi Terverifikasi ({form.references.length})
              </span>
              {sectionOpen.sources ? (
                <ChevronUp className="w-4 h-4 text-[#737E90]" />
              ) : (
                <ChevronDown className="w-4 h-4 text-[#737E90]" />
              )}
            </button>
            <button
              type="button"
              onClick={onOpenReferenceSearch}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#183B7A] hover:underline whitespace-nowrap shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Cari / Tambah</span>
            </button>
          </div>

          {sectionOpen.sources && (
            <div className="mt-3 space-y-2">
              {form.references.length === 0 ? (
                <div className="p-3.5 bg-[#FAFBFD] border border-dashed border-[#CFD6E2] rounded-md text-xs leading-relaxed text-[#525C6C]">
                  Belum ada BMP UT atau jurnal yang ditambahkan. Naskah tetap dapat dibuat
                  tanpa mengarang sitasi — klaim yang memerlukan bukti akan ditandai{" "}
                  <span className="text-[#7D540B] font-medium">
                    [Lengkapi Sumber Asli: ...]
                  </span>
                  .
                  <button
                    type="button"
                    onClick={onOpenReferenceSearch}
                    className="mt-2.5 flex items-center gap-1.5 text-[#183B7A] font-medium hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Cari jurnal SINTA atau tambah BMP UT
                  </button>
                </div>
              ) : (
                <ul className="divide-y divide-[#ECEFF4] border border-[#E1E5EC] rounded-md">
                  {form.references.map((ref) => (
                    <li
                      key={ref.id}
                      className="px-3 py-2.5 flex items-start justify-between gap-2 bg-white hover:bg-[#FAFBFD]"
                    >
                      <div className="min-w-0">
                        <div className="text-[11px] text-[#525C6C] flex items-center gap-1.5">
                          <span className="font-semibold text-[#183B7A] uppercase">
                            {ref.type === "bmp"
                              ? "BMP"
                              : ref.type === "journal"
                                ? "Jurnal"
                                : ref.type === "regulation"
                                  ? "Regulasi"
                                  : "Buku"}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{ref.year || "t.t."}</span>
                          <span aria-hidden="true">·</span>
                          <span className="truncate">
                            {formatInTextCitation(ref, form.citationStyle)}
                          </span>
                        </div>
                        <p className="text-xs text-[#141923] mt-0.5 line-clamp-2 leading-snug">
                          {ref.title}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveReference(ref.id)}
                        aria-label="Hapus referensi"
                        className="p-1 text-[#8892A2] hover:text-[#8E2A2A] shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bottom fixed action bar inside left rail */}
      <div className="p-4 sm:px-6 border-t border-[#E1E5EC] bg-white space-y-2.5">
        {error && (
          <p
            role="alert"
            className="text-xs leading-snug text-[#8E2A2A] bg-[#FDF2F2] border border-[#F2CACA] rounded-md px-3 py-2"
          >
            {error}
          </p>
        )}
        <button
          type="button"
          onClick={onGenerate}
          disabled={isGenerating}
          className="w-full py-2.5 px-4 rounded-md bg-[#183B7A] hover:bg-[#122E61] disabled:bg-[#8DA0C2] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
        >
          {isGenerating ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Menyusun naskah kritis...</span>
            </>
          ) : (
            <span>Buat Makalah Sesuai Standar UT</span>
          )}
        </button>
      </div>
    </aside>
  );
};
