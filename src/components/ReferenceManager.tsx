import React, { useMemo, useState } from "react";
import {
  Check,
  Copy,
  ExternalLink,
  Loader2,
  Plus,
  Search,
  Trash2,
} from "lucide-react";
import { CitationStyle, GroundedSource, ReferenceItem, ReferenceType } from "../types";
import {
  formatInTextCitation,
  formatReferenceApa7,
  sortReferencesAlphabetically,
  toSentenceCase,
} from "../utils/apaFormatter";
import { RichText } from "./RichText";

interface ReferenceManagerProps {
  references: ReferenceItem[];
  courseCode: string;
  citationStyle: CitationStyle;
  onAddReference: (ref: ReferenceItem) => void;
  onRemoveReference: (id: string) => void;
  onBackToGenerator: () => void;
}

interface SearchResultItem {
  type: ReferenceType;
  authors: string;
  year: string;
  title: string;
  source: string;
  courseCode?: string;
  edition?: string;
  volume?: string;
  issue?: string;
  pages?: string;
  doiOrUrl?: string;
  notes?: string;
}

const EMPTY_MANUAL: Omit<ReferenceItem, "id"> = {
  type: "bmp",
  authors: "",
  year: String(new Date().getFullYear()),
  title: "",
  source: "Penerbit Universitas Terbuka",
  volume: "",
  issue: "",
  pages: "",
  edition: "Edisi ke-2",
  doiOrUrl: "",
  courseCode: "",
  notes: "",
};

