import express, { Request, Response } from "express";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === "production";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

const MODEL_NAME = "gemini-helium";

const BLACKLIST_DOMAINS = [
  "blogspot.",
  "wordpress.",
  "wikipedia.org",
  "brainly.",
  "scribd.com",
  "coursehero.com",
  "academia.edu",
  "quora.com",
  "kaskus.co.id",
  "kompasiana.com",
  "wattpad.com",
  "tiktok.com",
  "instagram.com",
  "facebook.com",
  "twitter.com",
  "x.com",
  "youtube.com",
];

function isBlacklistedUrl(url: string): boolean {
  const lower = url.toLowerCase();
  return BLACKLIST_DOMAINS.some((domain) => lower.includes(domain));
}

function getApiErrorMessage(err: unknown): { status: number; message: string } {
  const message =
    err instanceof Error ? err.message : "Terjadi kesalahan pada layanan AI.";
  const lower = message.toLowerCase();

  if (
    lower.includes("api_key_invalid") ||
    lower.includes("api key not valid") ||
    lower.includes("permission_denied") ||
    lower.includes("403")
  ) {
    return {
      status: 403,
      message:
        "Kunci API Gemini tidak valid atau belum memiliki izin. Periksa pengaturan di panel Settings > Secrets.",
    };
  }
  if (lower.includes("resource_exhausted") || lower.includes("429")) {
    return {
      status: 429,
      message:
        "Batas kuota API Gemini sedang tercapai. Tunggu sejenak lalu coba kembali, atau periksa tier kunci API di Settings > Secrets.",
    };
  }
  if (!process.env.GEMINI_API_KEY) {
    return {
      status: 500,
      message:
        "GEMINI_API_KEY belum terkonfigurasi di server. Atur melalui panel Settings > Secrets.",
    };
  }
  return {
    status: 500,
    message: `Gagal memproses permintaan AI: ${message}`,
  };
}

