import { AuditIssue, AuditReport, GeneratedPaper } from "../types";

interface PatternRule {
  pattern: RegExp;
  label: string;
  suggestion: string;
  severity: "tinggi" | "sedang";
}

const CLICHE_RULES: PatternRule[] = [
  {
    pattern: /di era (?:globalisasi|digital|modern|serba cepat) yang (?:semakin |berkembang )?pesat/gi,
    label: "Pembuka klise AI",
    suggestion: "Mulai langsung dari fenomena lapangan, data konkret, atau ketimpangan kebijakan di Indonesia.",
    severity: "tinggi",
  },
  {
    pattern: /dalam era digital yang berkembang pesat/gi,
    label: "Pembuka klise AI",
    suggestion: "Ganti dengan data atau kasus spesifik yang memicu rumusan masalah.",
    severity: "tinggi",
  },
  {
    pattern: /tidak dapat dipungkiri bahwa/gi,
    label: "Frasa klise AI",
    suggestion: "Hapus frasa ini; nyatakan klaim langsung diikuti bukti empiris.",
    severity: "tinggi",
  },
  {
    pattern: /seiring (?:berjalannya waktu|berkembangnya zaman)/gi,
    label: "Pembuka usang",
    suggestion: "Sebutkan rentang waktu atau regulasi spesifik yang relevan.",
    severity: "tinggi",
  },
  {
    pattern: /penting untuk dicatat bahwa/gi,
    label: "Transisi klise AI",
    suggestion: "Langsung tuliskan poin utama tanpa pengantar redundan.",
    severity: "sedang",
  },
  {
    pattern: /mari kita bedah lebih dalam/gi,
    label: "Frasa khas AI",
    suggestion: "Ganti dengan kalimat transisi akademik langsung menuju substansi analisis.",
    severity: "tinggi",
  },
  {
    pattern: /sebagai kesimpulan,?\s*dapat disimpulkan bahwa/gi,
    label: "Penutup formulaik",
    suggestion: "Gunakan kalimat langsung yang menjawab rumusan masalah tanpa pengulangan kata 'kesimpulan'.",
    severity: "tinggi",
  },
  {
    pattern: /dengan demikian,?\s*secara keseluruhan dapat dikatakan bahwa/gi,
    label: "Penutup formulaik",
    suggestion: "Padatkan langsung menjadi pernyataan simpulan berbasis temuan pembahasan.",
    severity: "tinggi",
  },
  {
    pattern: /\b(?:bukan sekadar|tidak hanya sekadar)\b[\s\S]{1,80}\bmelainkan\b/gi,
    label: "Pola kontras mekanis",
    suggestion: "Tulis kalimat afirmatif langsung yang spesifik agar ritme tulisan terasa alami.",
    severity: "sedang",
  },
];

const BANNED_VOCAB_RULES: PatternRule[] = [
  {
    pattern: /\bkrusial\b/gi,
    label: "Kata hiperbolis klise",
    suggestion: "Ganti dengan penjelasan dampak terukur atau mekanisme nyatanya.",
    severity: "sedang",
  },
  {
    pattern: /\blanskap\b/gi,
    label: "Kata klise AI (landscape)",
    suggestion: "Ganti dengan 'kondisi', 'struktur', 'tatanan', atau konteks spesifiknya.",
    severity: "sedang",
  },
  {
    pattern: /\brevolusioner\b/gi,
    label: "Kata sifat hiperbolis",
    suggestion: "Jelaskan besaran perubahan secara konkret beserta datanya.",
    severity: "sedang",
  },
  {
    pattern: /\bmenyelami\b/gi,
    label: "Metafora klise AI (delve)",
    suggestion: "Ganti dengan 'menganalisis', 'memeriksa', atau 'menelaah'.",
    severity: "sedang",
  },
  {
    pattern: /\bholistik\b/gi,
    label: "Buzzword klise",
    suggestion: "Ganti dengan 'menyeluruh' atau sebutkan aspek-aspek yang tercakup secara tegas.",
    severity: "sedang",
  },
  {
    pattern: /\bsinergi\b/gi,
    label: "Buzzword klise",
    suggestion: "Sebutkan bentuk koordinasi atau kerja sama konkret antar-pihak.",
    severity: "sedang",
  },
  {
    pattern: /\bmenggarisbawahi\b/gi,
    label: "Terjemahan klise (underscore)",
    suggestion: "Ganti dengan 'menunjukkan', 'menekankan', atau 'memperkuat bukti'.",
    severity: "sedang",
  },
  {
    pattern: /\btidak terelakkan\b/gi,
    label: "Pernyataan hiperbolis",
    suggestion: "Batasi klaim secara presisi berdasarkan bukti yang tersedia.",
    severity: "sedang",
  },
  {
    pattern: /\bpedang bermata dua\b/gi,
    label: "Metafora klise AI",
    suggestion: "Uraikan manfaat sekaligus risikonya secara spesifik.",
    severity: "sedang",
  },
  {
    pattern: /\bmercusuar\b|\bpermadani\b|\bmultifaset\b|\bbernuansa\b/gi,
    label: "Kosa kata klise AI",
    suggestion: "Gunakan istilah akademik lugas sesuai EYD V dan KBBI.",
    severity: "sedang",
  },
  {
    pattern: /\b(?:delve|tapestry|pivotal|leverage|underscore|game-changer|seamlessly|paramount)\b/gi,
    label: "Kosa kata AI bahasa Inggris",
    suggestion: "Hapus atau ganti dengan padanan lugas sesuai KBBI.",
    severity: "tinggi",
  },
];