export const ReferenceManager: React.FC<ReferenceManagerProps> = ({
  references,
  courseCode,
  citationStyle,
  onAddReference,
  onRemoveReference,
  onBackToGenerator,
}) => {
  const [searchQuery, setSearchQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | "journal" | "bmp" | "regulation">("all");
  const [minYear, setMinYear] = useState(String(new Date().getFullYear() - 5));
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchItems, setSearchItems] = useState<SearchResultItem[]>([]);
  const [groundedSources, setGroundedSources] = useState<GroundedSource[]>([]);
  const [rawSummary, setRawSummary] = useState("");
  const [addedKeys, setAddedKeys] = useState<Record<string, boolean>>({});
  const [copiedRefs, setCopiedRefs] = useState(false);

  const [manual, setManual] = useState<Omit<ReferenceItem, "id">>({
    ...EMPTY_MANUAL,
    courseCode,
  });

  const handleSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    setIsSearching(true);
    setSearchError(null);
    setSearchItems([]);
    setGroundedSources([]);
    setRawSummary("");

    try {
      const response = await fetch("/api/references/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          query: searchQuery.trim(),
          sourceType: sourceFilter,
          minYear: Number(minYear) || new Date().getFullYear() - 5,
          courseCode,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Pencarian referensi gagal.");
      }
      setSearchItems(Array.isArray(data.items) ? data.items : []);
      setGroundedSources(Array.isArray(data.groundedSources) ? data.groundedSources : []);
      setRawSummary(typeof data.rawSummary === "string" ? data.rawSummary : "");
    } catch (err) {
      setSearchError(
        err instanceof Error ? err.message : "Gagal menghubungi layanan pencarian."
      );
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddSearchItem = (item: SearchResultItem, idx: number) => {
    const newRef: ReferenceItem = {
      id: `ref-${Date.now()}-${idx}`,
      type: item.type || "journal",
      authors: item.authors || "",
      year: item.year || "",
      title: item.title || "",
      source: item.source || "",
      courseCode: item.courseCode || "",
      edition: item.edition || "",
      volume: item.volume || "",
      issue: item.issue || "",
      pages: item.pages || "",
      doiOrUrl: item.doiOrUrl || "",
      notes: item.notes || "",
      verifiedUrl: item.doiOrUrl || "",
    };
    onAddReference(newRef);
    setAddedKeys((prev) => ({ ...prev, [`${item.title}-${idx}`]: true }));
  };

  const handleAddManual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manual.title.trim()) return;
    onAddReference({
      ...manual,
      id: `ref-manual-${Date.now()}`,
      authors: manual.authors.trim(),
      title: manual.title.trim(),
      source: manual.source.trim(),
    });
    setManual({
      ...EMPTY_MANUAL,
      type: manual.type,
      source: manual.type === "bmp" ? "Penerbit Universitas Terbuka" : "",
      edition: manual.type === "bmp" ? "Edisi ke-2" : "",
      courseCode,
    });
  };

  const sortedApaLines = useMemo(() => {
    return sortReferencesAlphabetically(
      references.map((ref) => formatReferenceApa7(ref))
    );
  }, [references]);

  const handleCopyBibliography = async () => {
    const plain = sortedApaLines.map((l) => l.replace(/\*/g, "")).join("\n\n");
    await navigator.clipboard.writeText(plain);
    setCopiedRefs(true);
    setTimeout(() => setCopiedRefs(false), 1800);
  };

  return (
    <main className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Header row */}
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E1E5EC] pb-5">
        <div>
          <p className="text-xs text-[#525C6C] mb-1">
            Pustaka UT · Jurnal SINTA &amp; DOI (5 Tahun Terakhir) · Regulasi Resmi
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141923] tracking-tight">
            Pencari &amp; Pengelola Referensi Terverifikasi
          </h1>
        </div>
        <button
          type="button"
          onClick={onBackToGenerator}
          className="text-sm font-medium text-[#183B7A] hover:underline whitespace-nowrap shrink-0"
        >
          Kembali ke Generator ({references.length} terpasang)
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Google Search Grounding + Manual Form */}
        <div className="lg:col-span-7 space-y-8">
          {/* Search box */}
          <section className="bg-white border border-[#E1E5EC] rounded-md p-6">
            <h2 className="text-base font-semibold text-[#141923]">
              Cari Sumber Resmi Melalui Penelusuran Web
            </h2>
            <p className="text-xs text-[#525C6C] mt-1 leading-relaxed">
              Hasil otomatis menyaring situs daftar hitam (Blogspot, WordPress anonim,
              Wikipedia, Brainly, Scribd, CourseHero, dan media sosial).
            </p>

            <form onSubmit={handleSearch} className="mt-4 space-y-3">
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Topik makalah atau kode MK, misal: SPBE layanan publik kepulauan"
                  className="flex-1 px-3 py-2 text-sm text-[#141923] border border-[#D4DAE4] rounded-md"
                />
                <button
                  type="submit"
                  disabled={isSearching || !searchQuery.trim()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-md bg-[#183B7A] hover:bg-[#122E61] disabled:bg-[#8DA0C2] text-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors"
                >
                  {isSearching ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Mencari...</span>
                    </>
                  ) : (
                    <>
                      <Search className="w-4 h-4" />
                      <span>Cari Sumber</span>
                    </>
                  )}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-1 p-0.5 bg-[#F2F4F8] rounded-md">
                  {(
                    [
                      { id: "all", label: "Semua Resmi" },
                      { id: "bmp", label: "BMP UT" },
                      { id: "journal", label: "Jurnal Nasional" },
                      { id: "regulation", label: "Regulasi / BPS" },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setSourceFilter(tab.id)}
                      className={`px-2.5 py-1 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                        sourceFilter === tab.id
                          ? "bg-white text-[#183B7A] shadow-xs"
                          : "text-[#525C6C] hover:text-[#141923]"
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
                <label className="inline-flex items-center gap-2 text-xs text-[#525C6C]">
                  <span>Terbit mulai</span>
                  <input
                    type="number"
                    min={1995}
                    max={new Date().getFullYear()}
                    value={minYear}
                    onChange={(e) => setMinYear(e.target.value)}
                    className="w-20 px-2 py-1 text-xs font-mono tabular-nums border border-[#D4DAE4] rounded text-[#141923]"
                  />
                </label>
              </div>
            </form>

            {searchError && (
              <p
                role="alert"
                className="mt-4 text-xs text-[#8E2A2A] bg-[#FDF2F2] border border-[#F2CACA] rounded-md px-3 py-2"
              >
                {searchError}
              </p>
            )}

            {/* Structured results */}
            {searchItems.length > 0 && (
              <div className="mt-5 divide-y divide-[#ECEFF4] border-t border-[#ECEFF4]">
                {searchItems.map((item, idx) => {
                  const key = `${item.title}-${idx}`;
                  const added = !!addedKeys[key];
                  return (
                    <div key={key} className="py-4 flex items-start justify-between gap-4">
                      <div className="min-w-0 space-y-1">
                        <div className="text-[11px] text-[#525C6C] flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-[#183B7A] uppercase">
                            {item.type === "bmp"
                              ? "BMP UT"
                              : item.type === "regulation"
                                ? "Regulasi"
                                : item.type === "book"
                                  ? "Buku"
                                  : "Jurnal"}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">{item.year || "t.t."}</span>
                          {item.source && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{item.source}</span>
                            </>
                          )}
                        </div>
                        <p className="text-sm font-medium text-[#141923] leading-snug">
                          {item.title}
                        </p>
                        {item.authors && (
                          <p className="text-xs text-[#525C6C]">{item.authors}</p>
                        )}
                        {item.notes && (
                          <p className="text-xs text-[#525C6C] leading-relaxed">
                            {item.notes}
                          </p>
                        )}
                        {item.doiOrUrl && (
                          <a
                            href={item.doiOrUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-xs text-[#183B7A] hover:underline break-all"
                          >
                            <ExternalLink className="w-3 h-3 shrink-0" />
                            <span>Buka tautan asli</span>
                          </a>
                        )}
                      </div>
                      <button
                        type="button"
                        disabled={added}
                        onClick={() => handleAddSearchItem(item, idx)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                          added
                            ? "bg-[#EAF4ED] text-[#14532D] border border-[#C6E2CE]"
                            : "bg-white border border-[#CFD6E2] text-[#141923] hover:bg-[#F1F5FC] hover:border-[#183B7A] hover:text-[#183B7A]"
                        }`}
                      >
                        {added ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Ditambahkan</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Tambahkan</span>
                          </>
                        )}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {rawSummary && (
              <div className="mt-4 p-3.5 bg-[#FAFBFD] border border-[#E1E5EC] rounded-md text-xs text-[#525C6C] whitespace-pre-wrap leading-relaxed">
                {rawSummary}
              </div>
            )}

            {/* Grounded web citations */}
            {groundedSources.length > 0 && (
              <div className="mt-5 pt-4 border-t border-[#ECEFF4]">
                <p className="text-xs font-semibold text-[#141923] mb-2">
                  Tautan Sumber Terverifikasi dari Penelusuran
                </p>
                <ul className="space-y-1.5">
                  {groundedSources.map((src) => (
                    <li key={src.url} className="text-xs">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-[#183B7A] hover:underline break-all"
                      >
                        <ExternalLink className="w-3 h-3 shrink-0" />
                        <span>{src.title}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Manual add form */}
          <section className="bg-white border border-[#E1E5EC] rounded-md p-6">
            <h2 className="text-base font-semibold text-[#141923]">
              Tambah Referensi Manual (BMP UT / Jurnal / Buku / Regulasi)
            </h2>
            <p className="text-xs text-[#525C6C] mt-1">
              Otomatis diformat sesuai APA Edisi ke-7 tanpa kota penerbit.
            </p>

            <form onSubmit={handleAddManual} className="mt-4 space-y-3.5">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1 bg-[#F2F4F8] rounded-md">
                {(
                  [
                    { id: "bmp", label: "BMP UT" },
                    { id: "journal", label: "Jurnal SINTA" },
                    { id: "book", label: "Buku Ber-ISBN" },
                    { id: "regulation", label: "Regulasi" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setManual((m) => ({
                        ...m,
                        type: opt.id,
                        source:
                          opt.id === "bmp"
                            ? "Penerbit Universitas Terbuka"
                            : m.source === "Penerbit Universitas Terbuka"
                              ? ""
                              : m.source,
                      }))
                    }
                    className={`py-1.5 text-xs font-medium rounded whitespace-nowrap transition-colors ${
                      manual.type === opt.id
                        ? "bg-white text-[#183B7A] shadow-xs"
                        : "text-[#525C6C] hover:text-[#141923]"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                    Penulis (format APA, pisahkan dengan &amp;)
                  </label>
                  <input
                    type="text"
                    value={manual.authors}
                    onChange={(e) => setManual((m) => ({ ...m, authors: e.target.value }))}
                    placeholder="Santoso, B., & Wijaya, R."
                    className="w-full px-3 py-1.5 text-sm border border-[#D4DAE4] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                    Tahun
                  </label>
                  <input
                    type="text"
                    value={manual.year}
                    onChange={(e) => setManual((m) => ({ ...m, year: e.target.value }))}
                    placeholder="2024"
                    className="w-full px-3 py-1.5 text-sm font-mono tabular-nums border border-[#D4DAE4] rounded-md"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-medium text-[#525C6C]">
                    Judul (Sentence case)
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      setManual((m) => ({ ...m, title: toSentenceCase(m.title) }))
                    }
                    className="text-[11px] text-[#183B7A] hover:underline"
                  >
                    Ubah ke sentence case
                  </button>
                </div>
                <input
                  type="text"
                  required
                  value={manual.title}
                  onChange={(e) => setManual((m) => ({ ...m, title: e.target.value }))}
                  placeholder={
                    manual.type === "bmp"
                      ? "Pengantar ilmu administrasi negara"
                      : "Judul artikel atau regulasi"
                  }
                  className="w-full px-3 py-1.5 text-sm border border-[#D4DAE4] rounded-md"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                    {manual.type === "journal"
                      ? "Nama Jurnal (Title Case)"
                      : manual.type === "regulation"
                        ? "Lembaga Penerbit"
                        : "Penerbit (tanpa nama kota)"}
                  </label>
                  <input
                    type="text"
                    value={manual.source}
                    onChange={(e) => setManual((m) => ({ ...m, source: e.target.value }))}
                    placeholder={
                      manual.type === "journal"
                        ? "Jurnal Administrasi Publik"
                        : "Penerbit Universitas Terbuka"
                    }
                    className="w-full px-3 py-1.5 text-sm border border-[#D4DAE4] rounded-md"
                  />
                </div>

                {manual.type === "bmp" ? (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                        Kode MK
                      </label>
                      <input
                        type="text"
                        value={manual.courseCode || ""}
                        onChange={(e) =>
                          setManual((m) => ({
                            ...m,
                            courseCode: e.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="ADPU4130"
                        className="w-full px-2.5 py-1.5 text-sm font-mono border border-[#D4DAE4] rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                        Edisi
                      </label>
                      <input
                        type="text"
                        value={manual.edition || ""}
                        onChange={(e) =>
                          setManual((m) => ({ ...m, edition: e.target.value }))
                        }
                        placeholder="Edisi ke-2"
                        className="w-full px-2.5 py-1.5 text-sm border border-[#D4DAE4] rounded-md"
                      />
                    </div>
                  </div>
                ) : manual.type === "journal" ? (
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                        Vol
                      </label>
                      <input
                        type="text"
                        value={manual.volume || ""}
                        onChange={(e) =>
                          setManual((m) => ({ ...m, volume: e.target.value }))
                        }
                        placeholder="12"
                        className="w-full px-2 py-1.5 text-sm font-mono tabular-nums border border-[#D4DAE4] rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                        No
                      </label>
                      <input
                        type="text"
                        value={manual.issue || ""}
                        onChange={(e) =>
                          setManual((m) => ({ ...m, issue: e.target.value }))
                        }
                        placeholder="2"
                        className="w-full px-2 py-1.5 text-sm font-mono tabular-nums border border-[#D4DAE4] rounded-md"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                        Hlm
                      </label>
                      <input
                        type="text"
                        value={manual.pages || ""}
                        onChange={(e) =>
                          setManual((m) => ({ ...m, pages: e.target.value }))
                        }
                        placeholder="45-58"
                        className="w-full px-2 py-1.5 text-sm font-mono tabular-nums border border-[#D4DAE4] rounded-md"
                      />
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                      Edisi (opsional)
                    </label>
                    <input
                      type="text"
                      value={manual.edition || ""}
                      onChange={(e) =>
                        setManual((m) => ({ ...m, edition: e.target.value }))
                      }
                      placeholder="Edisi ke-1"
                      className="w-full px-3 py-1.5 text-sm border border-[#D4DAE4] rounded-md"
                    />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-medium text-[#525C6C] mb-1">
                  DOI atau URL Resmi (opsional)
                </label>
                <input
                  type="text"
                  value={manual.doiOrUrl || ""}
                  onChange={(e) => setManual((m) => ({ ...m, doiOrUrl: e.target.value }))}
                  placeholder="https://doi.org/10.xxxx/..."
                  className="w-full px-3 py-1.5 text-sm border border-[#D4DAE4] rounded-md"
                />
              </div>

              {manual.title.trim() && (
                <div className="p-3 bg-[#FAFBFD] border border-[#E6EAF0] rounded-md text-xs">
                  <p className="text-[11px] font-medium text-[#525C6C] mb-1">
                    Pratinjau Daftar Pustaka (APA 7):
                  </p>
                  <p className="font-manuscript text-[13px] leading-relaxed apa-hanging text-black">
                    <RichText
                      text={formatReferenceApa7({ id: "preview", ...manual })}
                      highlightPlaceholders={false}
                    />
                  </p>
                </div>
              )}

              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-[#183B7A] hover:bg-[#122E61] text-white text-sm font-medium transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Simpan ke Daftar Referensi</span>
              </button>
            </form>
          </section>
        </div>

        {/* Right: Active References Bibliography Preview */}
        <aside className="lg:col-span-5 bg-white border border-[#E1E5EC] rounded-md p-6 sticky top-20">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#ECEFF4]">
            <div>
              <h2 className="text-base font-semibold text-[#141923]">
                Daftar Pustaka Aktif ({references.length})
              </h2>
              <p className="text-xs text-[#525C6C]">
                Otomatis diurutkan alfabetis sesuai APA Edisi ke-7.
              </p>
            </div>
            {references.length > 0 && (
              <button
                type="button"
                onClick={handleCopyBibliography}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#183B7A] hover:underline whitespace-nowrap shrink-0"
              >
                {copiedRefs ? (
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
            )}
          </div>

          {references.length === 0 ? (
            <div className="py-10 text-center text-xs text-[#525C6C] leading-relaxed">
              Belum ada sumber ditambahkan. Gunakan penelusuran web di samping kiri atau
              masukkan rincian BMP UT secara manual.
            </div>
          ) : (
            <div className="mt-4 space-y-5">
              {/* Hanging indent APA 7 preview */}
              <div className="space-y-3 p-4 bg-[#FAFBFD] border border-[#ECEFF4] rounded-md font-manuscript text-[13px] leading-[1.55] text-black">
                {sortedApaLines.map((line, idx) => (
                  <p key={idx} className="apa-hanging break-words">
                    <RichText text={line} highlightPlaceholders={false} />
                  </p>
                ))}
              </div>

              <ul className="divide-y divide-[#ECEFF4]">
                {references.map((ref) => (
                  <li
                    key={ref.id}
                    className="py-2.5 flex items-start justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <span className="font-mono text-[#183B7A]">
                        {formatInTextCitation(ref, citationStyle)}
                      </span>
                      <p className="text-[#525C6C] truncate mt-0.5">{ref.title}</p>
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
            </div>
          )}
        </aside>
      </div>
    </main>
  );
};
