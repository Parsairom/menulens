import { NextRequest, NextResponse } from "next/server";
import { APIError } from "@anthropic-ai/sdk";
import { createId } from "@paralleldrive/cuid2";
import { prisma } from "@/lib/prisma";
import { filesToPageImages } from "@/lib/images";
import { uploadPageImages } from "@/lib/blob";
import { extractMenuFromImages, ExtractionError } from "@/lib/anthropic";
import { slugify } from "@/lib/slug";
import { isRateLimited } from "@/lib/rate-limit";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { ExtractedMenu } from "@/lib/types";

const MAX_FILE_BYTES = 10 * 1024 * 1024;
const ACCEPTED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

function clientIp(req: NextRequest): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
}

async function persistMenu(
  restaurantName: string,
  extracted: ExtractedMenu,
  sourceFiles: string[],
  userId: string | null
) {
  const slug = `${slugify(restaurantName) || "menu"}-${createId().slice(0, 6)}`;
  const editToken = createId();

  return prisma.restaurant.create({
    data: {
      userId,
      name: restaurantName,
      slug,
      editToken,
      menus: {
        create: {
          languages: [extracted.detectedLanguage || "de"],
          sourceFiles,
          categories: {
            create: extracted.categories.map((cat, catIndex) => ({
              position: catIndex,
              names: { [extracted.detectedLanguage || "de"]: cat.name },
              items: {
                create: cat.items.map((item, itemIndex) => ({
                  position: itemIndex,
                  names: { [extracted.detectedLanguage || "de"]: item.name },
                  descriptions: { [extracted.detectedLanguage || "de"]: item.description ?? "" },
                  priceCents: item.priceCents,
                  currency: extracted.currency || "EUR",
                  tags: item.tags ?? [],
                  allergens: item.allergens ?? [],
                  needsReview: item.needsReview ?? false,
                })),
              },
            })),
          },
        },
      },
    },
    include: { menus: true },
  });
}

export async function POST(req: NextRequest) {
  if (isRateLimited(clientIp(req))) {
    return NextResponse.json(
      { error: "Too many extractions from this address. Please try again in an hour." },
      { status: 429 }
    );
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "Server is missing ANTHROPIC_API_KEY. See README for setup." },
      { status: 500 }
    );
  }
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    return NextResponse.json(
      { error: "Server is missing SUPABASE_URL/SUPABASE_SERVICE_ROLE_KEY. See README for setup." },
      { status: 500 }
    );
  }

  const form = await req.formData();
  const restaurantName = (form.get("restaurantName") as string | null)?.trim();
  const uploaded = form.getAll("files").filter((f): f is File => f instanceof File);

  if (!restaurantName) {
    return NextResponse.json({ error: "Restaurant name is required." }, { status: 400 });
  }
  if (uploaded.length === 0) {
    return NextResponse.json({ error: "Please upload at least one file." }, { status: 400 });
  }

  const files: { buffer: Buffer; type: string }[] = [];
  for (const file of uploaded) {
    if (!ACCEPTED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: `Unsupported file type: ${file.type || file.name}` },
        { status: 400 }
      );
    }
    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: `${file.name} is larger than 10MB.` },
        { status: 400 }
      );
    }
    files.push({ buffer: Buffer.from(await file.arrayBuffer()), type: file.type });
  }

  const { pages, truncated } = await filesToPageImages(files);
  if (pages.length === 0) {
    return NextResponse.json({ error: "Could not read any pages from the uploaded files." }, { status: 400 });
  }

  const tempSlug = slugify(restaurantName) || "menu";
  let sourceFiles: string[];
  try {
    sourceFiles = await uploadPageImages(tempSlug, pages);
  } catch (err) {
    console.error(err);
    return NextResponse.json(
      { error: "Could not store the uploaded photos. Please try again in a moment." },
      { status: 500 }
    );
  }

  let extracted: ExtractedMenu;
  try {
    extracted = await extractMenuFromImages(sourceFiles);
  } catch (err) {
    if (err instanceof ExtractionError) {
      return NextResponse.json(
        { error: "The AI could not read this menu. Please try clearer photos (flat, well-lit, one page per photo)." },
        { status: 422 }
      );
    }
    if (err instanceof APIError) {
      console.error(err);
      const message =
        err.status === 401 || err.status === 403
          ? "The AI service rejected the server's API key. Check the AI provider key in the environment settings."
          : err.status === 429 || /credit balance/i.test(err.message)
            ? "The AI service is out of credits or rate-limited. Check the AI provider account's billing."
            : "The AI service is temporarily unavailable. Please try again shortly.";
      return NextResponse.json({ error: message }, { status: 502 });
    }
    throw err;
  }

  if (extracted.categories.length === 0) {
    return NextResponse.json(
      { error: "No menu items were found. Please check the photo quality and try again." },
      { status: 422 }
    );
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const restaurant = await persistMenu(restaurantName, extracted, sourceFiles, user?.id ?? null);

  return NextResponse.json({
    slug: restaurant.slug,
    editToken: restaurant.editToken,
    truncatedPages: truncated,
  });
}
