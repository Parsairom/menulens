"use client";

import { useMemo, useRef, useState } from "react";
import {
  bulkSetCategoryVat,
  createCategory,
  createItem,
  deleteCategory,
  deleteItem,
  publishMenu,
  reorderCategories,
  reorderItems,
  translateMenu,
  updateAccentColor,
  updateCategoryName,
  updateItem,
  updateSlug,
  updateTheme,
  uploadLogo,
} from "@/app/edit/[editToken]/actions";
import { EU_ALLERGEN_CODES, KNOWN_TAGS, SUPPORTED_LANGUAGES } from "@/lib/types";
import { THEMES, THEME_NAMES, type ThemeName } from "@/lib/themes";
import { useDebouncedCallback } from "@/lib/use-debounced-callback";
import { OriginalPane } from "./OriginalPane";
import { QrModal } from "./QrModal";

type Item = {
  id: string;
  position: number;
  name: string;
  description: string;
  priceCents: number | null;
  currency: string;
  vatRate: number;
  tags: string[];
  allergens: string[];
  needsReview: boolean;
  isAvailable: boolean;
};

type Category = {
  id: string;
  position: number;
  name: string;
  items: Item[];
};

type Props = {
  editToken: string;
  restaurantName: string;
  slug: string;
  menuStatus: "DRAFT" | "PUBLISHED";
  sourceFiles: string[];
  lang: string;
  languages: string[];
  theme: string;
  accentHex: string;
  logoUrl: string | null;
  viewCount: number;
  qrScanCount: number;
  categories: Category[];
};

function moveInArray<T>(list: T[], fromIndex: number, toIndex: number): T[] {
  const copy = [...list];
  const [moved] = copy.splice(fromIndex, 1);
  copy.splice(toIndex, 0, moved);
  return copy;
}