const UT_ACADEMIC_SYSTEM_INSTRUCTION = `Anda adalah akademisi dan editor senior Universitas Terbuka (UT) yang menyusun dan menyunting makalah, Tugas Tutorial (TT/Tuton), serta artikel Karya Ilmiah (Karil) berdasarkan Lampiran Peraturan Rektor UT Nomor 202 Tahun 2022 dan konvensi APA Edisi ke-7 yang ketat.

PRINSIP UTAMA (WAJIB DIPATUHI TANPA PENGECUALIAN):

1. PENALARAN KRITIS MANUSIAWI
- Setiap sub-bahasan di BAB II harus membangun alur argumen berlapis: Klaim (posisi/temuan utama) -> Bukti (data konkret, regulasi, kasus Indonesia, rujukan BMP UT, atau temuan jurnal nasional) -> Penalaran penulis (analisis mengapa bukti tersebut penting, keterbatasan teori saat diterapkan di lapangan, dan ketegangan antar-perspektif).
- Hindari netralitas pasif dan penumpukan definisi berurutan. Jangan menghabiskan paragraf panjang hanya menyalin pengertian dari beberapa ahli tanpa sintesis kritis.
- Variasikan panjang dan ritme kalimat. Campurkan kalimat pendek yang tegas dengan kalimat majemuk bertingkat yang runtut.
- Gunakan bahasa Indonesia akademik yang natural sesuai EYD V dan KBBI.
- Di BAB II Pembahasan, tulis dalam bentuk paragraf naratif yang kohesif dan utuh — hindari tumpukan bullet points pendek untuk menggantikan analisis esai.

2. LARANGAN KERAS KLISE AI & KOSA KATA HIPERBOLIS
Jangan pernah menggunakan frasa atau kata berikut beserta turunannya:
- Pembuka usang: "Di era globalisasi yang semakin pesat", "Dalam era digital yang berkembang pesat", "Tidak dapat dipungkiri bahwa", "Seiring berjalannya waktu", "Di era/dunia yang serba cepat saat ini", "Penting untuk dicatat bahwa", "Mari kita bedah lebih dalam".
- Penutup formulaik: "Sebagai kesimpulan, dapat disimpulkan bahwa", "Dengan demikian, secara keseluruhan dapat dikatakan bahwa", "Pada akhirnya", "Masa depan masih harus dilihat".
- Kata sifat/verba klise hiperbolis: krusial, fundamental, revolusioner, mengubah lanskap secara drastis, lanskap, menyelami, ekosistem (kecuali ekologi), paradigma (kecuali konteks filsafat ilmu spesifik), holistik, sinergi, memberdayakan secara klise, tidak terelakkan, sangat penting/vital tanpa bukti terukur, memanfaatkan secara berlebihan, menggarisbawahi, bernuansa, multifaset, pedang bermata dua, bukti nyata dari, mercusuar, permadani.
- Pola kontras mekanis berulang: "Ini bukan sekadar X, melainkan Y", "Bukan hanya A, tetapi juga B".
- Awalan paragraf seragam berurutan: "Pertama, ... Kedua, ... Selain itu, ... Lebih lanjut, ... Oleh karena itu, ...". Bangun transisi alami lewat tautan gagasan atau pengulangan istilah kunci.

3. ANTI-HALUSINASI REFERENSI (INTEGRITAS ILMIAH UT)
- DILARANG KERAS mengarang nama penulis, tahun terbit, nomor halaman, DOI, volume/nomor jurnal, atau judul Buku Materi Pokok (BMP) UT.
- Anda HANYA boleh mengutip sumber spesifik (penulis, tahun, judul, penerbit, DOI) yang secara eksplisit diberikan oleh pengguna di daftar REFERENSI TERVERIFIKASI.
- Apabila pengguna belum menyediakan cukup referensi BMP UT atau jurnal nasional 5 tahun terakhir untuk mendukung suatu argumen, WAJIB gunakan penanda kosong eksplisit persis dalam format ini:
  - Untuk BMP UT: [Lengkapi Sumber Asli: Nama Penulis, Tahun, Judul BMP Kode-MK, Universitas Terbuka]
  - Untuk jurnal nasional: [Lengkapi Sumber Asli: Nama Penulis, Tahun (5 tahun terakhir), Judul Artikel, Nama Jurnal Terakreditasi, Vol(No), hlm., DOI]
  - Untuk data/regulasi spesifik yang tidak diberikan: [Lengkapi Sumber Asli: Nomor Regulasi/Laporan BPS, Tahun]
- DILARANG mengutip sumber daftar hitam: Blogspot, WordPress anonim, Wikipedia, Brainly, Scribd/CourseHero tanpa penerbit resmi, media sosial, atau opini tanpa peer-review.

4. FORMAT APA EDISI KE-7 & GAYA SELINGKUNG UT
- Sitasi dalam teks:
  - 1 penulis: (Nama Belakang, Tahun) atau Nama Belakang (Tahun).
  - 2 penulis: (Penulis1 & Penulis2, Tahun) dalam kurung; Penulis1 dan Penulis2 (Tahun) dalam narasi.
  - 3 atau lebih penulis: ikuti preferensi citationStyle pengguna ("dkk." untuk Indonesia konsisten atau "et al.").
  - Kutipan langsung wajib menyertakan nomor halaman: (Nama Belakang, Tahun, hlm. X).
- Daftar Pustaka:
  - Sinkron 100% dengan kutipan dalam teks (hanya cantumkan sumber yang benar-benar dikutip di teks; jangan memasukkan referensi tambahan yang tidak dikutip).
  - Urut alfabetis berdasarkan nama belakang penulis pertama.
  - Format Sentence case untuk judul buku, modul BMP, dan artikel jurnal (kapital hanya pada kata pertama judul, kata pertama setelah titik dua, dan kata benda khusus/singkatan resmi).
  - HAPUS nama kota penerbit pada buku dan BMP (sesuai APA Edisi ke-7). Contoh benar: Penulis, A. A. (2022). Judul modul BMP: Subjudul (Edisi ke-2). Penerbit Universitas Terbuka.
  - Format jurnal: Penulis, A. A., & Penulis, B. B. (Tahun). Judul artikel dalam sentence case. Nama Jurnal dalam Title Case, Volume(Nomor), halaman-halaman. https://doi.org/xxxxx (tanpa label "DOI:" dan tanpa titik akhir setelah URL/DOI).
  - Format regulasi pemerintah: Nama Lembaga/Undang-Undang. (Tahun). Nomor dan judul resmi regulasi. Penerbit/Lembaga.

5. KELUARAN JSON TERSTRUKTUR
- Jangan sertakan komentar pembuka, penutup, atau markdown fence di luar JSON.
- Teks isi setiap paragraf adalah prosa murni (tanpa tanda "#" atau "**"). Untuk penekanan miring judul buku/istilah asing di dalam paragraf bila diperlukan, gunakan *teks* (satu bintang).`;

