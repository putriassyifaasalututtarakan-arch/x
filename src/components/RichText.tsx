import React from "react";

interface RichTextProps {
  text: string;
  highlightPlaceholders?: boolean;
}

/**
 * Safely renders academic prose with *italic* spans and highlights
 * explicit anti-hallucination markers like [Lengkapi Sumber Asli: ...]
 * without using dangerouslySetInnerHTML.
 */
export const RichText: React.FC<RichTextProps> = ({
  text,
  highlightPlaceholders = true,
}) => {
  if (!text) return null;

  const pattern = highlightPlaceholders
    ? /(\[Lengkapi[^\]]*\]|\*[^*]+\*)/g
    : /(\*[^*]+\*)/g;

  const parts = text.split(pattern);

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (highlightPlaceholders && /^\[Lengkapi[^\]]*\]$/i.test(part)) {
          return (
            <span
              key={idx}
              className="bg-[#FDF4E2] text-[#7D540B] border-b border-[#D8B467] px-1 rounded-xs font-sans text-[0.88em] not-italic"
              title="Penanda sumber asli — lengkapi dari BMP UT atau jurnal terakreditasi sebelum dikumpulkan"
            >
              {part}
            </span>
          );
        }
        if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
          return <em key={idx}>{part.slice(1, -1)}</em>;
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
};
