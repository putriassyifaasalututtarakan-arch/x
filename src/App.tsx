import React, { useEffect, useState } from "react";
import {
  ActiveTab,
  GeneratedPaper,
  PaperFormState,
  ReferenceItem,
  SavedPaperRecord,
} from "./types";
import { CoursePreset, INITIAL_FORM_STATE, UT_COURSE_PRESETS } from "./utils/utPresets";
import { countWords, paperToFullText } from "./utils/academicAudit";
import { exportPaperToDocx } from "./utils/docxExporter";
import { TopBar } from "./components/TopBar";
import { GeneratorForm } from "./components/GeneratorForm";
import { ManuscriptPreview } from "./components/ManuscriptPreview";
import { ReferenceManager } from "./components/ReferenceManager";
import { RevisionAuditView } from "./components/RevisionAuditView";
import { HistoryView } from "./components/HistoryView";

const HISTORY_STORAGE_KEY = "naskahut_saved_papers_v1";

function loadHistoryFromStorage(): SavedPaperRecord[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>("generator");
  const [form, setForm] = useState<PaperFormState>(INITIAL_FORM_STATE);
  const [paper, setPaper] = useState<GeneratedPaper | null>(null);
  const [activeRecordId, setActiveRecordId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<SavedPaperRecord[]>(() =>
    loadHistoryFromStorage()
  );

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors silently
    }
  }, [history]);

  const handleFormChange = <K extends keyof PaperFormState>(
    key: K,
    value: PaperFormState[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleApplyPreset = (preset: CoursePreset) => {
    setForm((prev) => ({
      ...prev,
      courseCode: preset.code,
      courseName: preset.name,
      faculty: preset.faculty,
      studyProgram: preset.program,
      title: preset.sampleTitle,
      topicPrompt: preset.samplePrompt,
      caseContext: preset.sampleCase,
    }));
    setError(null);
  };

  const handleAddReference = (ref: ReferenceItem) => {
    setForm((prev) => ({
      ...prev,
      references: [...prev.references, ref],
    }));
  };

  const handleRemoveReference = (id: string) => {
    setForm((prev) => ({
      ...prev,
      references: prev.references.filter((r) => r.id !== id),
    }));
  };

  const persistPaperToHistory = (
    nextForm: PaperFormState,
    nextPaper: GeneratedPaper,
    existingId?: string | null
  ) => {
    const id = existingId || `paper-${Date.now()}`;
    const wordCount = countWords(paperToFullText(nextPaper));
    const record: SavedPaperRecord = {
      id,
      updatedAt: new Date().toISOString(),
      form: nextForm,
      paper: nextPaper,
      wordCount,
    };
    setActiveRecordId(id);
    setHistory((prev) => {
      const rest = prev.filter((item) => item.id !== id);
      return [record, ...rest].slice(0, 30);
    });
  };

  const handleGenerate = async () => {
    if (!form.title.trim() && !form.topicPrompt.trim()) {
      setActiveTab("generator");
      setError("Isi judul makalah atau instruksi soal tugas terlebih dahulu.");
      return;
    }

    setActiveTab("generator");
    setIsGenerating(true);
    setError(null);

    try {
      const response = await fetch("/api/paper/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          // Do not send base64 cover logo to AI endpoint
          coverLogoDataUrl: undefined,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || "Gagal menyusun makalah.");
      }
      const generated = data.paper as GeneratedPaper;
      setPaper(generated);
      persistPaperToHistory(form, generated, null);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Gagal menghubungi server AI. Periksa koneksi Anda lalu coba kembali."
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdatePaper = (next: GeneratedPaper) => {
    setPaper(next);
    persistPaperToHistory(form, next, activeRecordId);
  };

  const handleExportDocx = async (
    targetForm: PaperFormState = form,
    targetPaper: GeneratedPaper | null = paper
  ) => {
    if (!targetPaper) return;
    setIsExporting(true);
    try {
      await exportPaperToDocx(targetForm, targetPaper);
    } finally {
      setIsExporting(false);
    }
  };

  const handleTopBarPrimaryAction = () => {
    if (activeTab === "generator" && paper) {
      handleExportDocx();
    } else if (activeTab !== "generator") {
      setActiveTab("generator");
    } else {
      handleGenerate();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F4F6F9] text-[#141923]">
      <TopBar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        hasPaper={Boolean(paper)}
        isGenerating={isGenerating}
        onPrimaryAction={handleTopBarPrimaryAction}
        historyCount={history.length}
      />

      {activeTab === "generator" && (
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          <GeneratorForm
            form={form}
            onChange={handleFormChange}
            onApplyPreset={handleApplyPreset}
            onRemoveReference={handleRemoveReference}
            onOpenReferenceSearch={() => setActiveTab("referensi")}
            onGenerate={handleGenerate}
            isGenerating={isGenerating}
            error={error}
          />
          <ManuscriptPreview
            form={form}
            paper={paper}
            isGenerating={isGenerating}
            isExporting={isExporting}
            onExportDocx={() => handleExportDocx()}
            onUpdatePaper={handleUpdatePaper}
            onOpenAudit={() => setActiveTab("revisi")}
            onOpenReferenceSearch={() => setActiveTab("referensi")}
            onLoadSample={() => handleApplyPreset(UT_COURSE_PRESETS[3])}
            references={form.references}
          />
        </div>
      )}

      {activeTab === "referensi" && (
        <ReferenceManager
          references={form.references}
          courseCode={form.courseCode}
          citationStyle={form.citationStyle}
          onAddReference={handleAddReference}
          onRemoveReference={handleRemoveReference}
          onBackToGenerator={() => setActiveTab("generator")}
        />
      )}

      {activeTab === "revisi" && (
        <RevisionAuditView
          activePaper={paper}
          citationStyle={form.citationStyle}
        />
      )}

      {activeTab === "riwayat" && (
        <HistoryView
          items={history}
          onOpen={(item) => {
            setForm(item.form);
            setPaper(item.paper);
            setActiveRecordId(item.id);
            setError(null);
            setActiveTab("generator");
          }}
          onExport={(item) => handleExportDocx(item.form, item.paper)}
          onDelete={(id) => {
            setHistory((prev) => prev.filter((item) => item.id !== id));
            if (activeRecordId === id) {
              setActiveRecordId(null);
            }
          }}
          onGoToGenerator={() => setActiveTab("generator")}
        />
      )}
    </div>
  );
}
