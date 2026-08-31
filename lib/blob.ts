import { createId } from "@paralleldrive/cuid2";
import { getSupabaseAdmin } from "./supabase/admin";
import type { PageImage } from "./images";

const BUCKET = "menu-images";

export async function uploadPageImages(
  restaurantSlug: string,
  pages: PageImage[]
): Promise<string[]> {
  const supabase = getSupabaseAdmin();
  const urls: string[] = [];

  for (let i = 0; i < pages.length; i++) {
    const page = pages[i];
    const path = `${restaurantSlug}/page-${i + 1}-${createId()}.png`;

    const { error } = await supabase.storage.from(BUCKET).upload(path, page.buffer, {
      contentType: page.contentType,
      upsert: false,
    });
    if (error) throw new Error(`Supabase Storage upload failed: ${error.message}`);

    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path);
    urls.push(data.publicUrl);
  }

  return urls;
}
