import sharp from "sharp";
import { pdf } from "pdf-to-img";

export type PageImage = {
  buffer: Buffer;
  contentType: "image/png";
};

const MAX_PAGES_TOTAL = 10;
const MAX_DIMENSION = 2200;

/** Re-encodes a photo through sharp, which strips EXIF and auto-orients it. */
async function normalizePhoto(buffer: Buffer): Promise<PageImage> {
  const out = await sharp(buffer)
    .rotate()
    .resize({ width: MAX_DIMENSION, height: MAX_DIMENSION, fit: "inside", withoutEnlargement: true })
    .png()
    .toBuffer();
  return { buffer: out, contentType: "image/png" };
}

async function pdfToPageImages(buffer: Buffer, pagesRemaining: number): Promise<PageImage[]> {
  const dataUrl = `data:application/pdf;base64,${buffer.toString("base64")}`;
  await using doc = await pdf(dataUrl, { scale: 2.5 });

  const pages: PageImage[] = [];
  let i = 0;
  for await (const page of doc) {
    if (i >= pagesRemaining) break;
    pages.push({ buffer: page, contentType: "image/png" });
    i++;
  }
  return pages;
}

/**
 * Converts a mixed batch of uploaded files (images and/or PDFs) into a flat
 * list of page images, capped at MAX_PAGES_TOTAL across the whole batch.
 */
export async function filesToPageImages(
  files: { buffer: Buffer; type: string }[]
): Promise<{ pages: PageImage[]; truncated: boolean }> {
  const pages: PageImage[] = [];
  let truncated = false;

  for (const file of files) {
    if (pages.length >= MAX_PAGES_TOTAL) {
      truncated = true;
      break;
    }
    if (file.type === "application/pdf") {
      const remaining = MAX_PAGES_TOTAL - pages.length;
      const pdfPages = await pdfToPageImages(file.buffer, remaining);
      pages.push(...pdfPages);
    } else {
      pages.push(await normalizePhoto(file.buffer));
    }
  }

  return { pages, truncated };
}
