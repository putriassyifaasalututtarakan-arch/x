import React, { useMemo, useState } from "react";
import { Download, FolderOpen, Search, Trash2 } from "lucide-react";
import { SavedPaperRecord } from "../types";

interface HistoryViewProps {
  items: SavedPaperRecord[];
  onOpen: (item: SavedPaperRecord) => void;
  onExport: (item: SavedPaperRecord) => void;
  onDelete: (id: string) => void;
  onGoToGenerator: () => void;
}

export const HistoryView: React.FC<HistoryViewProps> = ({
  items,
  onOpen,
  onExport,
  onDelete,
  onGoToGenerator,
}) => {
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (item) =>
        item.paper.title.toLowerCase().includes(q) ||
        item.form.courseCode.toLowerCase().includes(q) ||
        item.form.courseName.toLowerCase().includes(q)
    );
  }, [items, query]);

  const formatDate = (iso: string) => {
    try {
      return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(new Date(iso));
    } catch {
      return iso;
    }
  };

  return (
    <main className="max-w-[1040px] mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E1E5EC] pb-5">
        <div>
          <p className="text-xs text-[#525C6C] mb-1">
            Tersimpan lokal di peramban ini
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#141923] tracking-tight">
            Riwayat Naskah UT ({items.length})
          </h1>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-[#8892A2] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul atau kode MK..."
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#D4DAE4] rounded-md"
          />
        </div>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-[#E1E5EC] rounded-md px-6 py-14 text-center space-y-3">
          <p className="text-sm font-medium text-[#141923]">
            Belum ada naskah tersimpan.
          </p>
          <p className="text-xs text-[#525C6C]">
            Setiap makalah, Tugas Tutorial, atau Karil yang selesai disusun akan
            otomatis masuk ke arsip ini.
          </p>
          <button
            type="button"
            onClick={onGoToGenerator}
            className="mt-2 px-4 py-2 rounded-md bg-[#183B7A] hover:bg-[#122E61] text-white text-sm font-medium transition-colors"
          >
            Buat Naskah Pertama
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-10 text-center text-sm text-[#525C6C]">
          Tidak ada naskah yang cocok dengan kata kunci tersebut.
        </p>
      ) : (
        <div className="bg-white border border-[#E1E5EC] rounded-md divide-y divide-[#ECEFF4]">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAFBFD] transition-colors"
            >
              <div className="min-w-0 space-y-1">
                <div className="text-xs text-[#525C6C] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span className="font-semibold text-[#183B7A] uppercase">
                    {item.form.docType === "karil"
                      ? "Karil"
                      : item.form.docType === "tuton"
                        ? "Tuton"
                        : "Makalah"}
                  </span>
                  {item.form.courseCode && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono">{item.form.courseCode}</span>
                    </>
                  )}
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {item.wordCount.toLocaleString("id-ID")} kata
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{formatDate(item.updatedAt)}</span>
                </div>
                <h2 className="text-sm font-semibold text-[#141923] leading-snug line-clamp-2">
                  {item.paper.title}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onOpen(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-[#CFD6E2] bg-white hover:bg-[#F1F5FC] hover:text-[#183B7A] transition-colors"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  <span>Buka</span>
                </button>
                <button
                  type="button"
                  onClick={() => onExport(item)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md bg-[#183B7A] hover:bg-[#122E61] text-white transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>.docx</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(item.id)}
                  aria-label="Hapus naskah"
                  className="p-1.5 text-[#8892A2] hover:text-[#8E2A2A] transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </main>
  );
};
