"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  ExternalLink,
  ImageOff,
  RotateCcw,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";

interface MarkdownImageProps {
  src: string;
  alt?: string;
}

export default function MarkdownImage({ src, alt = "" }: MarkdownImageProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [zoom, setZoom] = useState(1);

  const hasError = failedSrc === src;
  const isExternalUrl =
    src.startsWith("http://") || src.startsWith("https://");

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen]);

  if (!src) {
    return null;
  }

  if (hasError) {
    return (
      <span className="my-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-zinc-200 bg-slate-50 text-xs text-zinc-600">
        <span className="flex items-center gap-2.5 min-w-0">
          <ImageOff className="w-4 h-4 text-zinc-400 shrink-0" />
          <span className="truncate">
            Unable to load image{alt ? `: ${alt}` : ""}
          </span>
        </span>
        {isExternalUrl && (
          <a
            href={src}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[#2F8CFF] hover:text-[#1E7BE6] font-medium underline shrink-0"
          >
            <span>Open link</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </span>
    );
  }

  const handleOpen = (e: React.MouseEvent) => {
    // Allow parent <a> links like [![alt](img)](url) to navigate normally if wrapped
    const target = e.currentTarget;
    if (target.closest("a")) return;
    e.preventDefault();
    setZoom(1);
    setIsOpen(true);
  };

  return (
    <>
      <span className="my-4 block">
        <span className="group relative inline-block max-w-full rounded-xl border border-zinc-200 bg-slate-50/50 overflow-hidden shadow-2xs">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={src}
            alt={alt}
            loading="lazy"
            onError={() => setFailedSrc(src)}
            onClick={handleOpen}
            className="block max-w-full max-h-[540px] h-auto object-contain cursor-zoom-in transition-transform duration-200"
          />

          <button
            type="button"
            onClick={() => {
              setZoom(1);
              setIsOpen(true);
            }}
            className="opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity absolute top-2.5 right-2.5 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-zinc-900/75 hover:bg-zinc-900 text-white text-[11px] font-medium backdrop-blur-xs cursor-pointer"
            title="View full image"
          >
            <ZoomIn className="w-3.5 h-3.5" />
            <span>View</span>
          </button>
        </span>

        {alt && (
          <span className="block mt-1.5 text-xs text-zinc-500">
            {alt}
          </span>
        )}
      </span>

      {isOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-xs"
            onClick={() => setIsOpen(false)}
          >
            <div
              className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 bg-zinc-950/80 border-b border-white/10 text-white"
              onClick={(e) => e.stopPropagation()}
            >
              <span className="text-xs font-medium text-zinc-200 truncate max-w-md">
                {alt || "Image Preview"}
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.max(0.5, Number((z - 0.25).toFixed(2))))
                  }
                  className="p-1.5 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  title="Zoom out"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom(1)}
                  className="px-2 py-1 rounded-lg text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/10 transition-colors cursor-pointer inline-flex items-center gap-1"
                  title="Reset zoom"
                >
                  <span>{Math.round(zoom * 100)}%</span>
                  {zoom !== 1 && <RotateCcw className="w-3 h-3" />}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.min(3, Number((z + 0.25).toFixed(2))))
                  }
                  className="p-1.5 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  title="Zoom in"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>

                {isExternalUrl && (
                  <>
                    <div className="w-px h-4 bg-white/15 mx-1" />
                    <a
                      href={src}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1 rounded-lg text-xs font-medium text-zinc-200 hover:text-white hover:bg-white/10 transition-colors inline-flex items-center gap-1"
                      title="Open original image"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline">Original</span>
                    </a>
                  </>
                )}

                <div className="w-px h-4 bg-white/15 mx-1" />
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="p-1.5 rounded-lg text-zinc-300 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                  title="Close (Esc)"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-auto p-4 sm:p-8 flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={src}
                alt={alt}
                onClick={(e) => e.stopPropagation()}
                style={
                  zoom === 1
                    ? undefined
                    : {
                        transform: `scale(${zoom})`,
                        transformOrigin: "center center",
                      }
                }
                className="max-w-full max-h-full object-contain rounded-lg shadow-2xl transition-transform duration-150"
              />
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
