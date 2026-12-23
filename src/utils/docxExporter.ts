import {
  AlignmentType,
  Document,
  Footer,
  HeadingLevel,
  ImageRun,
  Packer,
  PageBreak,
  PageNumber,
  Paragraph,
  TextRun,
} from "docx";
import { GeneratedPaper, PaperFormState } from "../types";

const FONT_NAME = "Times New Roman";
const BODY_SIZE = 24; // 12pt (half-points)
const TITLE_SIZE = 28; // 14pt
const COVER_TITLE_SIZE = 30; // 15pt
const LINE_SPACING_1_5 = 360; // 1.5x line spacing
const FIRST_LINE_INDENT = 709; // ~1.25 cm in twips
const HANGING_INDENT = 720; // ~1.27 cm in twips

/** Parses *italic* markers and [Lengkapi...] highlights into docx TextRuns. */
function parseRichRuns(text: string, size = BODY_SIZE, bold = false): TextRun[] {
  const runs: TextRun[] = [];
  const tokenRegex = /(\*[^*]+\*)/g;
  const parts = text.split(tokenRegex);
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      runs.push(
        new TextRun({
          text: part.slice(1, -1),
          italics: true,
          bold,
          font: FONT_NAME,
          size,
        })
      );
    } else {
      runs.push(
        new TextRun({
          text: part,
          bold,
          font: FONT_NAME,
          size,
        })
      );
    }
  }
  return runs;
}

function dataUrlToUint8Array(dataUrl: string): Uint8Array | null {
  try {
    const base64 = dataUrl.split(",")[1];
    if (!base64) return null;
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  } catch {
    return null;
  }
}

