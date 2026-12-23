import { CitationStyle, ReferenceItem } from "../types";

export function toSentenceCase(text: string): string {
  const cleaned = text.trim();
  if (!cleaned) return "";
  const parts = cleaned.split(/:\s*/);
  return parts
    .map((segment) => {
      const lower = segment.toLowerCase();
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(": ");
}

function normalizeUrlOrDoi(raw?: string): string {
  if (!raw) return "";
  const trimmed = raw.trim().replace(/\.$/, "");
  if (!trimmed) return "";
  if (/^10\.\d{4,9}\//i.test(trimmed)) {
    return `https://doi.org/${trimmed}`;
  }
  if (/^doi:\s*/i.test(trimmed)) {
    const bare = trimmed.replace(/^doi:\s*/i, "");
    return bare.startsWith("http") ? bare : `https://doi.org/${bare}`;
  }
  return trimmed;
}

/**
 * Formats a ReferenceItem into strict APA 7th Edition string
 * using *italic* markers so both preview and .docx exporter can render italics properly.
 * Note: No publisher city for books/BMP per APA 7th Edition.
 */
export function formatReferenceApa7(ref: ReferenceItem): string {
  const authors = ref.authors.trim().replace(/\.$/, "");
  const authorBlock = authors ? `${authors}.` : "[Nama Penulis].";
  const year = ref.year.trim() || "t.t.";
  const titleClean = ref.title.trim().replace(/\.$/, "");
  const doiOrUrl = normalizeUrlOrDoi(ref.doiOrUrl);

  if (ref.type === "bmp") {
    const codePart = ref.courseCode?.trim() ? ` (${ref.courseCode.trim()})` : "";
    const editionPart = ref.edition?.trim() ? ` (${ref.edition.trim()})` : "";
    const publisher = ref.source?.trim() || "Penerbit Universitas Terbuka";
    const base = `${authorBlock} (${year}). *${titleClean}${codePart}*${editionPart}. ${publisher.replace(/\.$/, "")}.`;
    return doiOrUrl ? `${base} ${doiOrUrl}` : base;
  }

  if (ref.type === "journal") {
    const journalName = ref.source?.trim() || "[Nama Jurnal]";
    const vol = ref.volume?.trim();
    const issue = ref.issue?.trim();
    const pages = ref.pages?.trim();
    let pubInfo = `*${journalName}*`;
    if (vol) {
      pubInfo += `, *${vol}*${issue ? `(${issue})` : ""}`;
    } else if (issue) {
      pubInfo += `(${issue})`;
    }
    if (pages) {
      pubInfo += `, ${pages}`;
    }
    const base = `${authorBlock} (${year}). ${titleClean}. ${pubInfo}.`;
    return doiOrUrl ? `${base} ${doiOrUrl}` : base;
  }

  if (ref.type === "regulation") {
    const issuer = ref.source?.trim();
    const base = `${authorBlock} (${year}). *${titleClean}*.${issuer ? ` ${issuer.replace(/\.$/, "")}.` : ""}`;
    return doiOrUrl ? `${base} ${doiOrUrl}` : base;
  }

  // Book
  const editionPart = ref.edition?.trim() ? ` (${ref.edition.trim()})` : "";
  const publisher = ref.source?.trim() || "[Nama Penerbit]";
  const base = `${authorBlock} (${year}). *${titleClean}*${editionPart}. ${publisher.replace(/\.$/, "")}.`;
  return doiOrUrl ? `${base} ${doiOrUrl}` : base;
}

export function formatInTextCitation(ref: ReferenceItem, style: CitationStyle): string {
  const year = ref.year.trim() || "t.t.";
  const rawAuthors = ref.authors.trim();
  if (!rawAuthors) return `[Lengkapi: Penulis, ${year}]`;

  // Split authors conservatively by '&' or ' dan ' or semicolon
  const splitByAmp = rawAuthors.split(/\s*(?:&|;|\bdan\b)\s*/i).filter(Boolean);
  const getLastName = (chunk: string) => {
    const trimmed = chunk.trim();
    if (trimmed.includes(",")) {
      return trimmed.split(",")[0].trim();
    }
    const words = trimmed.split(/\s+/);
    return words[words.length - 1] || trimmed;
  };

  if (splitByAmp.length === 1) {
    return `(${getLastName(splitByAmp[0])}, ${year})`;
  }
  if (splitByAmp.length === 2) {
    return `(${getLastName(splitByAmp[0])} & ${getLastName(splitByAmp[1])}, ${year})`;
  }
  const suffix = style === "et al" ? "et al." : "dkk.";
  return `(${getLastName(splitByAmp[0])} ${suffix}, ${year})`;
}

export function sortReferencesAlphabetically(entries: string[]): string[] {
  return [...entries].sort((a, b) =>
    a
      .replace(/^\*/, "")
      .localeCompare(b.replace(/^\*/, ""), "id", { sensitivity: "base" })
  );
}