const BLACKLIST_PATTERNS = [
  /blogspot\./gi,
  /wordpress\./gi,
  /wikipedia\.org/gi,
  /brainly\./gi,
  /scribd\.com/gi,
  /coursehero\.com/gi,
  /kompasiana\.com/gi,
];

const PUBLISHER_CITY_PATTERN =
  /\)\.\s*(?:Jakarta|Tangerang Selatan|Tangerang|Bandung|Yogyakarta|Surabaya|Semarang|Medan|Makassar|Malang|Bogor|Depok|Solo|Surakarta|New York|London|Boston|Singapore|Oxford|Cambridge)\s*:\s*/gi;

export function countWords(text: string): number {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return 0;
  return cleaned.split(" ").length;
}

export function paperToFullText(paper: GeneratedPaper): string {
  const chunks: string[] = [
    paper.title,
    paper.abstract,
    ...paper.preface,
    ...paper.introduction.background,
    ...paper.introduction.problemFormulation,
    ...paper.introduction.objectives,
  ];
  for (const sec of paper.discussionSections) {
    chunks.push(sec.heading, ...sec.paragraphs);
  }
  chunks.push(...paper.conclusion.summary, ...paper.conclusion.recommendations);
  return chunks.filter(Boolean).join("\n\n");
}

export function extractInTextCitations(bodyText: string): string[] {
  const found = new Set<string>();
  // Parenthetical: (Santoso, 2023), (Santoso & Wijaya, 2022), (Santoso dkk., 2024, hlm. 12)
  const parenRegex = /\(([A-Z][A-Za-zÀ-ÿ'’\-]+(?:\s+(?:&|dan|dkk\.|et al\.|[A-Z][A-Za-zÀ-ÿ'’\-]+))*\s*,\s*(?:19|20)\d{2}(?:\s*,\s*(?:hlm\.|p\.)\s*\d+(?:-\d+)?)?)\)/g;
  let m: RegExpExecArray | null;
  while ((m = parenRegex.exec(bodyText)) !== null) {
    found.add(m[1].trim());
  }
  // Narrative: Santoso (2023) / Santoso dan Wijaya (2022) / Santoso dkk. (2024)
  const narrRegex = /\b([A-Z][A-Za-zÀ-ÿ'’\-]+(?:\s+(?:dan|dkk\.|et al\.)\s*(?:[A-Z][A-Za-zÀ-ÿ'’\-]+)?)?)\s*\(((?:19|20)\d{2})\)/g;
  while ((m = narrRegex.exec(bodyText)) !== null) {
    const author = m[1].trim();
    if (!["Tahun", "Nomor", "Peraturan", "Lampiran", "Undang"].includes(author)) {
      found.add(`${author}, ${m[2]}`);
    }
  }
  return Array.from(found);
}

