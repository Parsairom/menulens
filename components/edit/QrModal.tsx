"use client";

import { useEffect, useState } from "react";
import QRCode from "qrcode";

export function QrModal({
  url,
  displayUrl,
  onClose,
}: {
  /** Encoded into the QR image itself — may carry tracking params. */
  url: string;
  /** Shown as plain text; defaults to `url`. */
  displayUrl?: string;
  onClose: () => void;
}) {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url, { width: 480, margin: 2, color: { dark: "#0a0a0f", light: "#ffffff" } }).then(
      (result) => {
        if (!cancelled) setDataUrl(result);
      }
    );
    return () => {
      cancelled = true;
    };
  }, [url]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"
      onClick={onClose}
    >
      <div
        className="flex w-full max-w-sm flex-col items-center gap-4 rounded-2xl border border-white/10 bg-ink-raised p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 className="font-display text-xl text-mist">Scan to view menu</h3>
        {dataUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={dataUrl} alt="Menu QR code" className="h-56 w-56 rounded-lg bg-white p-2" />
        ) : (
          <div className="h-56 w-56 animate-pulse rounded-lg bg-white/10" />
        )}
        <p className="break-all text-center text-xs text-mist-dim">{displayUrl ?? url}</p>
        <div className="flex w-full gap-2">
          {dataUrl && (
            <a
              href={dataUrl}
              download="menu-qr.png"
              className="flex-1 rounded-full border border-white/15 px-4 py-2 text-center text-sm text-mist hover:border-accent/50"
            >
              Download PNG
            </a>
          )}
          <button
            onClick={onClose}
            className="flex-1 rounded-full bg-accent px-4 py-2 text-sm font-medium text-ink"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
