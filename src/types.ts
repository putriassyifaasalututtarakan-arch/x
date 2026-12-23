export type DocumentType = "makalah" | "tuton" | "karil";
export type ReferenceType = "bmp" | "journal" | "book" | "regulation";
export type PaperDepth = "ringkas" | "standar" | "mendalam";
export type CitationStyle = "dkk" | "et al";
export type ActiveTab = "generator" | "referensi" | "revisi" | "riwayat";

export interface ReferenceItem {
  id: string;
  type: ReferenceType;
  authors: string;
  year: string;
  title: string;
  source: string;
  volume?: string;
  issue?: string;
  pages?: string;
  edition?: string;
  doiOrUrl?: string;
  courseCode?: string;
  notes?: string;
  verifiedUrl?: string;
}

export interface PaperFormState {
  docType: DocumentType;
  title: string;
  topicPrompt: string;
  courseCode: string;
  courseName: string;
  studentName: string;
  studentNim: string;
  studyProgram: string;
  faculty: string;
  tutorName: string;
  upbjjCity: string;
  year: string;
  includePreface: boolean;
  includeToc: boolean;
  separateLitReview: boolean;
  depth: PaperDepth;
  citationStyle: CitationStyle;
  caseContext: string;
  coverLogoDataUrl?: string;
  references: ReferenceItem[];
}

export interface DiscussionSection {
  heading: string;
  paragraphs: string[];
}

export interface GeneratedPaper {
  title: string;
  abstract: string;
  keywords: string[];
  preface: string[];
  introduction: {
    background: string[];
    problemFormulation: string[];
    objectives: string[];
  };
  discussionSections: DiscussionSection[];
  conclusion: {
    summary: string[];
    recommendations: string[];
  };
  references: string[];
  editorNotes: string[];
}

export interface SavedPaperRecord {
  id: string;
  updatedAt: string;
  form: PaperFormState;
  paper: GeneratedPaper;
  wordCount: number;
}

export interface AuditIssue {
  id: string;
  category: "klise-ai" | "kata-terlarang" | "transisi-mekanis" | "apa7" | "sumber-terlarang" | "sinkronisasi" | "lengkapi";
  severity: "tinggi" | "sedang" | "info";
  title: string;
  match: string;
  suggestion: string;
}

export interface AuditReport {
  wordCount: number;
  paragraphCount: number;
  inTextCitations: string[];
  placeholderCount: number;
  clicheCount: number;
  apaIssueCount: number;
  blacklistedCount: number;
  issues: AuditIssue[];
}

export interface GroundedSource {
  url: string;
  title: string;
}