export function auditAcademicText(
  bodyText: string,
  referencesText: string
): AuditReport {
  const issues: AuditIssue[] = [];
  const fullText = [bodyText, referencesText].filter(Boolean).join("\n\n");
  const paragraphs = bodyText
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  let idCounter = 1;
  const pushIssue = (issue: Omit<AuditIssue, "id">) => {
    issues.push({ id: `issue-${idCounter++}`, ...issue });
  };

  // 1. Cliché & banned vocabulary checks
  let clicheCount = 0;
  for (const rule of CLICHE_RULES) {
    const matches = bodyText.match(rule.pattern);
    if (matches) {
      for (const hit of matches.slice(0, 3)) {
        clicheCount++;
        pushIssue({
          category: "klise-ai",
          severity: rule.severity,
          title: rule.label,
          match: hit.trim(),
          suggestion: rule.suggestion,
        });
      }
    }
  }

  for (const rule of BANNED_VOCAB_RULES) {
    const matches = bodyText.match(rule.pattern);
    if (matches) {
      const uniqueHits = Array.from(new Set(matches.map((m) => m.toLowerCase())));
      clicheCount += matches.length;
      pushIssue({
        category: "kata-terlarang",
        severity: rule.severity,
        title: `${rule.label} (${matches.length}×)`,
        match: uniqueHits.join(", "),
        suggestion: rule.suggestion,
      });
    }
  }

  // 2. Repetitive mechanical transition starters across consecutive paragraphs
  const transitionStarters = /^(Selain itu|Lebih lanjut|Oleh karena itu|Di sisi lain|Pertama|Kedua|Ketiga|Selanjutnya)[,\s]/i;
  let streak = 0;
  let lastStarter = "";
  for (const para of paragraphs) {
    const match = para.match(transitionStarters);
    if (match) {
      streak++;
      lastStarter = match[1];
      if (streak >= 2) {
        pushIssue({
          category: "transisi-mekanis",
          severity: "sedang",
          title: "Awalan paragraf mekanis berulang",
          match: `${lastStarter}, ...`,
          suggestion: "Bangun transisi melalui pengulangan istilah kunci atau keterkaitan sebab-akibat antarparagraf.",
        });
      }
    } else {
      streak = 0;
    }
  }

  // 3. Explicit placeholder count (anti-hallucination markers)
  const placeholders = fullText.match(/\[Lengkapi[^\]]*\]/gi) || [];
  if (placeholders.length > 0) {
    pushIssue({
      category: "lengkapi",
      severity: "info",
      title: `Penanda sumber asli perlu dilengkapi (${placeholders.length})`,
      match: placeholders[0] ?? "[Lengkapi Sumber Asli]",
      suggestion: "Buka tab Referensi untuk mencari jurnal SINTA/DOI atau BMP UT asli lalu masukkan sebelum dikumpulkan.",
    });
  }

  // 4. Blacklisted sources
  let blacklistedCount = 0;
  for (const bp of BLACKLIST_PATTERNS) {
    const hits = fullText.match(bp);
    if (hits) {
      blacklistedCount += hits.length;
      pushIssue({
        category: "sumber-terlarang",
        severity: "tinggi",
        title: "Sumber daftar hitam terdeteksi",
        match: hits[0],
        suggestion: "Hapus rujukan non-ilmiah ini dan ganti dengan BMP UT, jurnal terakreditasi SINTA, atau dokumen resmi pemerintah.",
      });
    }
  }

  // 5. APA 7th Edition checks on references text
  let apaIssueCount = 0;
  if (referencesText.trim()) {
    const cityMatches = referencesText.match(PUBLISHER_CITY_PATTERN);
    if (cityMatches) {
      apaIssueCount += cityMatches.length;
      pushIssue({
        category: "apa7",
        severity: "tinggi",
        title: "Kota penerbit masih tertulis (APA Edisi ke-7)",
        match: cityMatches[0].trim(),
        suggestion: "Pada APA Edisi ke-7, nama kota penerbit buku dan BMP sudah dihapus. Tulis langsung nama penerbit.",
      });
    }

    const oldDoiMatches = referencesText.match(/\bDOI:\s*10\./gi);
    if (oldDoiMatches) {
      apaIssueCount += oldDoiMatches.length;
      pushIssue({
        category: "apa7",
        severity: "sedang",
        title: "Format label DOI lama",
        match: oldDoiMatches[0],
        suggestion: "Ganti label 'DOI:' dengan tautan lengkap https://doi.org/... tanpa titik di akhir.",
      });
    }

    const trailingDotUrl = referencesText.match(/https?:\/\/\S+\.(?:\s|$)/gm);
    if (trailingDotUrl) {
      apaIssueCount += trailingDotUrl.length;
      pushIssue({
        category: "apa7",
        severity: "sedang",
        title: "Tanda titik di akhir URL/DOI",
        match: trailingDotUrl[0].trim(),
        suggestion: "APA Edisi ke-7 melarang titik di akhir tautan URL atau DOI.",
      });
    }
  }

  // 6. Citation sync check (basic surname matching)
  const inTextCitations = extractInTextCitations(bodyText);
  if (referencesText.trim() && inTextCitations.length > 0) {
    const refLower = referencesText.toLowerCase();
    for (const cite of inTextCitations) {
      const firstWord = cite.split(/[\s,&]/)[0].toLowerCase();
      if (firstWord.length > 2 && !refLower.includes(firstWord)) {
        apaIssueCount++;
        pushIssue({
          category: "sinkronisasi",
          severity: "tinggi",
          title: "Sitasi dalam teks tidak ditemukan di Daftar Pustaka",
          match: `(${cite})`,
          suggestion: "Tambahkan entri lengkapnya di Daftar Pustaka atau hapus kutipan jika belum terverifikasi.",
        });
      }
    }
  }

  // 7. Mixed dkk. and et al.
  const hasDkk = /\bdkk\./i.test(bodyText);
  const hasEtAl = /\bet al\./i.test(bodyText);
  if (hasDkk && hasEtAl) {
    apaIssueCount++;
    pushIssue({
      category: "apa7",
      severity: "sedang",
      title: "Ketidakkonsistenan 'dkk.' dan 'et al.'",
      match: "dkk. & et al.",
      suggestion: "Pilih satu gaya secara konsisten sejak kutipan pertama (UT berbahasa Indonesia lazim menggunakan 'dkk.').",
    });
  }

  return {
    wordCount: countWords(bodyText),
    paragraphCount: paragraphs.length,
    inTextCitations,
    placeholderCount: placeholders.length,
    clicheCount,
    apaIssueCount,
    blacklistedCount,
    issues,
  };
}
