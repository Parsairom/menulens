"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { formatPriceCents } from "@/lib/slug";
import { useMounted } from "@/lib/use-mounted";
import { resolveTheme } from "@/lib/themes";

type Item = {
  id: string;
  name: string;
  description: string;
  priceCents: number | null;
  currency: string;
  tags: string[];
  allergens: string[];
};

type Category = { id: string; name: string; items: Item[] };

const TAG_LABELS: Record<string, string> = {
  vegan: "🌱 vegan",
  vegetarian: "🥬 vegetarian",
  spicy: "🌶️ spicy",
  halal: "☪ halal",
  new: "✨ new",
};

const LANG_LABELS: Record<string, string> = {
  de: "DE",
  en: "EN",
  fa: "فا",
  ar: "عر",
};

const RTL_LANGS = new Set(["fa", "ar"]);

export function PublicMenuView({
  restaurantName,
  logoUrl,
  theme,
  accentHex,
  languages,
  lang,
  isPreview,
  categories,
}: {
  restaurantName: string;
  logoUrl: string | null;
  theme: string;
  accentHex: string;
  languages: string[];
  lang: string;
  isPreview: boolean;
  categories: Category[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const mounted = useMounted();
  const [activeCategory, setActiveCategory] = useState(categories[0]?.id ?? "");
  const sectionRefs = useRef(new Map<string, HTMLElement>());

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting);
        if (visible.length > 0) {
          setActiveCategory(visible[0].target.id.replace("cat-", ""));
        }
      },
      { rootMargin: "-15% 0px -70% 0px", threshold: 0 }
    );
    sectionRefs.current.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [categories]);

  const scrollToCategory = (id: string) => {
    sectionRefs.current.get(id)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const switchLang = (code: string) => {
    router.push(`${pathname}?lang=${code}`);
  };

  const isRtl = RTL_LANGS.has(lang);
  const tokens = resolveTheme(theme);
  const accent = accentHex || tokens.accentDefault;

  const themeVars = {
    "--pm-bg": tokens.bg,
    "--pm-surface": tokens.surface,
    "--pm-text": tokens.text,
    "--pm-dim": tokens.dim,
    "--pm-accent": accent,
    "--pm-border": tokens.border,
  } as CSSProperties;

  return (
    <div
      dir={isRtl ? "rtl" : "ltr"}
      style={themeVars}
      className="flex min-h-screen flex-col bg-[var(--pm-bg)] text-[var(--pm-text)]"
    >
      {isPreview && (
        <div className="bg-[var(--pm-accent)]/20 px-4 py-2 text-center text-xs text-[var(--pm-accent)]">
          Preview mode — this menu is not published yet.
        </div>
      )}

      <header className="flex flex-col gap-4 px-5 pb-3 pt-8">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {logoUrl && (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={logoUrl}
                alt={`${restaurantName} logo`}
                className="h-10 w-10 rounded-full object-cover"
              />
            )}
            <h1 className="font-display text-2xl">{restaurantName}</h1>
          </div>
          {languages.length > 1 && (
            <div
              className="flex gap-1 rounded-full border p-1"
              style={{ borderColor: "var(--pm-border)" }}
            >
              {languages.map((code) => (
                <button
                  key={code}
                  onClick={() => switchLang(code)}
                  className={`rounded-full px-2.5 py-1 text-xs ${
                    code === lang
                      ? "bg-[var(--pm-accent)] text-[var(--pm-bg)]"
                      : "text-[var(--pm-dim)]"
                  }`}
                >
                  {LANG_LABELS[code] ?? code.toUpperCase()}
                </button>
              ))}
            </div>
          )}
        </div>
      </header>

      <nav
        className="sticky top-0 z-20 flex gap-2 overflow-x-auto border-b px-5 py-3 backdrop-blur"
        style={{ borderColor: "var(--pm-border)", backgroundColor: "color-mix(in srgb, var(--pm-bg) 95%, transparent)" }}
      >
        {categories.map((cat) => (
          <button
            key={cat.id}
            onClick={() => scrollToCategory(cat.id)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm transition-colors ${
              activeCategory === cat.id
                ? "bg-[var(--pm-accent)] text-[var(--pm-bg)]"
                : "text-[var(--pm-dim)] hover:text-[var(--pm-text)]"
            }`}
            style={activeCategory === cat.id ? undefined : { backgroundColor: "var(--pm-surface)" }}
          >
            {cat.name}
          </button>
        ))}
      </nav>

      <main className="flex-1 px-5 py-6">
        {categories.map((cat) => (
          <section
            key={cat.id}
            id={`cat-${cat.id}`}
            ref={(el) => {
              if (el) sectionRefs.current.set(cat.id, el);
              else sectionRefs.current.delete(cat.id);
            }}
            className="scroll-mt-16 pb-10"
          >
            <h2 className="mb-4 font-display text-xl text-[var(--pm-accent)]">{cat.name}</h2>
            <div className="flex flex-col gap-3">
              {cat.items.map((item, i) => (
                <article
                  key={item.id}
                  style={{
                    transitionDelay: `${(i % 6) * 50}ms`,
                    backgroundColor: "var(--pm-surface)",
                    borderColor: "var(--pm-border)",
                  }}
                  className={`rounded-xl border p-4 transition-all duration-500 ${
                    mounted ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-medium">{item.name}</h3>
                    <span className="shrink-0 text-sm text-[var(--pm-accent)]">
                      {formatPriceCents(item.priceCents, item.currency)}
                    </span>
                  </div>
                  {item.description && (
                    <p className="mt-1 text-sm leading-relaxed text-[var(--pm-dim)]">
                      {item.description}
                    </p>
                  )}
                  {(item.tags.length > 0 || item.allergens.length > 0) && (
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      {item.tags.map((tag) => (
                        <span key={tag} className="text-xs text-[var(--pm-dim)]">
                          {TAG_LABELS[tag] ?? tag}
                        </span>
                      ))}
                      {item.allergens.length > 0 && (
                        <span className="text-[11px] text-[var(--pm-dim)] opacity-70">
                          Allergens: {item.allergens.join(", ")}
                        </span>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        ))}
      </main>

      <footer className="px-5 py-6 text-center text-xs text-[var(--pm-dim)]">
        Menu digitized by{" "}
        <Link href="/" className="text-[var(--pm-accent)] hover:underline">
          parsairom
        </Link>
      </footer>
    </div>
  );
}
