"use client";

import { useEffect, useRef, useState, useCallback } from "react";
import { ZoomIn, ZoomOut, Maximize2, Info } from "lucide-react";

interface MermaidChartProps {
  code: string;
  brandColor?: string;
  title?: string;
}

function hexToRgb(hex: string) {
  const h = hex.replace("#", "");
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}
function alpha(hex: string, a: number) {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

/** Extract %% title: from mermaid code */
function extractTitle(code: string): string | null {
  const m = code.match(/%%\s*title:\s*(.+)/i);
  return m ? m[1].trim() : null;
}

/** Strip %% comments from code before rendering */
function stripComments(code: string): string {
  return code.replace(/%%[^\n]*/g, "").trim();
}

let idCounter = 0;

export default function MermaidChart({ code, brandColor = "#1E6B9E", title: titleProp }: MermaidChartProps) {
  const svgRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [rendered, setRendered] = useState(false);
  const [scale, setScale] = useState(0.85);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const dragStart = useRef<{ x: number; y: number; tx: number; ty: number } | null>(null);
  const chartId = useRef(`mc-${++idCounter}`);

  const diagramTitle = titleProp ?? extractTitle(code);
  const cleanCode = stripComments(code);

  useEffect(() => {
    let cancelled = false;
    setRendered(false);
    setError(null);
    setScale(0.85);
    setTranslate({ x: 0, y: 0 });

    const render = async () => {
      try {
        const mermaid = (await import("mermaid")).default;

        mermaid.initialize({
          startOnLoad: false,
          theme: "base",
          themeVariables: {
            /* Base palette — the classDef in each diagram overrides node fills */
            primaryColor:        "#1a5f8a",
            primaryTextColor:    "#ffffff",
            primaryBorderColor:  "#0f3f5c",
            secondaryColor:      "#0d7e72",
            secondaryTextColor:  "#ffffff",
            secondaryBorderColor:"#085e55",
            tertiaryColor:       "#f8fafc",
            tertiaryTextColor:   "#1e293b",
            tertiaryBorderColor: "#cbd5e1",
            /* Edges */
            lineColor:           "#64748b",
            edgeLabelBackground: "#f1f5f9",
            /* Text */
            fontFamily: "'Inter', 'DM Sans', system-ui, sans-serif",
            fontSize: "13px",
            /* Special node types */
            fillType0: "#1a5f8a",
            fillType1: "#0d7e72",
            fillType2: "#059669",
            fillType3: "#dc2626",
          },
          flowchart: {
            curve: "basis",
            padding: 20,
            htmlLabels: true,
            diagramPadding: 12,
            nodeSpacing: 40,
            rankSpacing: 50,
          },
          securityLevel: "loose",
        });

        const { svg } = await mermaid.render(chartId.current, cleanCode);

        if (!cancelled && svgRef.current) {
          svgRef.current.innerHTML = svg;
          const svgEl = svgRef.current.querySelector("svg");
          if (svgEl) {
            svgEl.style.maxWidth = "100%";
            svgEl.style.height = "auto";
            svgEl.style.fontFamily = "'Inter', system-ui, sans-serif";

            /* ── Post-process nodes for polished look ─────────── */
            const allNodeShapes = svgEl.querySelectorAll(
              ".node rect, .node circle, .node ellipse, .node polygon, .node path"
            );
            allNodeShapes.forEach((el) => {
              const shape = el as SVGElement;
              shape.style.transition = "all 0.18s ease";
              // round corners on rectangles
              if (shape.tagName === "rect") {
                shape.setAttribute("rx", "8");
                shape.setAttribute("ry", "8");
              }
              const nodeEl = shape.closest(".node") as SVGElement | null;
              if (nodeEl) {
                nodeEl.style.cursor = "pointer";
                nodeEl.addEventListener("mouseenter", () => {
                  shape.style.filter = `drop-shadow(0 0 10px ${alpha(brandColor, 0.55)})`;
                  shape.style.transform = "scale(1.04)";
                  shape.style.transformOrigin = "center";
                });
                nodeEl.addEventListener("mouseleave", () => {
                  shape.style.filter = "drop-shadow(0 2px 6px rgba(0,0,0,0.15))";
                  shape.style.transform = "scale(1)";
                });
                // Initial subtle shadow
                shape.style.filter = "drop-shadow(0 2px 6px rgba(0,0,0,0.15))";
              }
            });

            /* ── Edge styling ─────────────────────────────────── */
            svgEl.querySelectorAll(".edgePath path, .flowchart-link").forEach((e) => {
              (e as SVGElement).style.strokeWidth = "1.8px";
            });

            /* ── Edge label chips ─────────────────────────────── */
            svgEl.querySelectorAll(".edgeLabel .label").forEach((l) => {
              const el = l as SVGElement;
              el.style.fontSize = "10px";
              el.style.fontWeight = "700";
              el.style.letterSpacing = "0.02em";
            });
            svgEl.querySelectorAll(".edgeLabel rect").forEach((r) => {
              const el = r as SVGElement;
              el.setAttribute("rx", "4");
              el.setAttribute("ry", "4");
            });

            /* ── Node label text ──────────────────────────────── */
            svgEl.querySelectorAll(".nodeLabel, .label").forEach((t) => {
              (t as SVGElement).style.fontWeight = "500";
            });
          }
          setRendered(true);
          setError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message.split("\n")[0] : "Diagram error");
        }
      }
    };

    render();
    return () => { cancelled = true; };
  }, [cleanCode, brandColor]);

  /* ── Zoom ─────────────────────────────────────────────────────── */
  const zoom = useCallback((delta: number) => {
    setScale(s => Math.min(2.5, Math.max(0.3, parseFloat((s + delta).toFixed(2)))));
  }, []);
  const resetView = useCallback(() => { setScale(0.85); setTranslate({ x: 0, y: 0 }); }, []);

  /* ── Pan ─────────────────────────────────────────────────────── */
  const onMouseDown = useCallback((e: React.MouseEvent) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY, tx: translate.x, ty: translate.y };
  }, [translate]);
  const onMouseMove = useCallback((e: React.MouseEvent) => {
    if (!isDragging || !dragStart.current) return;
    setTranslate({
      x: dragStart.current.tx + (e.clientX - dragStart.current.x),
      y: dragStart.current.ty + (e.clientY - dragStart.current.y),
    });
  }, [isDragging]);
  const onMouseUp = useCallback(() => { setIsDragging(false); dragStart.current = null; }, []);
  const onWheel = useCallback((e: React.WheelEvent) => {
    e.preventDefault();
    zoom(e.deltaY < 0 ? 0.08 : -0.08);
  }, [zoom]);

  if (error) {
    return (
      <div className="rounded-2xl p-4 text-xs mt-2" style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#dc2626" }}>
        <p className="font-bold mb-1">⚠ Diagram error</p>
        <pre className="whitespace-pre-wrap opacity-70 font-mono text-[11px]">{error}</pre>
      </div>
    );
  }

  const chartContent = (
    <div className="flex flex-col h-full" style={{ background: "#ffffff", borderRadius: 16, overflow: "hidden", border: "1px solid #e2e8f0", boxShadow: "0 4px 24px rgba(0,0,0,0.08)" }}>
      {/* ── Title bar ─────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-3 shrink-0"
        style={{ borderBottom: "1px solid #e2e8f0", background: "#f8fafc" }}>
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0" style={{ background: alpha(brandColor, 0.12) }}>
            <svg width="12" height="12" viewBox="0 0 16 16" fill="none">
              <path d="M8 1v14M1 8h14M3.5 3.5l9 9M12.5 3.5l-9 9" stroke={brandColor} strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <span className="text-[13px] font-semibold truncate" style={{ color: "#0f172a" }}>
            {diagramTitle ?? "Process Flowchart"}
          </span>
          <div className="w-5 h-5 rounded-full flex items-center justify-center cursor-help shrink-0 opacity-40 hover:opacity-80 transition-opacity" style={{ background: "#e2e8f0" }}>
            <Info size={10} color="#475569" />
          </div>
        </div>
        <button
          onClick={() => setIsFullscreen(f => !f)}
          className="w-7 h-7 rounded-lg flex items-center justify-center hover:opacity-100 opacity-50 transition-opacity"
          style={{ background: "#e2e8f0" }}
        >
          <Maximize2 size={12} color="#475569" />
        </button>
      </div>

      {/* ── Canvas ─────────────────────────────────────────────────── */}
      <div
        ref={containerRef}
        className="flex-1 relative overflow-hidden"
        style={{
          minHeight: rendered ? 240 : 80,
          cursor: isDragging ? "grabbing" : "grab",
          background: "#ffffff",
        }}
        onMouseDown={onMouseDown}
        onMouseMove={onMouseMove}
        onMouseUp={onMouseUp}
        onMouseLeave={onMouseUp}
        onWheel={onWheel}
      >
        {/* Grid dots background */}
        <div className="absolute inset-0 pointer-events-none opacity-30"
          style={{
            backgroundImage: `radial-gradient(circle, #cbd5e1 1px, transparent 1px)`,
            backgroundSize: "24px 24px",
          }} />

        {/* Loading */}
        {!rendered && (
          <div className="absolute inset-0 flex items-center justify-center gap-1.5">
            {[0,1,2].map(i => (
              <div key={i} className="w-2 h-2 rounded-full animate-bounce"
                style={{ background: brandColor, animationDelay: `${i*120}ms` }} />
            ))}
          </div>
        )}

        {/* SVG output */}
        <div
          ref={svgRef}
          className="p-6 select-none"
          style={{
            display: rendered ? "block" : "none",
            transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})`,
            transformOrigin: "top center",
            transition: isDragging ? "none" : "transform 0.12s ease",
          }}
        />
      </div>

      {/* ── Zoom controls bar ─────────────────────────────────────── */}
      {rendered && (
        <div className="shrink-0 flex items-center justify-between px-4 py-2"
          style={{ borderTop: "1px solid #e2e8f0", background: "#f8fafc" }}>
          <span className="text-[10px] font-medium" style={{ color: "#94a3b8" }}>
            Drag to pan · Scroll to zoom
          </span>
          <div className="flex items-center gap-1">
            <button onClick={() => zoom(-0.1)}
              className="w-7 h-7 rounded-lg flex items-center justify-center transition-all hover:scale-105 active:scale-95"
              style={{ background: "#e2e8f0", color: "#475569" }}>
              <ZoomOut size={13} />
            </button>
            <button onClick={resetView}
              className="px-2 h-7 rounded-lg text-[11px] font-bold transition-all hover:scale-105 active:scale-95 min-w-[52px]"
              style={{ background: "#e2e8f0", color: "#475569" }}>
              {Math.round(scale * 100)}%
            </button>
            <button onClick={() => zoom(0.1)}
              className="w-7 h-7 rounded-lg flex items-center justify-center transition-all hover:scale-105 active:scale-95"
              style={{ background: "#e2e8f0", color: "#475569" }}>
              <ZoomIn size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  // Fullscreen overlay
  if (isFullscreen) {
    return (
      <div
        className="fixed inset-0 z-50 p-6 flex flex-col"
        style={{ background: "rgba(0,0,0,0.75)", backdropFilter: "blur(16px)" }}
        onClick={e => { if (e.target === e.currentTarget) setIsFullscreen(false); }}
      >
        <div className="flex-1 max-w-5xl w-full mx-auto flex flex-col">
          {chartContent}
        </div>
        <p className="text-center text-white/40 text-xs mt-3">Click outside to close</p>
      </div>
    );
  }

  return <div className="mt-2 w-full" style={{ minHeight: 280 }}>{chartContent}</div>;
}
