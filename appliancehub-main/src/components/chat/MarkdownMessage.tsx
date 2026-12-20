"use client";
import React from "react";

interface Props {
  text: string;
  textColor: string;
  mutedColor: string;
  brandColor: string;
  borderColor: string;
}

function parseInline(raw: string, brandColor: string, textColor: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  const re = /(\*\*(.+?)\*\*|\*(.+?)\*|`([^`]+)`)/g;
  let last = 0; let m: RegExpExecArray | null; let key = 0;
  while ((m = re.exec(raw)) !== null) {
    if (m.index > last) parts.push(<span key={key++}>{raw.slice(last, m.index)}</span>);
    if (m[2]) parts.push(<strong key={key++} style={{ color: textColor, fontWeight: 700 }}>{m[2]}</strong>);
    else if (m[3]) parts.push(<em key={key++}>{m[3]}</em>);
    else if (m[4]) parts.push(
      <code key={key++} style={{ background: "rgba(0,0,0,0.06)", borderRadius: 4, padding: "1px 5px", fontSize: "0.85em", fontFamily: "monospace" }}>{m[4]}</code>
    );
    last = m.index + m[0].length;
  }
  if (last < raw.length) parts.push(<span key={key++}>{raw.slice(last)}</span>);
  return parts;
}

export default function MarkdownMessage({ text, textColor, mutedColor, brandColor, borderColor }: Props) {
  const lines = text.split("\n");
  const nodes: React.ReactNode[] = [];
  let i = 0; let key = 0;

  while (i < lines.length) {
    const line = lines[i];

    // Headings
    if (line.startsWith("### ")) {
      nodes.push(<h4 key={key++} style={{ color: textColor, fontWeight: 700, fontSize: 13, margin: "10px 0 4px" }}>{line.slice(4)}</h4>);
    } else if (line.startsWith("## ")) {
      nodes.push(<h3 key={key++} style={{ color: textColor, fontWeight: 700, fontSize: 14, margin: "12px 0 4px" }}>{line.slice(3)}</h3>);
    } else if (line.startsWith("# ")) {
      nodes.push(<h2 key={key++} style={{ color: textColor, fontWeight: 800, fontSize: 15, margin: "12px 0 4px" }}>{line.slice(2)}</h2>);

    // Blockquote
    } else if (line.startsWith("> ")) {
      nodes.push(
        <blockquote key={key++} style={{ borderLeft: `3px solid ${brandColor}`, paddingLeft: 10, margin: "4px 0", color: mutedColor, fontStyle: "italic", fontSize: 13 }}>
          {parseInline(line.slice(2), brandColor, textColor)}
        </blockquote>
      );

    // Horizontal rule
    } else if (/^---+$/.test(line.trim())) {
      nodes.push(<hr key={key++} style={{ border: "none", borderTop: `1px solid ${borderColor}`, margin: "8px 0" }} />);

    // Bullet list
    } else if (/^[\*\-]\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[\*\-]\s/.test(lines[i])) {
        items.push(lines[i].replace(/^[\*\-]\s/, ""));
        i++;
      }
      nodes.push(
        <ul key={key++} style={{ margin: "4px 0", paddingLeft: 18, listStyleType: "disc" }}>
          {items.map((item, j) => (
            <li key={j} style={{ color: textColor, fontSize: 14, lineHeight: 1.6, marginBottom: 2 }}>
              {parseInline(item, brandColor, textColor)}
            </li>
          ))}
        </ul>
      );
      continue;

    // Numbered list
    } else if (/^\d+\.\s/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s/.test(lines[i])) {
        items.push(lines[i].replace(/^\d+\.\s/, ""));
        i++;
      }
      nodes.push(
        <ol key={key++} style={{ margin: "4px 0", paddingLeft: 18, listStyleType: "decimal" }}>
          {items.map((item, j) => (
            <li key={j} style={{ color: textColor, fontSize: 14, lineHeight: 1.6, marginBottom: 2 }}>
              {parseInline(item, brandColor, textColor)}
            </li>
          ))}
        </ol>
      );
      continue;

    // Empty line = spacer
    } else if (line.trim() === "") {
      nodes.push(<div key={key++} style={{ height: 6 }} />);

    // Normal paragraph
    } else {
      nodes.push(
        <p key={key++} style={{ color: textColor, fontSize: 14, lineHeight: 1.7, margin: "2px 0" }}>
          {parseInline(line, brandColor, textColor)}
        </p>
      );
    }
    i++;
  }
  return <>{nodes}</>;
}