function ItemRow({
  item,
  editToken,
  onChange,
  onDelete,
  itemRef,
  onDragStart,
  onDragOver,
  onDrop,
}: {
  item: Item;
  editToken: string;
  onChange: (patch: Partial<Item>) => void;
  onDelete: () => void;
  itemRef: (el: HTMLDivElement | null) => void;
  onDragStart: () => void;
  onDragOver: (e: React.DragEvent) => void;
  onDrop: () => void;
}) {
  const debouncedSave = useDebouncedCallback(
    (patch: Parameters<typeof updateItem>[2]) => {
      updateItem(editToken, item.id, patch);
    },
    500
  );

  const toggleTag = (tag: string) => {
    const next = item.tags.includes(tag)
      ? item.tags.filter((t) => t !== tag)
      : [...item.tags, tag];
    onChange({ tags: next });
    updateItem(editToken, item.id, { tags: next });
  };

  const toggleAllergen = (code: string) => {
    const next = item.allergens.includes(code)
      ? item.allergens.filter((a) => a !== code)
      : [...item.allergens, code];
    onChange({ allergens: next });
    updateItem(editToken, item.id, { allergens: next });
  };

  return (
    <div
      ref={itemRef}
      draggable
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      className={`flex flex-col gap-2.5 rounded-xl border p-3.5 ${
        item.needsReview
          ? "border-amber/50 bg-amber/10"
          : "border-white/10 bg-ink-raised"
      }`}
    >
      <div className="flex items-start gap-2">
        <span className="mt-2 cursor-grab select-none text-mist-dim/50" title="Drag to reorder">
          ⠿
        </span>
        <div className="flex flex-1 flex-col gap-2">
          <div className="flex items-center gap-2">
            {item.needsReview && (
              <span className="shrink-0 rounded-full bg-amber/20 px-2 py-0.5 text-[11px] font-medium text-amber">
                ⚠ check this
              </span>
            )}
            <input
              value={item.name}
              onChange={(e) => {
                const patch = { name: e.target.value, ...(item.needsReview && { needsReview: false }) };
                onChange(patch);
                debouncedSave(patch);
              }}
              placeholder="Item name"
              className="flex-1 bg-transparent text-sm font-medium text-mist outline-none placeholder:text-mist-dim/50"
            />
            <input
              value={item.priceCents === null ? "" : (item.priceCents / 100).toFixed(2)}
              onChange={(e) => {
                const raw = e.target.value.replace(",", ".");
                const cents = raw.trim() === "" ? null : Math.round(parseFloat(raw) * 100);
                const value = Number.isNaN(cents) ? null : cents;
                const patch = { priceCents: value, ...(item.needsReview && { needsReview: false }) };
                onChange(patch);
                debouncedSave(patch);
              }}
              placeholder="auf Anfrage"
              className="w-24 shrink-0 rounded-lg border border-white/10 bg-ink px-2 py-1 text-right text-sm text-mist outline-none placeholder:text-mist-dim/50"
            />
          </div>
          <textarea
            value={item.description}
            onChange={(e) => {
              const patch = { description: e.target.value, ...(item.needsReview && { needsReview: false }) };
              onChange(patch);
              debouncedSave(patch);
            }}
            placeholder="Description"
            rows={1}
            className="resize-none bg-transparent text-xs text-mist-dim outline-none placeholder:text-mist-dim/50"
          />

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <div className="flex overflow-hidden rounded-full border border-white/15 text-xs">
              {[7, 19].map((rate) => (
                <button
                  key={rate}
                  onClick={() => {
                    onChange({ vatRate: rate });
                    updateItem(editToken, item.id, { vatRate: rate });
                  }}
                  className={`px-2.5 py-1 ${
                    item.vatRate === rate ? "bg-accent text-ink" : "text-mist-dim hover:text-mist"
                  }`}
                >
                  {rate}%
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1">
              {KNOWN_TAGS.map((tag) => (
                <button
                  key={tag}
                  onClick={() => toggleTag(tag)}
                  className={`rounded-full px-2 py-0.5 text-[11px] ${
                    item.tags.includes(tag)
                      ? "bg-accent-soft text-accent"
                      : "bg-white/5 text-mist-dim hover:text-mist"
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-1">
              {EU_ALLERGEN_CODES.map((code) => (
                <button
                  key={code}
                  onClick={() => toggleAllergen(code)}
                  title={`Allergen ${code}`}
                  className={`h-5 w-5 rounded text-[10px] ${
                    item.allergens.includes(code)
                      ? "bg-amber/30 text-amber"
                      : "bg-white/5 text-mist-dim/60 hover:text-mist-dim"
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>

            <label className="ml-auto flex items-center gap-1.5 text-xs text-mist-dim">
              <input
                type="checkbox"
                checked={item.isAvailable}
                onChange={(e) => {
                  onChange({ isAvailable: e.target.checked });
                  updateItem(editToken, item.id, { isAvailable: e.target.checked });
                }}
              />
              Available
            </label>

            <button onClick={onDelete} className="text-xs text-mist-dim hover:text-amber">
              Delete
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function EditScreen(props: Props) {
  const [categories, setCategories] = useState(props.categories);
  const [activeTab, setActiveTab] = useState<"original" | "data">("data");
  const [qrOpen, setQrOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [status, setStatus] = useState(props.menuStatus);
  const [publishing, setPublishing] = useState(false);
  const [languages, setLanguages] = useState(props.languages);
  const [translateOpen, setTranslateOpen] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [translateError, setTranslateError] = useState<string | null>(null);
  const [selectedLangs, setSelectedLangs] = useState<Set<string>>(new Set());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [theme, setTheme] = useState(props.theme);
  const [accentHex, setAccentHex] = useState(props.accentHex);
  const [logoUrl, setLogoUrl] = useState(props.logoUrl);
  const [logoUploading, setLogoUploading] = useState(false);
  const [slugValue, setSlugValue] = useState(props.slug);
  const [slugSaved, setSlugSaved] = useState(props.slug);
  const [slugSaving, setSlugSaving] = useState(false);
  const [slugError, setSlugError] = useState<string | null>(null);
  const dragItem = useRef<{ categoryId: string; index: number } | null>(null);
  const dragCategory = useRef<number | null>(null);
  const itemRefs = useRef(new Map<string, HTMLDivElement>());

  const baseUrl =
    typeof window !== "undefined" ? window.location.origin : process.env.NEXT_PUBLIC_BASE_URL ?? "";
  const publicUrl = `${baseUrl}/m/${slugSaved}`;
  const qrUrl = `${publicUrl}?src=qr`;
  const previewUrl = `${baseUrl}/m/${slugSaved}?preview=${props.editToken}`;

  const flaggedItems = useMemo(
    () =>
      categories.flatMap((cat) => cat.items.filter((it) => it.needsReview).map((it) => it.id)),
    [categories]
  );
  const [flagIndex, setFlagIndex] = useState(0);

  const jumpToFlag = () => {
    if (flaggedItems.length === 0) return;
    const id = flaggedItems[flagIndex % flaggedItems.length];
    itemRefs.current.get(id)?.scrollIntoView({ behavior: "smooth", block: "center" });
    setFlagIndex((i) => i + 1);
    setActiveTab("data");
  };

  const patchItem = (categoryId: string, itemId: string, patch: Partial<Item>) => {
    setCategories((prev) =>
      prev.map((cat) =>
        cat.id !== categoryId
          ? cat
          : { ...cat, items: cat.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)) }
      )
    );
  };

  const handleAddItem = async (categoryId: string) => {
    const id = await createItem(props.editToken, categoryId);
    setCategories((prev) =>
      prev.map((cat) =>
        cat.id !== categoryId
          ? cat
          : {
              ...cat,
              items: [
                ...cat.items,
                {
                  id,
                  position: cat.items.length,
                  name: "New item",
                  description: "",
                  priceCents: null,
                  currency: "EUR",
                  vatRate: 19,
                  tags: [],
                  allergens: [],
                  needsReview: false,
                  isAvailable: true,
                },
              ],
            }
      )
    );
  };

  const handleDeleteItem = (categoryId: string, itemId: string) => {
    setCategories((prev) =>
      prev.map((cat) =>
        cat.id !== categoryId ? cat : { ...cat, items: cat.items.filter((it) => it.id !== itemId) }
      )
    );
    deleteItem(props.editToken, itemId);
  };

  const handleAddCategory = async () => {
    const id = await createCategory(props.editToken);
    setCategories((prev) => [
      ...prev,
      { id, position: prev.length, name: "New category", items: [] },
    ]);
  };

  const handleDeleteCategory = (categoryId: string) => {
    if (!confirm("Delete this category and all its items?")) return;
    setCategories((prev) => prev.filter((c) => c.id !== categoryId));
    deleteCategory(props.editToken, categoryId);
  };

  const handleItemDrop = (categoryId: string, targetIndex: number) => {
    const source = dragItem.current;
    dragItem.current = null;
    if (!source || source.categoryId !== categoryId || source.index === targetIndex) return;

    setCategories((prev) =>
      prev.map((cat) => {
        if (cat.id !== categoryId) return cat;
        const reordered = moveInArray(cat.items, source.index, targetIndex);
        reorderItems(
          props.editToken,
          categoryId,
          reordered.map((it) => it.id)
        );
        return { ...cat, items: reordered };
      })
    );
  };

  const handleCategoryDrop = (targetIndex: number) => {
    const source = dragCategory.current;
    dragCategory.current = null;
    if (source === null || source === targetIndex) return;

    setCategories((prev) => {
      const reordered = moveInArray(prev, source, targetIndex);
      reorderCategories(
        props.editToken,
        reordered.map((c) => c.id)
      );
      return reordered;
    });
  };

  const handlePublish = async () => {
    setPublishing(true);
    try {
      await publishMenu(props.editToken);
      setStatus("PUBLISHED");
      setQrOpen(true);
    } finally {
      setPublishing(false);
    }
  };

  const toggleSelectedLang = (code: string) => {
    setSelectedLangs((prev) => {
      const next = new Set(prev);
      if (next.has(code)) next.delete(code);
      else next.add(code);
      return next;
    });
  };

  const handleTranslate = async () => {
    if (selectedLangs.size === 0) return;
    setTranslating(true);
    setTranslateError(null);
    try {
      const updated = await translateMenu(props.editToken, Array.from(selectedLangs));
      setLanguages(updated);
      setSelectedLangs(new Set());
      setTranslateOpen(false);
    } catch (err) {
      setTranslateError(err instanceof Error ? err.message : "Translation failed. Please try again.");
    } finally {
      setTranslating(false);
    }
  };

  const handleThemeChange = (next: ThemeName) => {
    setTheme(next);
    updateTheme(props.editToken, next);
  };

  const debouncedSaveAccent = useDebouncedCallback((hex: string) => {
    updateAccentColor(props.editToken, hex);
  }, 400);

  const handleAccentChange = (hex: string) => {
    setAccentHex(hex);
    debouncedSaveAccent(hex);
  };

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setLogoUploading(true);
    try {
      const formData = new FormData();
      formData.set("logo", file);
      const url = await uploadLogo(props.editToken, formData);
      setLogoUrl(url);
    } catch (err) {
      alert(err instanceof Error ? err.message : "Logo upload failed.");
    } finally {
      setLogoUploading(false);
      e.target.value = "";
    }
  };

  const handleSlugSave = async () => {
    setSlugSaving(true);
    setSlugError(null);
    try {
      const saved = await updateSlug(props.editToken, slugValue);
      setSlugValue(saved);
      setSlugSaved(saved);
    } catch (err) {
      setSlugError(err instanceof Error ? err.message : "Could not update the slug.");
    } finally {
      setSlugSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col pb-28">
      <header className="flex flex-col gap-3 border-b border-white/10 px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-display text-xl text-mist">{props.restaurantName}</h1>
            <p className="text-xs text-mist-dim">
              {status === "PUBLISHED" ? "Published" : "Draft"} ·{" "}
              {languages.map((l) => l.toUpperCase()).join(", ")}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <div className="relative">
              {translateOpen && (
                <>
                  <button
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setTranslateOpen(false)}
                    aria-label="Close translate menu"
                  />
                  <div className="absolute right-0 top-full z-50 mt-2 flex w-56 flex-col gap-3 rounded-xl border border-white/10 bg-ink-raised p-4 shadow-xl">
                    <p className="text-xs text-mist-dim">Translate into:</p>
                    <div className="flex flex-col gap-1.5">
                      {SUPPORTED_LANGUAGES.filter((l) => !languages.includes(l.code)).map((l) => (
                        <label key={l.code} className="flex items-center gap-2 text-sm text-mist">
                          <input
                            type="checkbox"
                            checked={selectedLangs.has(l.code)}
                            onChange={() => toggleSelectedLang(l.code)}
                          />
                          {l.label}
                        </label>
                      ))}
                      {SUPPORTED_LANGUAGES.every((l) => languages.includes(l.code)) && (
                        <p className="text-xs text-mist-dim">All supported languages added.</p>
                      )}
                    </div>
                    {translateError && <p className="text-xs text-amber">{translateError}</p>}
                    <button
                      onClick={handleTranslate}
                      disabled={translating || selectedLangs.size === 0}
                      className="rounded-full bg-accent px-3 py-1.5 text-xs font-medium text-ink disabled:opacity-50"
                    >
                      {translating ? "Translating…" : "Translate"}
                    </button>
                  </div>
                </>
              )}
              <button
                onClick={() => setTranslateOpen((v) => !v)}
                className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-mist-dim hover:border-accent/50 hover:text-accent"
              >
                Translate
              </button>
            </div>

            <div className="relative">
              {settingsOpen && (
                <>
                  <button
                    className="fixed inset-0 z-40 cursor-default"
                    onClick={() => setSettingsOpen(false)}
                    aria-label="Close settings menu"
                  />
                  <div className="absolute right-0 top-full z-50 mt-2 flex w-72 flex-col gap-4 rounded-xl border border-white/10 bg-ink-raised p-4 shadow-xl">
                    <div className="flex flex-col gap-2">
                      <p className="text-xs text-mist-dim">Theme</p>
                      <div className="flex flex-wrap gap-1.5">
                        {THEME_NAMES.map((name) => (
                          <button
                            key={name}
                            onClick={() => handleThemeChange(name)}
                            className={`rounded-full px-2.5 py-1 text-xs ${
                              theme === name
                                ? "bg-accent text-ink"
                                : "bg-white/5 text-mist-dim hover:text-mist"
                            }`}
                          >
                            {THEMES[name].label}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-mist-dim">Accent color</p>
                      <input
                        type="color"
                        value={accentHex}
                        onChange={(e) => handleAccentChange(e.target.value)}
                        className="h-7 w-10 cursor-pointer rounded border border-white/15 bg-transparent"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-mist-dim">Logo</p>
                      <label className="cursor-pointer rounded-full border border-white/15 px-3 py-1.5 text-xs text-mist-dim hover:border-accent/50 hover:text-accent">
                        {logoUploading ? "Uploading…" : logoUrl ? "Change" : "Upload"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          className="hidden"
                          onChange={handleLogoChange}
                          disabled={logoUploading}
                        />
                      </label>
                    </div>

                    <div className="flex flex-col gap-1.5">
                      <p className="text-xs text-mist-dim">Public URL slug</p>
                      <div className="flex gap-1.5">
                        <input
                          value={slugValue}
                          onChange={(e) => setSlugValue(e.target.value)}
                          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-ink px-2 py-1.5 text-xs text-mist outline-none"
                        />
                        <button
                          onClick={handleSlugSave}
                          disabled={slugSaving || slugValue === slugSaved}
                          className="rounded-lg bg-accent px-2.5 py-1.5 text-xs font-medium text-ink disabled:opacity-50"
                        >
                          Save
                        </button>
                      </div>
                      {slugError && <p className="text-xs text-amber">{slugError}</p>}
                    </div>

                    <div className="border-t border-white/10 pt-3 text-xs text-mist-dim">
                      {props.viewCount} views · {props.qrScanCount} QR scans
                    </div>
                  </div>
                </>
              )}
              <button
                onClick={() => setSettingsOpen((v) => !v)}
                className="rounded-full border border-white/15 px-3 py-1.5 text-xs text-mist-dim hover:border-accent/50 hover:text-accent"
              >
                Settings
              </button>
            </div>

            <div className="flex gap-1 rounded-full border border-white/10 p-1 lg:hidden">
              {(["original", "data"] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`rounded-full px-3 py-1 text-xs ${
                    activeTab === tab ? "bg-accent text-ink" : "text-mist-dim"
                  }`}
                >
                  {tab === "original" ? "Original" : "Menu data"}
                </button>
              ))}
            </div>
          </div>
        </div>

        {flaggedItems.length > 0 && (
          <button
            onClick={jumpToFlag}
            className="flex w-fit items-center gap-2 rounded-full bg-amber/15 px-3 py-1.5 text-xs text-amber hover:bg-amber/25"
          >
            ⚠ {flaggedItems.length} item{flaggedItems.length === 1 ? "" : "s"} need your attention
          </button>
        )}
      </header>

      <main className="grid flex-1 gap-6 px-6 py-6 lg:grid-cols-2">
        <div className={`${activeTab === "original" ? "block" : "hidden"} lg:block`}>
          <div className="sticky top-6 h-[70vh]">
            <OriginalPane sourceFiles={props.sourceFiles} />
          </div>
        </div>

        <div className={`flex flex-col gap-5 ${activeTab === "data" ? "block" : "hidden"} lg:block`}>
          {categories.map((cat, catIndex) => (
            <div
              key={cat.id}
              draggable
              onDragStart={() => (dragCategory.current = catIndex)}
              onDragOver={(e) => e.preventDefault()}
              onDrop={() => handleCategoryDrop(catIndex)}
              className="flex flex-col gap-3 rounded-2xl border border-white/10 p-4"
            >
              <div className="flex items-center gap-2">
                <span className="cursor-grab select-none text-mist-dim/50">⠿</span>
                <input
                  value={cat.name}
                  onChange={(e) => {
                    const name = e.target.value;
                    setCategories((prev) =>
                      prev.map((c) => (c.id === cat.id ? { ...c, name } : c))
                    );
                    updateCategoryName(props.editToken, cat.id, name);
                  }}
                  className="flex-1 bg-transparent font-display text-lg text-mist outline-none"
                />
                <div className="flex overflow-hidden rounded-full border border-white/15 text-xs">
                  {[7, 19].map((rate) => (
                    <button
                      key={rate}
                      onClick={() => {
                        setCategories((prev) =>
                          prev.map((c) =>
                            c.id === cat.id
                              ? { ...c, items: c.items.map((it) => ({ ...it, vatRate: rate })) }
                              : c
                          )
                        );
                        bulkSetCategoryVat(props.editToken, cat.id, rate);
                      }}
                      className="px-2.5 py-1 text-mist-dim hover:bg-accent hover:text-ink"
                    >
                      all {rate}%
                    </button>
                  ))}
                </div>
                <button
                  onClick={() => handleDeleteCategory(cat.id)}
                  className="text-xs text-mist-dim hover:text-amber"
                >
                  Delete category
                </button>
              </div>

              <div className="flex flex-col gap-2.5">
                {cat.items.map((item, itemIndex) => (
                  <ItemRow
                    key={item.id}
                    item={item}
                    editToken={props.editToken}
                    itemRef={(el) => {
                      if (el) itemRefs.current.set(item.id, el);
                      else itemRefs.current.delete(item.id);
                    }}
                    onChange={(patch) => patchItem(cat.id, item.id, patch)}
                    onDelete={() => handleDeleteItem(cat.id, item.id)}
                    onDragStart={() => (dragItem.current = { categoryId: cat.id, index: itemIndex })}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => handleItemDrop(cat.id, itemIndex)}
                  />
                ))}
              </div>

              <button
                onClick={() => handleAddItem(cat.id)}
                className="w-fit rounded-full border border-white/15 px-3 py-1.5 text-xs text-mist-dim hover:border-accent/50 hover:text-accent"
              >
                + Add item
              </button>
            </div>
          ))}

          <button
            onClick={handleAddCategory}
            className="w-fit rounded-full border border-dashed border-white/20 px-4 py-2 text-sm text-mist-dim hover:border-accent/50 hover:text-accent"
          >
            + Add category
          </button>
        </div>
      </main>

      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink-raised/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-2 px-6 py-3">
          <a
            href={previewUrl}
            target="_blank"
            rel="noreferrer"
            className="rounded-full border border-white/15 px-4 py-2 text-sm text-mist hover:border-accent/50"
          >
            Preview menu
          </a>
          <button
            onClick={() => setQrOpen(true)}
            className="rounded-full border border-white/15 px-4 py-2 text-sm text-mist hover:border-accent/50"
          >
            Get QR code
          </button>
          <div className="relative">
            {exportOpen && (
              <>
                <button
                  className="fixed inset-0 z-40 cursor-default"
                  onClick={() => setExportOpen(false)}
                  aria-label="Close export menu"
                />
                <div className="absolute bottom-full right-0 z-50 mb-2 flex w-40 flex-col overflow-hidden rounded-xl border border-white/10 bg-ink-raised shadow-xl">
                  <a
                    href={`/api/export/xlsx?token=${props.editToken}`}
                    className="px-4 py-2.5 text-left text-sm text-mist hover:bg-white/5"
                    onClick={() => setExportOpen(false)}
                  >
                    Excel (.xlsx)
                  </a>
                  <a
                    href={`/api/export/json?token=${props.editToken}`}
                    target="_blank"
                    rel="noreferrer"
                    className="px-4 py-2.5 text-left text-sm text-mist hover:bg-white/5"
                    onClick={() => setExportOpen(false)}
                  >
                    JSON
                  </a>
                </div>
              </>
            )}
            <button
              onClick={() => setExportOpen((v) => !v)}
              className="rounded-full border border-white/15 px-4 py-2 text-sm text-mist hover:border-accent/50"
            >
              Export ▾
            </button>
          </div>
          <button
            onClick={handlePublish}
            disabled={publishing}
            className="rounded-full bg-accent px-5 py-2 text-sm font-medium text-ink disabled:opacity-60"
          >
            {status === "PUBLISHED" ? "Republish" : "Publish"}
          </button>
        </div>
      </div>

      {qrOpen && <QrModal url={qrUrl} displayUrl={publicUrl} onClose={() => setQrOpen(false)} />}
    </div>
  );
}