export async function exportPaperToDocx(
  form: PaperFormState,
  paper: GeneratedPaper
): Promise<void> {
  const docLabel =
    form.docType === "karil"
      ? "KARYA ILMIAH"
      : form.docType === "tuton"
        ? "TUGAS TUTORIAL"
        : "MAKALAH";

  const coverChildren: Paragraph[] = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: docLabel,
          bold: true,
          font: FONT_NAME,
          size: TITLE_SIZE,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 120, after: 360 },
      children: [
        new TextRun({
          text: paper.title.toUpperCase(),
          bold: true,
          font: FONT_NAME,
          size: COVER_TITLE_SIZE,
        }),
      ],
    }),
  ];

  if (form.courseCode || form.courseName) {
    coverChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 80 },
        children: [
          new TextRun({
            text: `Mata Kuliah: ${form.courseCode ? `${form.courseCode} – ` : ""}${form.courseName || "-"}`,
            font: FONT_NAME,
            size: BODY_SIZE,
          }),
        ],
      })
    );
  }

  if (form.tutorName.trim()) {
    coverChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 280 },
        children: [
          new TextRun({
            text: `Tutor Pengampu: ${form.tutorName.trim()}`,
            font: FONT_NAME,
            size: BODY_SIZE,
          }),
        ],
      })
    );
  }

  // Optional uploaded campus/UT logo
  if (form.coverLogoDataUrl) {
    const imgBytes = dataUrlToUint8Array(form.coverLogoDataUrl);
    if (imgBytes) {
      const mimeMatch = form.coverLogoDataUrl.match(/^data:image\/(png|jpeg|jpg|webp)/i);
      const imageType = mimeMatch && mimeMatch[1].toLowerCase().startsWith("jp") ? "jpg" : "png";
      coverChildren.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 420, after: 480 },
          children: [
            new ImageRun({
              data: imgBytes,
              type: imageType,
              transformation: {
                width: 145,
                height: 145,
              },
            }),
          ],
        })
      );
    }
  } else {
    coverChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { before: 640, after: 640 },
        children: [
          new TextRun({
            text: "UNIVERSITAS TERBUKA",
            bold: true,
            font: FONT_NAME,
            size: 26,
          }),
        ],
      })
    );
  }

  coverChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 240, after: 80 },
      children: [
        new TextRun({
          text: "Disusun oleh:",
          font: FONT_NAME,
          size: BODY_SIZE,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: form.studentName.trim() || "[Nama Lengkap Mahasiswa]",
          bold: true,
          font: FONT_NAME,
          size: BODY_SIZE,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 720 },
      children: [
        new TextRun({
          text: `NIM: ${form.studentNim.trim() || "[Nomor Induk Mahasiswa]"}`,
          font: FONT_NAME,
          size: BODY_SIZE,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: `PROGRAM STUDI ${form.studyProgram.toUpperCase()}`,
          bold: true,
          font: FONT_NAME,
          size: BODY_SIZE,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: form.faculty.toUpperCase(),
          bold: true,
          font: FONT_NAME,
          size: BODY_SIZE,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: "UNIVERSITAS TERBUKA",
          bold: true,
          font: FONT_NAME,
          size: BODY_SIZE,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 60 },
      children: [
        new TextRun({
          text: `UT ${form.upbjjCity.trim() || "DAERAH"}`.toUpperCase(),
          bold: true,
          font: FONT_NAME,
          size: BODY_SIZE,
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      children: [
        new TextRun({
          text: form.year || String(new Date().getFullYear()),
          bold: true,
          font: FONT_NAME,
          size: BODY_SIZE,
        }),
      ],
    })
  );

  // Content section children
  const bodyChildren: Paragraph[] = [];

  // Abstract (Karil)
  if (form.docType === "karil" && paper.abstract.trim()) {
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        heading: HeadingLevel.HEADING_1,
        spacing: { before: 120, after: 200 },
        children: [
          new TextRun({ text: "ABSTRAK", bold: true, font: FONT_NAME, size: TITLE_SIZE }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { line: 276, after: 140 },
        children: parseRichRuns(paper.abstract.trim()),
      })
    );
    if (paper.keywords.length > 0) {
      bodyChildren.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          spacing: { after: 260 },
          children: [
            new TextRun({ text: "Kata kunci: ", bold: true, italics: true, font: FONT_NAME, size: BODY_SIZE }),
            new TextRun({ text: paper.keywords.join("; "), italics: true, font: FONT_NAME, size: BODY_SIZE }),
          ],
        })
      );
    }
    bodyChildren.push(new Paragraph({ children: [new PageBreak()] }));
  }

  // Preface
  if (form.includePreface && paper.preface.length > 0) {
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 240 },
        children: [
          new TextRun({ text: "KATA PENGANTAR", bold: true, font: FONT_NAME, size: TITLE_SIZE }),
        ],
      })
    );
    for (const para of paper.preface) {
      bodyChildren.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { firstLine: FIRST_LINE_INDENT },
          spacing: { line: LINE_SPACING_1_5, after: 140 },
          children: parseRichRuns(para),
        })
      );
    }
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 360, after: 60 },
        children: [
          new TextRun({
            text: `${form.upbjjCity.trim() || "Kota"}, ${form.year}`,
            font: FONT_NAME,
            size: BODY_SIZE,
          }),
        ],
      }),
      new Paragraph({
        alignment: AlignmentType.RIGHT,
        spacing: { before: 360 },
        children: [
          new TextRun({
            text: form.studentName.trim() || "Penulis",
            font: FONT_NAME,
            size: BODY_SIZE,
          }),
        ],
      }),
      new Paragraph({ children: [new PageBreak()] })
    );
  }

  // Table of Contents (simple static summary synced with sections)
  if (form.includeToc) {
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        heading: HeadingLevel.HEADING_1,
        spacing: { after: 240 },
        children: [
          new TextRun({ text: "DAFTAR ISI", bold: true, font: FONT_NAME, size: TITLE_SIZE }),
        ],
      })
    );
    const tocLines = [
      "HALAMAN JUDUL",
      ...(form.includePreface && paper.preface.length > 0 ? ["KATA PENGANTAR"] : []),
      "DAFTAR ISI",
      "BAB I PENDAHULUAN",
      "   1.1 Latar Belakang",
      "   1.2 Rumusan Masalah",
      "   1.3 Tujuan Penulisan",
      "BAB II PEMBAHASAN",
      ...paper.discussionSections.map((s) => `   ${s.heading}`),
      "BAB III PENUTUP",
      "   3.1 Kesimpulan",
      "   3.2 Saran",
      "DAFTAR PUSTAKA",
    ];
    for (const line of tocLines) {
      const isMajor = !line.startsWith("   ");
      bodyChildren.push(
        new Paragraph({
          spacing: { line: LINE_SPACING_1_5, after: 40 },
          children: [
            new TextRun({
              text: line,
              bold: isMajor,
              font: FONT_NAME,
              size: BODY_SIZE,
            }),
          ],
        })
      );
    }
    bodyChildren.push(
      new Paragraph({
        spacing: { before: 200 },
        children: [
          new TextRun({
            text: "Catatan: Perbarui nomor halaman menggunakan fitur References > Table of Contents di Microsoft Word bila diperlukan.",
            italics: true,
            font: FONT_NAME,
            size: 20,
          }),
        ],
      }),
      new Paragraph({ children: [new PageBreak()] })
    );
  }

  // BAB I
  bodyChildren.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 60 },
      children: [new TextRun({ text: "BAB I", bold: true, font: FONT_NAME, size: TITLE_SIZE })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [new TextRun({ text: "PENDAHULUAN", bold: true, font: FONT_NAME, size: TITLE_SIZE })],
    }),
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 120, after: 120 },
      children: [new TextRun({ text: "1.1 Latar Belakang", bold: true, font: FONT_NAME, size: BODY_SIZE })],
    })
  );

  for (const para of paper.introduction.background) {
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: FIRST_LINE_INDENT },
        spacing: { line: LINE_SPACING_1_5, after: 120 },
        children: parseRichRuns(para),
      })
    );
  }

  bodyChildren.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 200, after: 120 },
      children: [new TextRun({ text: "1.2 Rumusan Masalah", bold: true, font: FONT_NAME, size: BODY_SIZE })],
    })
  );
  paper.introduction.problemFormulation.forEach((q, idx) => {
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { left: 400, hanging: 240 },
        spacing: { line: LINE_SPACING_1_5, after: 80 },
        children: parseRichRuns(`${idx + 1}. ${q}`),
      })
    );
  });

  bodyChildren.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 200, after: 120 },
      children: [new TextRun({ text: "1.3 Tujuan Penulisan", bold: true, font: FONT_NAME, size: BODY_SIZE })],
    })
  );
  paper.introduction.objectives.forEach((obj, idx) => {
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { left: 400, hanging: 240 },
        spacing: { line: LINE_SPACING_1_5, after: 80 },
        children: parseRichRuns(`${idx + 1}. ${obj}`),
      })
    );
  });

  // BAB II
  bodyChildren.push(
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 60 },
      children: [new TextRun({ text: "BAB II", bold: true, font: FONT_NAME, size: TITLE_SIZE })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [new TextRun({ text: "PEMBAHASAN", bold: true, font: FONT_NAME, size: TITLE_SIZE })],
    })
  );

  for (const sec of paper.discussionSections) {
    bodyChildren.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 200, after: 120 },
        children: [new TextRun({ text: sec.heading, bold: true, font: FONT_NAME, size: BODY_SIZE })],
      })
    );
    for (const para of sec.paragraphs) {
      bodyChildren.push(
        new Paragraph({
          alignment: AlignmentType.JUSTIFIED,
          indent: { firstLine: FIRST_LINE_INDENT },
          spacing: { line: LINE_SPACING_1_5, after: 120 },
          children: parseRichRuns(para),
        })
      );
    }
  }

  // BAB III
  bodyChildren.push(
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 60 },
      children: [new TextRun({ text: "BAB III", bold: true, font: FONT_NAME, size: TITLE_SIZE })],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 240 },
      children: [new TextRun({ text: "PENUTUP", bold: true, font: FONT_NAME, size: TITLE_SIZE })],
    }),
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 120, after: 120 },
      children: [new TextRun({ text: "3.1 Kesimpulan", bold: true, font: FONT_NAME, size: BODY_SIZE })],
    })
  );

  for (const para of paper.conclusion.summary) {
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { firstLine: FIRST_LINE_INDENT },
        spacing: { line: LINE_SPACING_1_5, after: 120 },
        children: parseRichRuns(para),
      })
    );
  }

  bodyChildren.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 200, after: 120 },
      children: [new TextRun({ text: "3.2 Saran", bold: true, font: FONT_NAME, size: BODY_SIZE })],
    })
  );
  paper.conclusion.recommendations.forEach((rec, idx) => {
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        indent: { left: 400, hanging: 240 },
        spacing: { line: LINE_SPACING_1_5, after: 80 },
        children: parseRichRuns(`${idx + 1}. ${rec}`),
      })
    );
  });

  // Daftar Pustaka (APA 7 hanging indent 1.27 cm)
  bodyChildren.push(
    new Paragraph({ children: [new PageBreak()] }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      heading: HeadingLevel.HEADING_1,
      spacing: { after: 240 },
      children: [new TextRun({ text: "DAFTAR PUSTAKA", bold: true, font: FONT_NAME, size: TITLE_SIZE })],
    })
  );

  for (const refLine of paper.references) {
    bodyChildren.push(
      new Paragraph({
        alignment: AlignmentType.LEFT,
        indent: { left: HANGING_INDENT, hanging: HANGING_INDENT },
        spacing: { line: LINE_SPACING_1_5, after: 120 },
        children: parseRichRuns(refLine),
      })
    );
  }

  // A4 margins in twips (1 cm = 567 twips): top 2.5cm, right 2.5cm, bottom 2.5cm, left 3cm
  const a4Margins = {
    top: 1417,
    right: 1417,
    bottom: 1417,
    left: 1701,
  };

  const doc = new Document({
    styles: {
      default: {
        document: {
          run: {
            font: FONT_NAME,
            size: BODY_SIZE,
            color: "000000",
          },
        },
      },
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 }, // A4
            margin: a4Margins,
          },
        },
        children: coverChildren,
      },
      {
        properties: {
          page: {
            size: { width: 11906, height: 16838 },
            margin: a4Margins,
            pageNumbers: { start: 1 },
          },
        },
        footers: {
          default: new Footer({
            children: [
              new Paragraph({
                alignment: AlignmentType.CENTER,
                children: [
                  new TextRun({
                    children: [PageNumber.CURRENT],
                    font: FONT_NAME,
                    size: 20,
                  }),
                ],
              }),
            ],
          }),
        },
        children: bodyChildren,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  const safeSlug = paper.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 48);
  const fileName = `${form.docType.toUpperCase()}_${form.courseCode || "UT"}_${safeSlug || "naskah"}.docx`;

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
