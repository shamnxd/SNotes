"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { Check, Code2, Copy, Eye, Maximize2, Minimize2, ZoomIn, ZoomOut, RotateCcw, AlertTriangle } from "lucide-react";

interface MermaidDiagramProps {
  chart: string;
}

let mermaidInitialized = false;

export default function MermaidDiagram({ chart }: MermaidDiagramProps) {
  const reactId = useId();
  const safeId = `mermaid-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const containerRef = useRef<HTMLDivElement>(null);

  const [svg, setSvg] = useState<string>("");
  const [diagramType, setDiagramType] = useState<string>("Mermaid Diagram");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [showSource, setShowSource] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [zoom, setZoom] = useState<number>(1);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const trimmedChart = chart.trim();

  useEffect(() => {
    let cancelled = false;

    async function renderDiagram() {
      if (!trimmedChart) {
        setLoading(false);
        setSvg("");
        return;
      }

      setLoading(true);
      setError(null);

      try {
        const mermaidModule = await import("mermaid");
        const mermaid = mermaidModule.default;

        if (!mermaidInitialized) {
          mermaid.initialize({
            startOnLoad: false,
            securityLevel: "strict",
            theme: "default",
            fontFamily: "Geist, ui-sans-serif, system-ui, sans-serif",
          });
          mermaidInitialized = true;
        }

        const parsed = await mermaid.parse(trimmedChart, { suppressErrors: true });
        if (!parsed) {
          if (!cancelled) {
            setError("Invalid Mermaid diagram syntax.");
            setSvg("");
          }
          return;
        }

        if (!cancelled && parsed.diagramType) {
          setDiagramType(parsed.diagramType);
        }

        const renderId = `${safeId}-${Date.now()}`;
        const result = await mermaid.render(renderId, trimmedChart);

        // Clean up any temporary element Mermaid may have attached to body
        const tempEl = document.getElementById(renderId);
        if (tempEl && !containerRef.current?.contains(tempEl)) {
          tempEl.remove();
        }

        if (!cancelled) {
          setSvg(result.svg);
        }
      } catch (err) {
        if (!cancelled) {
          const message =
            err instanceof Error ? err.message : "Failed to render Mermaid diagram.";
          setError(message);
          setSvg("");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    renderDiagram();

    return () => {
      cancelled = true;
    };
  }, [trimmedChart, safeId]);

  useEffect(() => {
    if (!isFullscreen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsFullscreen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isFullscreen]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(trimmedChart);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard errors in restricted contexts
    }
  };

  const handleZoomIn = () => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))));
  const handleZoomReset = () => setZoom(1);

  const renderToolbar = (fullscreenMode: boolean) => (
    <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-slate-50 border-b border-zinc-200 text-xs">
      <div className="flex items-center gap-2 min-w-0">
        <span className="inline-flex items-center px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider bg-blue-50 text-[#2F8CFF] border border-blue-100 rounded-md">
          Mermaid
        </span>
        <span className="text-[11px] font-medium text-zinc-500 truncate">
          {diagramType}
        </span>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {!showSource && !error && svg && (
          <>
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/60 rounded-lg transition-colors cursor-pointer"
              title="Zoom out"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleZoomReset}
              className="px-1.5 py-1 text-[11px] font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
              title="Reset zoom"
            >
              <span>{Math.round(zoom * 100)}%</span>
              {zoom !== 1 && <RotateCcw className="w-3 h-3" />}
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/60 rounded-lg transition-colors cursor-pointer"
              title="Zoom in"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <div className="w-px h-4 bg-zinc-200 mx-1" />
          </>
        )}

        <button
          type="button"
          onClick={() => setShowSource((prev) => !prev)}
          className="px-2 py-1 text-[11px] font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
          title={showSource ? "View diagram" : "View source"}
        >
          {showSource ? (
            <>
              <Eye className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Diagram</span>
            </>
          ) : (
            <>
              <Code2 className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Source</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={handleCopy}
          className="px-2 py-1 text-[11px] font-medium text-zinc-600 hover:text-zinc-900 hover:bg-zinc-200/60 rounded-lg transition-colors cursor-pointer flex items-center gap-1"
          title="Copy Mermaid source"
        >
          {copied ? (
            <>
              <Check className="w-3.5 h-3.5 text-emerald-500" />
              <span className="hidden sm:inline text-emerald-600">Copied</span>
            </>
          ) : (
            <>
              <Copy className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Copy</span>
            </>
          )}
        </button>

        {!error && svg && (
          <button
            type="button"
            onClick={() => setIsFullscreen(!fullscreenMode)}
            className="p-1.5 text-zinc-500 hover:text-zinc-900 hover:bg-zinc-200/60 rounded-lg transition-colors cursor-pointer"
            title={fullscreenMode ? "Exit fullscreen" : "Expand diagram"}
          >
            {fullscreenMode ? (
              <Minimize2 className="w-3.5 h-3.5" />
            ) : (
              <Maximize2 className="w-3.5 h-3.5" />
            )}
          </button>
        )}
      </div>
    </div>
  );

  const renderBody = (fullscreenMode: boolean) => {
    if (showSource) {
      return (
        <pre className="p-4 overflow-x-auto text-xs font-mono text-zinc-800 bg-slate-50/70 leading-relaxed m-0">
          <code>{trimmedChart}</code>
        </pre>
      );
    }

    if (loading) {
      return (
        <div className="p-8 flex items-center justify-center">
          <div className="h-32 w-full max-w-md bg-slate-100 rounded-xl animate-pulse" />
        </div>
      );
    }

    if (error) {
      return (
        <div className="p-4 space-y-3">
          <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0 text-amber-500 mt-0.5" />
            <div className="space-y-1">
              <p className="font-medium">Could not render Mermaid diagram</p>
              <p className="text-[11px] text-amber-700 break-words">{error}</p>
            </div>
          </div>
          <pre className="p-3.5 rounded-xl bg-slate-50 border border-zinc-200 overflow-x-auto text-xs font-mono text-zinc-700 leading-relaxed m-0">
            <code>{trimmedChart}</code>
          </pre>
        </div>
      );
    }

    return (
      <div
        className={`overflow-auto bg-white p-4 sm:p-6 ${
          fullscreenMode ? "flex-1 flex items-center justify-center" : ""
        }`}
      >
        <div
          ref={containerRef}
          className={`mermaid-svg-wrapper min-w-fit ${
            zoom === 1 ? "flex justify-center" : "inline-block"
          }`}
          style={
            zoom === 1
              ? undefined
              : {
                  transform: `scale(${zoom})`,
                  transformOrigin: "top left",
                }
          }
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
    );
  };

  return (
    <>
      <div className="my-4 rounded-xl border border-zinc-200 bg-white overflow-hidden shadow-xs">
        {renderToolbar(false)}
        {renderBody(false)}
      </div>

      {isFullscreen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 sm:p-8">
          <div className="bg-white rounded-2xl border border-zinc-200 shadow-2xl w-full h-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden">
            {renderToolbar(true)}
            {renderBody(true)}
          </div>
        </div>
      )}
    </>
  );
}
