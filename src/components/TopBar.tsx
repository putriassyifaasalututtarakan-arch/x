import React from "react";
import { Download, Loader2 } from "lucide-react";
import { ActiveTab } from "../types";

interface TopBarProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  hasPaper: boolean;
  isGenerating: boolean;
  onPrimaryAction: () => void;
  historyCount: number;
}

const NAV_ITEMS: Array<{ id: ActiveTab; label: string }> = [
  { id: "generator", label: "Generator" },
  { id: "referensi", label: "Referensi" },
  { id: "revisi", label: "Revisi & Audit" },
  { id: "riwayat", label: "Riwayat" },
];

export const TopBar: React.FC<TopBarProps> = ({
  activeTab,
  onSelectTab,
  hasPaper,
  isGenerating,
  onPrimaryAction,
  historyCount,
}) => {
  return (
    <header className="no-print sticky top-0 z-30 h-16 w-full bg-white/95 backdrop-blur-sm border-b border-[#E1E5EC]">
      <div className="h-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-element display wordmark */}
        <button
          type="button"
          onClick={() => onSelectTab("generator")}
          className="font-display text-xl font-semibold tracking-tight text-[#141923] whitespace-nowrap shrink-0 hover:text-[#183B7A] transition-colors"
        >
          NaskahUT
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav
          aria-label="Navigasi utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-[#525C6C]"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-5 whitespace-nowrap shrink-0 transition-colors ${
                  isActive
                    ? "text-[#183B7A] font-semibold"
                    : "text-[#525C6C] hover:text-[#141923]"
                }`}
              >
                {item.label}
                {item.id === "riwayat" && historyCount > 0 && (
                  <span className="ml-1.5 text-xs font-mono tabular-nums text-[#737E90]">
                    ({historyCount})
                  </span>
                )}
                {isActive && (
                  <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#183B7A]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            disabled={isGenerating}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-[#183B7A] hover:bg-[#122E61] disabled:bg-[#8DA0C2] text-white text-sm font-medium whitespace-nowrap shrink-0 transition-colors"
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Menyusun...</span>
              </>
            ) : hasPaper && activeTab === "generator" ? (
              <>
                <Download className="w-4 h-4" />
                <span>Unduh .docx</span>
              </>
            ) : (
              <span>Buat Naskah</span>
            )}
          </button>
        </div>
      </div>

      {/* Compact mobile tab strip */}
      <nav
        aria-label="Navigasi seluler"
        className="md:hidden flex items-center gap-1 overflow-x-auto bg-white border-b border-[#E1E5EC] px-3 py-1.5"
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded whitespace-nowrap shrink-0 transition-colors ${
                isActive
                  ? "bg-[#EEF2F9] text-[#183B7A]"
                  : "text-[#525C6C] hover:text-[#141923]"
              }`}
            >
              {item.label}
              {item.id === "riwayat" && historyCount > 0 ? ` (${historyCount})` : ""}
            </button>
          );
        })}
      </nav>
    </header>
  );
};
