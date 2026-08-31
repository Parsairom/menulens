import { z } from "zod";

export const KNOWN_TAGS = [
  "vegan",
  "vegetarian",
  "spicy",
  "halal",
  "new",
] as const;

export const EU_ALLERGEN_CODES = [
  "A", // gluten
  "B", // crustaceans
  "C", // eggs
  "D", // fish
  "E", // peanuts
  "F", // soybeans
  "G", // milk
  "H", // nuts
  "L", // celery
  "M", // mustard
  "N", // sesame
  "O", // sulphites
  "P", // lupin
  "R", // molluscs
] as const;

export const extractedItemSchema = z.object({
  name: z.string(),
  description: z.string().default(""),
  priceCents: z.number().int().nullable(),
  tags: z.array(z.string()).default([]),
  allergens: z.array(z.string()).default([]),
  needsReview: z.boolean().default(false),
});

export const extractedCategorySchema = z.object({
  name: z.string(),
  items: z.array(extractedItemSchema),
});

export const extractedMenuSchema = z.object({
  detectedLanguage: z.string().min(2).max(5),
  currency: z.string().default("EUR"),
  categories: z.array(extractedCategorySchema),
});

export type ExtractedItem = z.infer<typeof extractedItemSchema>;
export type ExtractedCategory = z.infer<typeof extractedCategorySchema>;
export type ExtractedMenu = z.infer<typeof extractedMenuSchema>;

export const SUPPORTED_LANGUAGES = [
  { code: "de", label: "Deutsch" },
  { code: "en", label: "English" },
  { code: "fa", label: "فارسی" },
  { code: "ar", label: "العربية" },
] as const;

export const translatedItemSchema = z.object({
  name: z.string(),
  description: z.string().default(""),
});

export const translatedCategorySchema = z.object({
  name: z.string(),
  items: z.array(translatedItemSchema),
});

export const translationResponseSchema = z.object({
  translations: z.record(z.string(), z.object({ categories: z.array(translatedCategorySchema) })),
});

export type TranslationResponse = z.infer<typeof translationResponseSchema>;
