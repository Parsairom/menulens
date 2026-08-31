"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";

const ACCEPTED = ["image/jpeg", "image/png", "image/webp", "application/pdf"];
const MAX_FILES = 10;
const MAX_FILE_BYTES = 10 * 1024 * 1024;

type Stage = "idle" | "uploading" | "reading" | "structuring" | "done" | "error";

const STAGE_LABELS: Record<Exclude<Stage, "idle" | "error">, string> = {
  uploading: "Uploading",
  reading: "Reading menu",
  structuring: "Structuring",
  done: "Done",
};

function FileThumb({ file }: { file: File }) {
  const isImage = file.type.startsWith("image/");
  const [url] = useState(() => (isImage ? URL.createObjectURL(file) : null));

  return (
    <div className="flex flex-col items-center gap-1.5 rounded-xl border border-white/10 bg-ink-raised p-2">
      {url ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={url} alt={file.name} className="h-20 w-20 rounded-lg object-cover" />
      ) : (
        <div className="flex h-20 w-20 items-center justify-center rounded-lg bg-white/5 text-xs text-mist-dim">
          PDF
        </div>
      )}
      <span className="max-w-[80px] truncate text-[11px] text-mist-dim">{file.name}</span>
    </div>
  );
}

export default function NewMenuPage() {
  const router = useRouter();
  const [restaurantName, setRestaurantName] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [stage, setStage] = useState<Stage>("idle");
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const addFiles = useCallback((incoming: FileList | File[]) => {
    setError(null);
    const list = Array.from(incoming);
    const valid: File[] = [];
    for (const file of list) {
      if (!ACCEPTED.includes(file.type)) {
        setError(`${file.name} isn't a supported type (JPEG, PNG, WebP, or PDF).`);
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setError(`${file.name} is larger than 10MB.`);
        continue;
      }
      valid.push(file);
    }
    setFiles((prev) => [...prev, ...valid].slice(0, MAX_FILES));
  }, []);

  const removeFile = (index: number) => {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const handleSubmit = async () => {
    if (!restaurantName.trim()) {
      setError("Please enter a restaurant name.");
      return;
    }
    if (files.length === 0) {
      setError("Please add at least one photo or PDF.");
      return;
    }

    setError(null);
    setStage("uploading");
    timers.current.push(setTimeout(() => setStage("reading"), 1000));
    timers.current.push(setTimeout(() => setStage("structuring"), 3500));

    const form = new FormData();
    form.set("restaurantName", restaurantName.trim());
    files.forEach((file) => form.append("files", file));

    try {
      const res = await fetch("/api/extract", { method: "POST", body: form });
      const data = await res.json();
      clearTimers();

      if (!res.ok) {
        setStage("error");
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      setStage("done");
      setTimeout(() => router.push(`/edit/${data.editToken}`), 600);
    } catch {
      clearTimers();
      setStage("error");
      setError("Network error — please check your connection and try again.");
    }
  };

  const isBusy = stage !== "idle" && stage !== "error";

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-6 py-16">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-3xl text-mist">Digitize a menu</h1>
        <p className="text-mist-dim">
          Add photos or a PDF of the menu, then let AI do the typing.
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <label className="text-sm text-mist-dim" htmlFor="restaurantName">
          Restaurant name
        </label>
        <input
          id="restaurantName"
          value={restaurantName}
          onChange={(e) => setRestaurantName(e.target.value)}
          placeholder="e.g. Café Kreuzberg"
          disabled={isBusy}
          className="rounded-xl border border-white/10 bg-ink-raised px-4 py-3 text-mist outline-none placeholder:text-mist-dim/60 focus:border-accent/50 disabled:opacity-50"
        />
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          if (!isBusy) addFiles(e.dataTransfer.files);
        }}
        onClick={() => !isBusy && inputRef.current?.click()}
        className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-colors ${
          isDragging ? "border-accent bg-accent-soft" : "border-white/15"
        } ${isBusy ? "pointer-events-none opacity-50" : ""}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED.join(",")}
          multiple
          className="hidden"
          onChange={(e) => e.target.files && addFiles(e.target.files)}
        />
        <p className="text-mist">Drag & drop photos or a PDF here</p>
        <p className="text-sm text-mist-dim">or click to browse — up to 10 pages, 10MB each</p>
      </div>

      {files.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {files.map((file, i) => (
            <div key={`${file.name}-${i}`} className="group relative">
              <FileThumb file={file} />
              {!isBusy && (
                <button
                  onClick={() => removeFile(i)}
                  className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-ink text-xs text-mist-dim ring-1 ring-white/15 hover:text-mist"
                  aria-label={`Remove ${file.name}`}
                >
                  ×
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-xl border border-amber/30 bg-amber/10 px-4 py-3 text-sm text-amber">
          {error}
        </div>
      )}

      {isBusy ? (
          <div className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-ink-raised p-5">
            {(["uploading", "reading", "structuring", "done"] as const).map((s) => {
              const order = ["uploading", "reading", "structuring", "done"];
              const currentIndex = order.indexOf(stage);
              const stepIndex = order.indexOf(s);
              const complete = stepIndex < currentIndex;
              const active = stepIndex === currentIndex;
              return (
                <div key={s} className="flex items-center gap-3 text-sm">
                  <span
                    className={`h-2 w-2 rounded-full ${
                      complete || active ? "bg-accent" : "bg-white/15"
                    } ${active ? "animate-pulse" : ""}`}
                  />
                  <span className={complete || active ? "text-mist" : "text-mist-dim"}>
                    {STAGE_LABELS[s]}…
                  </span>
                </div>
              );
            })}
          </div>
      ) : (
        <button
          onClick={handleSubmit}
          className="rounded-full bg-accent px-6 py-3 text-sm font-medium text-ink transition-transform hover:scale-[1.02]"
        >
          Digitize menu
        </button>
      )}
    </div>
  );
}
