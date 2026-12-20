"use client";
import type { ChatKnowledgeMediaItem } from "@/types/chat";

interface Props {
  ragUsed?: boolean;
  sources?: ChatKnowledgeMediaItem[];
  excerpts?: Array<{ text: string; score: number }>;
  accent: string;
}

export function RagSourcesUnderMessage({ ragUsed, sources, accent }: Props) {
  if (!ragUsed || !sources?.length) return null;
  const pdfs = sources.filter(s => s.kind === "pdf");
  if (!pdfs.length) return null;
  return (
    <div className="mt-2 flex flex-wrap gap-1.5">
      {pdfs.map(s => (
        <a
          key={s.id}
          href={s.public_url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[10px] font-semibold px-2.5 py-1 rounded-full transition-opacity hover:opacity-80"
          style={{ background: `${accent}12`, color: accent, border: `1px solid ${accent}22` }}
        >
          <svg width="9" height="9" viewBox="0 0 12 12" fill="none">
            <path d="M2 1h6l3 3v7H2V1z" stroke={accent} strokeWidth="1.2" fill="none"/>
            <path d="M8 1v3h3" stroke={accent} strokeWidth="1.2" fill="none"/>
          </svg>
          {s.name.replace(/\.[^.]+$/, "").slice(0, 28)}
        </a>
      ))}
    </div>
  );
}
