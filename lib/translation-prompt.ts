type PromptCategory = { name: string; items: { name: string; description: string }[] };

export function buildTranslationPrompt(
  sourceLang: string,
  targetLangs: string[],
  categories: PromptCategory[]
): string {
  return `You are a professional restaurant menu translator. You receive a menu
in "${sourceLang}" as JSON, plus a list of target language codes.

Rules:
- Respond with ONLY valid JSON. No markdown, no backticks, no commentary.
- Preserve the exact same number and order of categories and items as the input.
- Translate "name" and "description" for every item and every category name.
- Keep well-known dish/drink names recognizable (e.g. "Bruschetta", "Latte
  Macchiato") rather than translating them literally, per normal menu
  translation conventions — but still translate the description.
- Produce one entry per requested target language code under "translations".

Target languages: ${targetLangs.join(", ")}

Input menu (source language "${sourceLang}"):
${JSON.stringify({ categories })}

Schema:
{
  "translations": {
    "<languageCode>": {
      "categories": [
        { "name": "...", "items": [ { "name": "...", "description": "..." } ] }
      ]
    }
  }
}`;
}