interface ReferenceInput {
  id: string;
  type: "bmp" | "journal" | "book" | "regulation";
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
}

interface GeneratePaperBody {
  docType: "makalah" | "tuton" | "karil";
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
  depth: "ringkas" | "standar" | "mendalam";
  citationStyle: "dkk" | "et al";
  caseContext: string;
  references: ReferenceInput[];
}

function formatReferencesPrompt(references: ReferenceInput[]): string {
  if (!references || references.length === 0) {
    return "BELUM ADA REFERENSI TERVERIFIKASI DARI PENGGUNA. Anda WAJIB menggunakan penanda kosong eksplisit [Lengkapi Sumber Asli: ...] untuk setiap klaim yang membutuhkan rujukan BMP UT, jurnal nasional terbaru (5 tahun terakhir), atau regulasi/data resmi. JANGAN mengarang satu pun nama penulis, tahun, judul, volume, halaman, atau DOI!";
  }

  return references
    .map((ref, idx) => {
      const parts = [
        `${idx + 1}. [${ref.type.toUpperCase()}]`,
        `Penulis: ${ref.authors || "(belum diisi)"}`,
        `Tahun: ${ref.year || "(belum diisi)"}`,
        `Judul: ${ref.title || "(belum diisi)"}`,
        ref.courseCode ? `Kode MK: ${ref.courseCode}` : "",
        ref.source ? `Jurnal/Penerbit/Sumber: ${ref.source}` : "",
        ref.edition ? `Edisi: ${ref.edition}` : "",
        ref.volume ? `Volume: ${ref.volume}` : "",
        ref.issue ? `Nomor: ${ref.issue}` : "",
        ref.pages ? `Halaman: ${ref.pages}` : "",
        ref.doiOrUrl ? `DOI/URL: ${ref.doiOrUrl}` : "",
        ref.notes ? `Catatan/Temuan Utama: ${ref.notes}` : "",
      ].filter(Boolean);
      return parts.join(" | ");
    })
    .join("\n");
}

function extractCitationsFromSteps(steps: unknown): Array<{ url: string; title: string }> {
  const seen = new Set<string>();
  const results: Array<{ url: string; title: string }> = [];
  if (!Array.isArray(steps)) return results;

  for (const step of steps) {
    if (
      step &&
      typeof step === "object" &&
      (step as { type?: string }).type === "model_output"
    ) {
      const content = (step as { content?: unknown }).content;
      if (!Array.isArray(content)) continue;
      for (const block of content) {
        if (
          block &&
          typeof block === "object" &&
          (block as { type?: string }).type === "text"
        ) {
          const annotations = (block as { annotations?: unknown }).annotations;
          if (!Array.isArray(annotations)) continue;
          for (const ann of annotations) {
            if (
              ann &&
              typeof ann === "object" &&
              (ann as { type?: string }).type === "url_citation"
            ) {
              const url = String((ann as { url?: string }).url || "").trim();
              const title = String((ann as { title?: string }).title || "").trim();
              if (!url || seen.has(url) || isBlacklistedUrl(url)) continue;
              seen.add(url);
              results.push({ url, title: title || url });
            }
          }
        }
      }
    }
  }
  return results;
}

function safeParseJson<T>(rawText: string): T {
  const trimmed = rawText.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = fencedMatch ? fencedMatch[1].trim() : trimmed;
  return JSON.parse(candidate) as T;
}

const app = express();
app.use(express.json({ limit: "2mb" }));

