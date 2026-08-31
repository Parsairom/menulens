import Anthropic from "@anthropic-ai/sdk";
import type { z } from "zod";
import { EXTRACTION_PROMPT, RETRY_PROMPT } from "./extraction-prompt";
import { buildTranslationPrompt } from "./translation-prompt";
import { extractedMenuSchema, translationResponseSchema, type ExtractedMenu, type TranslationResponse } from "./types";

const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

const MODEL = "claude-sonnet-5";

export class ExtractionError extends Error {}

function stripCodeFences(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/);
  return fenced ? fenced[1] : trimmed;
}

function textOf(message: Anthropic.Message): string {
  return message.content
    .filter((block) => block.type === "text")
    .map((block) => block.text)
    .join("");
}

/** Calls the AI model with the given user content, parses+validates the JSON
 * reply against `schema`, and retries once if it's invalid. */
async function callAIForJson<T>(
  content: Anthropic.MessageParam["content"],
  schema: z.ZodType<T>
): Promise<T> {
  const messages: Anthropic.MessageParam[] = [{ role: "user", content }];

  const first = await anthropic.messages.create({ model: MODEL, max_tokens: 8192, messages });
  const firstText = textOf(first);

  try {
    return schema.parse(JSON.parse(stripCodeFences(firstText)));
  } catch {
    // Retry once.
  }

  messages.push({ role: "assistant", content: firstText }, { role: "user", content: RETRY_PROMPT });
  const second = await anthropic.messages.create({ model: MODEL, max_tokens: 8192, messages });
  const secondText = textOf(second);

  try {
    return schema.parse(JSON.parse(stripCodeFences(secondText)));
  } catch (err) {
    throw new ExtractionError(
      "AI model did not return valid JSON after retry: " + (err as Error).message
    );
  }
}

export async function extractMenuFromImages(imageUrls: string[]): Promise<ExtractedMenu> {
  const imageBlocks = imageUrls.map((url) => ({
    type: "image" as const,
    source: { type: "url" as const, url },
  }));

  return callAIForJson(
    [...imageBlocks, { type: "text" as const, text: EXTRACTION_PROMPT }],
    extractedMenuSchema
  );
}

export async function translateMenu(
  sourceLang: string,
  targetLangs: string[],
  categories: { name: string; items: { name: string; description: string }[] }[]
): Promise<TranslationResponse> {
  const prompt = buildTranslationPrompt(sourceLang, targetLangs, categories);
  return callAIForJson([{ type: "text", text: prompt }], translationResponseSchema);
}
