"use client";

import { useState } from "react";

export function OriginalPane({ sourceFiles }: { sourceFiles: string[] }) {
  const [pageIndex, setPageIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  if (sourceFiles.length === 0) {
    return (
      <div className="flex h-full items-center justify-center text-sm text-mist-dim">
        No source images available.
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col gap-3">
      <div
        className="relative flex-1 overflow-auto rounded-xl border border-white/10 bg-ink"
        onClick={() => setZoomed((z) => !z)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={sourceFiles[pageIndex]}
          alt={`Menu page ${pageIndex + 1}`}
          className={`mx-auto cursor-zoom-in transition-transform ${
            zoomed ? "w-[180%] max-w-none cursor-zoom-out" : "w-full"
          }`}
        />
      </div>
      {sourceFiles.length > 1 && (
        <div className="flex items-center justify-center gap-2">
          {sourceFiles.map((_, i) => (
            <button
              key={i}
              onClick={() => setPageIndex(i)}
              className={`h-2 w-2 rounded-full ${
                i === pageIndex ? "bg-accent" : "bg-white/20"
              }`}
              aria-label={`Page ${i + 1}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