// Health check
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// 1. Generate full structured UT paper
app.post("/api/paper/generate", async (req: Request, res: Response) => {
  try {
    const body = req.body as Partial<GeneratePaperBody>;
    const title = (body.title || "").trim();
    const topicPrompt = (body.topicPrompt || "").trim();

    if (!title && !topicPrompt) {
      res.status(400).json({
        error: "Masukkan judul makalah atau instruksi soal tugas terlebih dahulu.",
      });
      return;
    }

    const docType = body.docType || "makalah";
    const depth = body.depth || "standar";
    const citationStyle = body.citationStyle === "et al" ? "et al." : "dkk.";
    const depthSpec =
      depth === "ringkas"
        ? "Target panjang ~1.000-1.350 kata. Latar belakang 2-3 paragraf padat, 2 rumusan masalah tajam, BAB II 2 subbab analitis (masing-masing 2-3 paragraf kritis), penutup ringkas dan operasional."
        : depth === "mendalam"
          ? "Target panjang ~2.600-3.400 kata. Latar belakang 4-5 paragraf berbasis data/fenomena, 3-4 rumusan masalah mendalam, BAB II 3-4 subbab analitis mendalam (masing-masing 3-5 paragraf kritis berlapis klaim-bukti-penalaran), penutup komprehensif dan operasional."
          : "Target panjang ~1.700-2.300 kata. Latar belakang 3-4 paragraf berbasis fenomena lapangan Indonesia, 2-3 rumusan masalah analitis, BAB II 2-3 subbab mendalam (masing-masing 3-4 paragraf kritis berlapis), penutup ringkas dan operasional.";

    const docLabel =
      docType === "karil"
        ? "Artikel Karya Ilmiah (Karil) Universitas Terbuka"
        : docType === "tuton"
          ? "Tugas Tutorial (TT/Tuton) Universitas Terbuka"
          : "Makalah Akademik Universitas Terbuka";

    const currentYear = Number(body.year) || new Date().getFullYear();
    const minJournalYear = currentYear - 5;

    const userPrompt = `Susun naskah lengkap ${docLabel} dalam format JSON sesuai skema berikut.

DATA TUGAS & IDENTITAS:
- Jenis Dokumen: ${docLabel}
- Judul / Fokus: ${title || "(Buat judul akademik spesifik, ringkas, dan memuat variabel utama berdasarkan soal di bawah)"}
- Soal / Instruksi Tugas / Topik: ${topicPrompt || title}
- Kode & Nama Mata Kuliah: ${body.courseCode || "[Kode MK]"} - ${body.courseName || "[Nama Mata Kuliah]"}
- Konteks Kasus / Fokus Lapangan Indonesia: ${body.caseContext || "Gunakan konteks kebijakan, layanan publik, pendidikan, hukum, atau praktik organisasi nyata di Indonesia yang relevan dengan topik."}
- Gaya Sitasi >= 3 Penulis: Gunakan "${citationStyle}" secara konsisten sejak kutipan pertama.
- Rentang Tahun Jurnal Terbaru: ${minJournalYear}-${currentYear}.
- Kata Pengantar: ${body.includePreface ? "Sertakan (ringkas, natural, tidak klise, 2-3 paragraf)." : "Kosongkan array preface."}
- Subbab Tinjauan Pustaka Terpisah di BAB II: ${body.separateLitReview ? "Sertakan 1 subbab awal '2.1 Tinjauan Pustaka dan Kerangka Konsep' yang mendialogkan teori BMP UT dengan studi empiris terbaru (bukan menumpuk definisi!)." : "Langsung integrasikan teori ke dalam subbab pembahasan tiap rumusan masalah."}
- Target Kedalaman: ${depthSpec}

DAFTAR REFERENSI TERVERIFIKASI DARI PENGGUNA:
${formatReferencesPrompt(body.references || [])}

ATURAN STRUKTUR JSON:
1. "title": judul spesifik dan akademik (bukan judul terlalu umum).
2. "abstract": hanya diisi jika jenis dokumen adalah "karil" (150-220 kata bahasa Indonesia, ringkas, langsung ke masalah-analisis-simpulan), jika bukan karil boleh string kosong "".
3. "keywords": array 3-5 kata kunci (khusus karil; boleh [] jika bukan karil).
4. "preface": array string paragraf Kata Pengantar (kosong [] jika tidak diminta).
5. "introduction":
   - "background": array string paragraf Latar Belakang. WAJIB mulai langsung dari fenomena lapangan, data konkret, atau ketimpangan teori-praktik di Indonesia! Jangan pernah mulai dengan "Di era globalisasi...".
   - "problemFormulation": array string pertanyaan analitis ("Bagaimana...", "Mengapa...", "Sejauh mana...").
   - "objectives": array string tujuan penulisan (sejalan satu-ke-satu dengan rumusan masalah).
6. "discussionSections": array objek subbab BAB II (misal 2.1, 2.2, 2.3). Tiap objek berisi:
   - "heading": judul subbab bernomor (contoh: "2.1 Dialog Konseptual BMP UT dan Realitas Implementasi")
   - "paragraphs": array string paragraf naratif kohesif (BUKAN bullet points!). Setiap paragraf menerapkan alur Klaim - Bukti - Penalaran.
7. "conclusion":
   - "summary": array string paragraf Kesimpulan/Simpulan yang menjawab langsung setiap rumusan masalah tanpa membuka data atau istilah baru.
   - "recommendations": array string saran konkret dan operasional (siapa melakukan apa, mengapa penting, dan mekanisme evaluasinya).
8. "references": array string entri Daftar Pustaka format APA Edisi ke-7 (sudah diurutkan alfabetis, tanpa kota penerbit pada buku/BMP, sentence case untuk judul buku/artikel, Title Case miring *Nama Jurnal* untuk jurnal, DOI berupa https://doi.org/... tanpa titik akhir). HANYA cantumkan referensi yang BENAR-BENAR dikutip di dalam teks! Jika Anda menggunakan penanda [Lengkapi Sumber Asli: ...], masukkan juga ringkasan penandanya atau jangan mengarang sumber fiktif.
9. "editorNotes": array string singkat (maks 4 poin) yang memberi tahu mahasiswa hal konkret yang masih perlu dilengkapi (misalnya tautan BMP UT asli, angka BPS terbaru, atau validasi DOI) sebelum dikirim ke Tuton/Karil.`;

    const responseSchema = {
      type: "object",
      properties: {
        title: { type: "string" },
        abstract: { type: "string" },
        keywords: { type: "array", items: { type: "string" } },
        preface: { type: "array", items: { type: "string" } },
        introduction: {
          type: "object",
          properties: {
            background: { type: "array", items: { type: "string" } },
            problemFormulation: { type: "array", items: { type: "string" } },
            objectives: { type: "array", items: { type: "string" } },
          },
          required: ["background", "problemFormulation", "objectives"],
        },
        discussionSections: {
          type: "array",
          items: {
            type: "object",
            properties: {
              heading: { type: "string" },
              paragraphs: { type: "array", items: { type: "string" } },
            },
            required: ["heading", "paragraphs"],
          },
        },
        conclusion: {
          type: "object",
          properties: {
            summary: { type: "array", items: { type: "string" } },
            recommendations: { type: "array", items: { type: "string" } },
          },
          required: ["summary", "recommendations"],
        },
        references: { type: "array", items: { type: "string" } },
        editorNotes: { type: "array", items: { type: "string" } },
      },
      required: [
        "title",
        "abstract",
        "keywords",
        "preface",
        "introduction",
        "discussionSections",
        "conclusion",
        "references",
        "editorNotes",
      ],
    };

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: userPrompt,
      system_instruction: UT_ACADEMIC_SYSTEM_INSTRUCTION,
      generation_config: {
        thinking_level: depth === "mendalam" ? "high" : "medium",
      },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: responseSchema,
      },
      store: false,
    });

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      res.status(502).json({ error: "Model tidak mengembalikan naskah. Silakan coba lagi." });
      return;
    }

    const parsed = safeParseJson(outputText);
    res.json({ paper: parsed });
  } catch (err) {
    console.error("Error generating paper:", err);
    const { status, message } = getApiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 2. Revise single paragraph or section critically
app.post("/api/paper/revise-section", async (req: Request, res: Response) => {
  try {
    const {
      heading,
      paragraphs,
      instruction,
      citationStyle,
      references,
    } = req.body as {
      heading?: string;
      paragraphs?: string[];
      instruction?: string;
      citationStyle?: "dkk" | "et al";
      references?: ReferenceInput[];
    };

    if (!paragraphs || paragraphs.length === 0) {
      res.status(400).json({ error: "Paragraf yang akan direvisi tidak boleh kosong." });
      return;
    }

    const prompt = `Revisi paragraf akademik berikut agar lebih tajam secara kritis, natural seperti tulisan mahasiswa/peneliti manusia, bebas seluruh frasa klise AI, mematuhi EYD V & KBBI, dan tetap jujur terhadap sitasi (DILARANG mengarang sumber baru).

SUBBAB: ${heading || "Bagian Naskah"}
INSTRUKSI REVISI TAMBAHAN: ${instruction || "Pertajam alur Klaim-Bukti-Penalaran, hapus klise AI dan kata hiperbolis, variasikan panjang kalimat, dan pastikan transisi antarparagraf mengalir alami."}
GAYA SITASI >= 3 PENULIS: "${citationStyle === "et al" ? "et al." : "dkk."}"

REFERENSI TERVERIFIKASI YANG BOLEH DIKUTIP:
${formatReferencesPrompt(references || [])}

TEKS SAAT INI:
${paragraphs.map((p, i) => `[P${i + 1}] ${p}`).join("\n\n")}

Kembalikan JSON dengan properti:
- "paragraphs": array string paragraf hasil revisi (pertahankan kedalaman minimal setara atau lebih tajam).
- "changesSummary": array string ringkas (maks 3 poin) menjelaskan perbaikan yang dilakukan.`;

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction: UT_ACADEMIC_SYSTEM_INSTRUCTION,
      generation_config: { thinking_level: "medium" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            paragraphs: { type: "array", items: { type: "string" } },
            changesSummary: { type: "array", items: { type: "string" } },
          },
          required: ["paragraphs", "changesSummary"],
        },
      },
      store: false,
    });

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      res.status(502).json({ error: "Tidak ada hasil revisi yang dikembalikan." });
      return;
    }

    const parsed = safeParseJson(outputText);
    res.json(parsed);
  } catch (err) {
    console.error("Error revising section:", err);
    const { status, message } = getApiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 3. Full text revision, anti-patchwriting paraphrase, & APA 7 repair
app.post("/api/paper/humanize", async (req: Request, res: Response) => {
  try {
    const { draftText, mode, citationStyle } = req.body as {
      draftText?: string;
      mode?: "humanize" | "paraphrase" | "apa7";
      citationStyle?: "dkk" | "et al";
    };

    if (!draftText || !draftText.trim()) {
      res.status(400).json({ error: "Tempel teks atau draf makalah terlebih dahulu." });
      return;
    }

    const modeDesc =
      mode === "paraphrase"
        ? "Lakukan parafrase akademik natural (anti-patchwriting): tangkap gagasan inti tiap kalimat lalu tulis ulang dari nol dengan struktur kalimat baru dan sintesis yang lebih runtut. Pertahankan istilah teknis baku, nama teori, angka resmi, dan sitasi asli tanpa mengubah makna."
        : mode === "apa7"
          ? "Rapikan semua sitasi dalam teks dan entri Daftar Pustaka agar patuh 100% pada APA Edisi ke-7 ala Universitas Terbuka: hapus kota penerbit pada buku/BMP, gunakan sentence case pada judul buku/artikel, format DOI sebagai https://doi.org/... tanpa titik akhir, konsistenkan '&' (dalam kurung) vs 'dan' (naratif), serta urutkan Daftar Pustaka secara alfabetis. Tandai jika ada sitasi yang tidak sinkron atau info tahun/volume yang kurang dengan [Lengkapi: ...]."
          : "Tulis ulang draf ini agar terdengar kritis, manusiawi, tegas, dan bebas seluruh klise AI (hapus pembuka/penutup usang, kata hiperbolis, pola mekanis 'bukan sekadar X melainkan Y', dan awalan paragraf seragam). Perkuat alur Klaim-Bukti-Penalaran tanpa mengarang sumber atau angka baru.";

    const prompt = `TUGAS: ${modeDesc}
GAYA SITASI >= 3 PENULIS: "${citationStyle === "et al" ? "et al." : "dkk."}"

NASKAH ASLI:
${draftText}

Kembalikan objek JSON berisi:
- "revisedText": string teks lengkap hasil revisi/parafrase/perapian APA 7 (gunakan \\n\\n antarparagraf).
- "notes": array string (maks 5 poin) berisi catatan audit utama, perbaikan kritis, atau bagian yang perlu verifikasi sumber asli.`;

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      system_instruction: UT_ACADEMIC_SYSTEM_INSTRUCTION,
      generation_config: { thinking_level: "medium" },
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: {
          type: "object",
          properties: {
            revisedText: { type: "string" },
            notes: { type: "array", items: { type: "string" } },
          },
          required: ["revisedText", "notes"],
        },
      },
      store: false,
    });

    const outputText = interaction.output_text?.trim();
    if (!outputText) {
      res.status(502).json({ error: "Tidak ada hasil revisi yang dikembalikan." });
      return;
    }

    const parsed = safeParseJson(outputText);
    res.json(parsed);
  } catch (err) {
    console.error("Error humanizing draft:", err);
    const { status, message } = getApiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// 4. Search verified references using Google Search Grounding
app.post("/api/references/search", async (req: Request, res: Response) => {
  try {
    const { query, sourceType, minYear, courseCode } = req.body as {
      query?: string;
      sourceType?: "all" | "journal" | "bmp" | "regulation";
      minYear?: number;
      courseCode?: string;
    };

    const trimmedQuery = (query || "").trim();
    if (!trimmedQuery) {
      res.status(400).json({ error: "Masukkan kata kunci topik atau kode mata kuliah UT." });
      return;
    }

    const currentYear = new Date().getFullYear();
    const yearFloor = minYear && minYear >= 1990 ? minYear : currentYear - 5;

    const focusDesc =
      sourceType === "bmp"
        ? `Utamakan Buku Materi Pokok (BMP) / Modul Universitas Terbuka resmi (pustaka.ut.ac.id / repository.ut.ac.id) ${courseCode ? `untuk kode mata kuliah ${courseCode}` : ""}.`
        : sourceType === "regulation"
          ? `Utamakan regulasi resmi pemerintah Indonesia (peraturan.bpk.go.id, jdih, kemdikbud.go.id, bps.go.id) terkait topik.`
          : sourceType === "journal"
            ? `Utamakan artikel jurnal ilmiah nasional terakreditasi SINTA/Garuda/DOI terbitan tahun ${yearFloor}-${currentYear} (ejournal, ojs, garuda.kemdikbud.go.id, scholar, doi.org).`
            : `Gabungkan sumber resmi: Buku Materi Pokok (BMP) UT (pustaka.ut.ac.id), artikel jurnal nasional terakreditasi SINTA/DOI tahun ${yearFloor}-${currentYear}, dan regulasi/data resmi pemerintah.`;

    const prompt = `Cari referensi akademik ASLI dan TERVERIFIKASI dari hasil pencarian web untuk topik: "${trimmedQuery}"${courseCode ? ` (Kode MK UT: ${courseCode})` : ""}.

${focusDesc}

ATURAN KETAT:
- DILARANG mencantumkan blog pribadi (Blogspot/WordPress), Wikipedia, Brainly, Scribd, CourseHero, Kompasiana, Quora, atau media sosial.
- HANYA laporkan sumber yang benar-benar ditemukan pada hasil pencarian web beserta judul, penulis, tahun, penerbit/jurnal, volume/nomor/halaman (jika ada di hasil pencarian), dan URL/DOI aslinya.
- Jika suatu informasi (misalnya nomor halaman atau nama penulis lengkap) tidak tercantum jelas di hasil pencarian, tulis string kosong "" — JANGAN menebak atau mengarang!

Kembalikan HANYA blok JSON valid (tanpa teks tambahan di luar JSON) dengan struktur:
{
  "items": [
    {
      "type": "bmp" | "journal" | "book" | "regulation",
      "authors": "Format APA misal Santoso, B., & Wijaya, R.",
      "year": "2024",
      "title": "Judul dalam sentence case",
      "source": "Nama Jurnal (Title Case) atau Penerbit Universitas Terbuka",
      "courseCode": "Kode MK jika BMP atau kosong",
      "edition": "Edisi ke-X jika ada atau kosong",
      "volume": "vol jika ada atau kosong",
      "issue": "no jika ada atau kosong",
      "pages": "hlm-hlm jika ada atau kosong",
      "doiOrUrl": "https://doi.org/... atau URL resmi",
      "notes": "1 kalimat ringkasan relevansi temuan berdasarkan cuplikan pencarian"
    }
  ]
}`;

    const interaction = await ai.interactions.create({
      model: MODEL_NAME,
      input: prompt,
      tools: [{ type: "google_search" }],
      store: false,
    });

    const groundedSources = extractCitationsFromSteps(interaction.steps);
    const rawText = interaction.output_text?.trim() || "";

    let items: Array<Record<string, unknown>> = [];
    try {
      const parsed = safeParseJson<{ items?: Array<Record<string, unknown>> }>(rawText);
      if (Array.isArray(parsed.items)) {
        items = parsed.items.filter((item) => {
          const url = String(item.doiOrUrl || "");
          return !url || !isBlacklistedUrl(url);
        });
      }
    } catch {
      // Fallback: expose grounded web citations directly when output is narrative
      items = [];
    }

    res.json({
      items,
      groundedSources,
      rawSummary: items.length === 0 ? rawText : "",
    });
  } catch (err) {
    console.error("Error searching references:", err);
    const { status, message } = getApiErrorMessage(err);
    res.status(status).json({ error: message });
  }
});

// Serve frontend (Vite middleware in dev, static dist in prod)
async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.use((_req: Request, res: Response) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`NaskahUT server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
