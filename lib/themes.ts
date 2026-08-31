export const THEME_NAMES = ["cinematic-dark", "warm-bistro", "minimal-light"] as const;
export type ThemeName = (typeof THEME_NAMES)[number];

type ThemeTokens = {
  label: string;
  bg: string;
  surface: string;
  text: string;
  dim: string;
  accentDefault: string;
  border: string;
};

export const THEMES: Record<ThemeName, ThemeTokens> = {
  "cinematic-dark": {
    label: "Cinematic Dark",
    bg: "#0a0a0f",
    surface: "#131318",
    text: "#e8e6f0",
    dim: "#9d9ab0",
    accentDefault: "#a78bfa",
    border: "rgba(255,255,255,0.08)",
  },
  "warm-bistro": {
    label: "Warm Bistro",
    bg: "#fbf1e6",
    surface: "#f3e0c9",
    text: "#3a2a1d",
    dim: "#8a6f57",
    accentDefault: "#b5502e",
    border: "rgba(58,42,29,0.12)",
  },
  "minimal-light": {
    label: "Minimal Light",
    bg: "#ffffff",
    surface: "#f7f7f8",
    text: "#171717",
    dim: "#6b6b6b",
    accentDefault: "#171717",
    border: "rgba(0,0,0,0.08)",
  },
};

export function resolveTheme(themeName: string): ThemeTokens {
  return THEMES[themeName as ThemeName] ?? THEMES["cinematic-dark"];
}
