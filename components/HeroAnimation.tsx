"use client";

import { motion } from "framer-motion";
import { useMounted } from "@/lib/use-mounted";

const ITEMS = [
  { name: "Bruschetta", price: "6,50 €" },
  { name: "Tomatensuppe", price: "5,00 €" },
  { name: "Wiener Schnitzel", price: "14,90 €" },
  { name: "Tiramisu", price: "6,00 €" },
];

export function HeroAnimation() {
  const mounted = useMounted();

  return (
    <div className="relative mx-auto grid w-full max-w-md grid-cols-2 gap-6">
      <div
        className={`relative overflow-hidden rounded-2xl border border-white/10 bg-ink-raised p-4 shadow-2xl transition-all duration-700 ${
          mounted ? "translate-x-0 opacity-100" : "-translate-x-3 opacity-0"
        }`}
      >
        <div className="space-y-2.5">
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="h-2 rounded-full bg-white/10"
              style={{ width: `${70 - (i % 3) * 15}%` }}
            />
          ))}
        </div>
        <motion.div
          className="absolute inset-x-0 h-16 bg-gradient-to-b from-transparent via-accent/40 to-transparent"
          animate={{ top: ["-10%", "110%"] }}
          transition={{
            duration: 2.2,
            repeat: Infinity,
            repeatDelay: 1,
            ease: "linear",
          }}
        />
        <div className="pointer-events-none absolute inset-0 rounded-2xl ring-1 ring-inset ring-accent/20" />
      </div>

      <div className="flex flex-col gap-2.5">
        {ITEMS.map((item, i) => (
          <div
            key={item.name}
            style={{ transitionDelay: `${300 + i * 120}ms` }}
            className={`rounded-xl border border-white/10 bg-ink-raised px-3.5 py-2.5 transition-all duration-500 ${
              mounted ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="truncate text-xs font-medium text-mist">
                {item.name}
              </span>
              <span className="shrink-0 text-xs text-accent">{item.price}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
