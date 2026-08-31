import Link from "next/link";
import { HeroAnimation } from "@/components/HeroAnimation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const STEPS = [
  {
    number: "01",
    title: "Upload your menu",
    body: "Snap a photo or drop a PDF — one page or twenty, in any language.",
  },
  {
    number: "02",
    title: "AI reads every item",
    body: "AI extracts categories, prices, and descriptions in seconds.",
  },
  {
    number: "03",
    title: "Review & publish",
    body: "Fix anything flagged for review, then publish a menu with its own QR code.",
  },
];

export default async function Home() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
        <span className="font-display text-xl tracking-tight text-mist">
          Menu<span className="text-accent">Lens</span>
        </span>
        <div className="flex items-center gap-4">
          <Link
            href={user ? "/dashboard" : "/login"}
            className="text-sm text-mist-dim hover:text-mist"
          >
            {user ? "Dashboard" : "Log in"}
          </Link>
          <Link
            href="/new"
            className="rounded-full border border-white/15 px-4 py-2 text-sm text-mist transition-colors hover:border-accent/50 hover:text-accent"
          >
            Try it free
          </Link>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-28 px-6 pb-28 pt-8">
        <section className="grid items-center gap-12 lg:grid-cols-2 lg:gap-8">
          <div className="flex flex-col gap-6">
            <span className="w-fit rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs tracking-wide text-accent">
              AI menu digitizer
            </span>
            <h1 className="font-display text-4xl leading-tight text-mist sm:text-5xl">
              Turn any paper menu into a{" "}
              <span className="text-accent">digital menu</span> in minutes.
            </h1>
            <p className="max-w-lg text-lg leading-relaxed text-mist-dim">
              Upload a photo or PDF. AI reads every category, item, and price.
              You review and fix, then publish a beautiful mobile menu with a
              scannable QR code — no typing required.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/new"
                className="rounded-full bg-accent px-6 py-3 text-sm font-medium text-ink transition-transform hover:scale-[1.03]"
              >
                Digitize a menu
              </Link>
              <a
                href="#how-it-works"
                className="text-sm text-mist-dim underline-offset-4 hover:text-mist hover:underline"
              >
                See how it works
              </a>
            </div>
          </div>
          <HeroAnimation />
        </section>

        <section id="how-it-works" className="flex flex-col gap-10">
          <h2 className="font-display text-2xl text-mist sm:text-3xl">
            How it works
          </h2>
          <div className="grid gap-8 sm:grid-cols-3">
            {STEPS.map((step) => (
              <div key={step.number} className="flex flex-col gap-3">
                <span className="font-display text-3xl text-accent/70">
                  {step.number}
                </span>
                <h3 className="text-lg font-medium text-mist">{step.title}</h3>
                <p className="text-sm leading-relaxed text-mist-dim">
                  {step.body}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-center gap-6 rounded-3xl border border-white/10 bg-ink-raised px-6 py-16 text-center">
          <h2 className="font-display text-2xl text-mist sm:text-3xl">
            Ready to see your menu digitized?
          </h2>
          <p className="max-w-md text-mist-dim">
            It takes about as long as ordering a coffee.
          </p>
          <Link
            href="/new"
            className="rounded-full bg-accent px-6 py-3 text-sm font-medium text-ink transition-transform hover:scale-[1.03]"
          >
            Get started
          </Link>
        </section>
      </main>

      <footer className="mx-auto w-full max-w-6xl px-6 py-8 text-center text-xs text-mist-dim">
        Built by parsairom
      </footer>
    </div>
  );
}
