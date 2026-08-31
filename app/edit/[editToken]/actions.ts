"use server";

import { prisma } from "@/lib/prisma";
import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { createId } from "@paralleldrive/cuid2";
import sharp from "sharp";
import { requireMenu } from "@/lib/menu-access";
import { translateMenu as translateMenuWithAI } from "@/lib/anthropic";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { slugify } from "@/lib/slug";
import { THEME_NAMES } from "@/lib/themes";

export type ItemFieldUpdate = Partial<{
  name: string;
  description: string;
  priceCents: number | null;
  vatRate: number;
  tags: string[];
  allergens: string[];
  needsReview: boolean;
  isAvailable: boolean;
}>;

export async function updateItem(editToken: string, itemId: string, data: ItemFieldUpdate) {
  const { menu, lang } = await requireMenu(editToken);
  const item = await prisma.menuItem.findFirst({
    where: { id: itemId, category: { menuId: menu.id } },
  });
  if (!item) throw new Error("Item not found");

  await prisma.menuItem.update({
    where: { id: itemId },
    data: {
      ...(data.name !== undefined && {
        names: { ...(item.names as Record<string, string>), [lang]: data.name },
      }),
      ...(data.description !== undefined && {
        descriptions: { ...(item.descriptions as Record<string, string>), [lang]: data.description },
      }),
      ...(data.priceCents !== undefined && { priceCents: data.priceCents }),
      ...(data.vatRate !== undefined && { vatRate: data.vatRate }),
      ...(data.tags !== undefined && { tags: data.tags }),
      ...(data.allergens !== undefined && { allergens: data.allergens }),
      ...(data.needsReview !== undefined && { needsReview: data.needsReview }),
      ...(data.isAvailable !== undefined && { isAvailable: data.isAvailable }),
    },
  });
  revalidatePath(`/edit/${editToken}`);
}

export async function updateCategoryName(editToken: string, categoryId: string, name: string) {
  const { menu, lang } = await requireMenu(editToken);
  const category = await prisma.category.findFirst({
    where: { id: categoryId, menuId: menu.id },
  });
  if (!category) throw new Error("Category not found");

  await prisma.category.update({
    where: { id: categoryId },
    data: { names: { ...(category.names as Record<string, string>), [lang]: name } },
  });
  revalidatePath(`/edit/${editToken}`);
}

export async function createCategory(editToken: string) {
  const { menu, lang } = await requireMenu(editToken);
  const last = await prisma.category.findFirst({
    where: { menuId: menu.id },
    orderBy: { position: "desc" },
  });

  const category = await prisma.category.create({
    data: { menuId: menu.id, position: (last?.position ?? -1) + 1, names: { [lang]: "New category" } },
  });
  revalidatePath(`/edit/${editToken}`);
  return category.id;
}

export async function deleteCategory(editToken: string, categoryId: string) {
  const { menu } = await requireMenu(editToken);
  await prisma.category.deleteMany({ where: { id: categoryId, menuId: menu.id } });
  revalidatePath(`/edit/${editToken}`);
}

export async function createItem(editToken: string, categoryId: string) {
  const { menu, lang } = await requireMenu(editToken);
  const category = await prisma.category.findFirst({ where: { id: categoryId, menuId: menu.id } });
  if (!category) throw new Error("Category not found");

  const last = await prisma.menuItem.findFirst({
    where: { categoryId },
    orderBy: { position: "desc" },
  });
  const item = await prisma.menuItem.create({
    data: {
      categoryId,
      position: (last?.position ?? -1) + 1,
      names: { [lang]: "New item" },
      descriptions: { [lang]: "" },
      priceCents: null,
      currency: "EUR",
    },
  });
  revalidatePath(`/edit/${editToken}`);
  return item.id;
}

export async function deleteItem(editToken: string, itemId: string) {
  const { menu } = await requireMenu(editToken);
  await prisma.menuItem.deleteMany({ where: { id: itemId, category: { menuId: menu.id } } });
  revalidatePath(`/edit/${editToken}`);
}

export async function reorderItems(editToken: string, categoryId: string, orderedIds: string[]) {
  const { menu } = await requireMenu(editToken);
  const category = await prisma.category.findFirst({ where: { id: categoryId, menuId: menu.id } });
  if (!category) throw new Error("Category not found");

  await prisma.$transaction(
    orderedIds.map((id, position) =>
      prisma.menuItem.update({ where: { id, categoryId }, data: { position } })
    )
  );
  revalidatePath(`/edit/${editToken}`);
}

export async function reorderCategories(editToken: string, orderedIds: string[]) {
  const { menu } = await requireMenu(editToken);
  await prisma.$transaction(
    orderedIds.map((id, position) =>
      prisma.category.update({ where: { id, menuId: menu.id }, data: { position } })
    )
  );
  revalidatePath(`/edit/${editToken}`);
}

export async function bulkSetCategoryVat(editToken: string, categoryId: string, vatRate: number) {
  const { menu } = await requireMenu(editToken);
  const category = await prisma.category.findFirst({ where: { id: categoryId, menuId: menu.id } });
  if (!category) throw new Error("Category not found");

  await prisma.menuItem.updateMany({ where: { categoryId }, data: { vatRate } });
  revalidatePath(`/edit/${editToken}`);
}

export async function publishMenu(editToken: string) {
  const { restaurant, menu } = await requireMenu(editToken);
  await prisma.menu.update({ where: { id: menu.id }, data: { status: "PUBLISHED" } });
  revalidatePath(`/edit/${editToken}`);
  revalidatePath(`/m/${restaurant.slug}`);
  return restaurant.slug;
}

export async function translateMenu(editToken: string, targetLangs: string[]) {
  const { restaurant, menu, lang: sourceLang } = await requireMenu(editToken);
  const newTargets = targetLangs.filter((l) => l !== sourceLang);
  if (newTargets.length === 0) return menu.languages;

  const categories = await prisma.category.findMany({
    where: { menuId: menu.id },
    orderBy: { position: "asc" },
    include: { items: { orderBy: { position: "asc" } } },
  });

  const result = await translateMenuWithAI(
    sourceLang,
    newTargets,
    categories.map((cat) => ({
      name: (cat.names as Record<string, string>)[sourceLang] ?? "",
      items: cat.items.map((item) => ({
        name: (item.names as Record<string, string>)[sourceLang] ?? "",
        description: (item.descriptions as Record<string, string>)[sourceLang] ?? "",
      })),
    }))
  );

  for (const targetLang of newTargets) {
    const translated = result.translations[targetLang];
    if (!translated || translated.categories.length !== categories.length) {
      throw new Error(`Translation for "${targetLang}" did not match the menu's shape.`);
    }

    await prisma.$transaction(
      categories.flatMap((cat, catIndex) => {
        const tCat = translated.categories[catIndex];
        if (tCat.items.length !== cat.items.length) {
          throw new Error(`Translation for "${targetLang}" did not match category "${cat.id}".`);
        }
        return [
          prisma.category.update({
            where: { id: cat.id },
            data: { names: { ...(cat.names as Record<string, string>), [targetLang]: tCat.name } },
          }),
          ...cat.items.map((item, itemIndex) => {
            const tItem = tCat.items[itemIndex];
            return prisma.menuItem.update({
              where: { id: item.id },
              data: {
                names: { ...(item.names as Record<string, string>), [targetLang]: tItem.name },
                descriptions: {
                  ...(item.descriptions as Record<string, string>),
                  [targetLang]: tItem.description,
                },
              },
            });
          }),
        ];
      })
    );
  }

  const languages = [...new Set([...menu.languages, ...newTargets])];
  await prisma.menu.update({ where: { id: menu.id }, data: { languages } });

  revalidatePath(`/edit/${editToken}`);
  revalidatePath(`/m/${restaurant.slug}`);
  return languages;
}

export async function updateTheme(editToken: string, theme: string) {
  const { restaurant, menu } = await requireMenu(editToken);
  if (!(THEME_NAMES as readonly string[]).includes(theme)) throw new Error("Unknown theme.");

  await prisma.menu.update({ where: { id: menu.id }, data: { theme } });
  revalidatePath(`/edit/${editToken}`);
  revalidatePath(`/m/${restaurant.slug}`);
}

export async function updateAccentColor(editToken: string, accentHex: string) {
  const { restaurant } = await requireMenu(editToken);
  if (!/^#[0-9a-f]{6}$/i.test(accentHex)) throw new Error("Invalid color.");

  await prisma.restaurant.update({ where: { id: restaurant.id }, data: { accentHex } });
  revalidatePath(`/edit/${editToken}`);
  revalidatePath(`/m/${restaurant.slug}`);
}

const LOGO_MAX_BYTES = 5 * 1024 * 1024;
const LOGO_ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function uploadLogo(editToken: string, formData: FormData) {
  const { restaurant } = await requireMenu(editToken);
  const file = formData.get("logo");
  if (!(file instanceof File) || file.size === 0) throw new Error("Please choose an image.");
  if (!LOGO_ACCEPTED_TYPES.has(file.type)) throw new Error("Unsupported image type.");
  if (file.size > LOGO_MAX_BYTES) throw new Error("Logo must be smaller than 5MB.");

  const buffer = Buffer.from(await file.arrayBuffer());
  const processed = await sharp(buffer)
    .rotate()
    .resize({ width: 400, height: 400, fit: "cover" })
    .png()
    .toBuffer();

  const supabase = getSupabaseAdmin();
  const path = `logos/${restaurant.slug}-${createId()}.png`;
  const { error } = await supabase.storage
    .from("menu-images")
    .upload(path, processed, { contentType: "image/png", upsert: false });
  if (error) throw new Error(`Logo upload failed: ${error.message}`);

  const { data } = supabase.storage.from("menu-images").getPublicUrl(path);
  await prisma.restaurant.update({ where: { id: restaurant.id }, data: { logoUrl: data.publicUrl } });

  const oldPath = restaurant.logoUrl?.split("/menu-images/")[1];
  if (oldPath) await supabase.storage.from("menu-images").remove([oldPath]);

  revalidatePath(`/edit/${editToken}`);
  revalidatePath(`/m/${restaurant.slug}`);
  return data.publicUrl;
}

export async function updateSlug(editToken: string, newSlugRaw: string) {
  const { restaurant } = await requireMenu(editToken);
  const newSlug = slugify(newSlugRaw);
  if (!newSlug) throw new Error("Please enter a valid slug.");
  if (newSlug === restaurant.slug) return newSlug;

  const existing = await prisma.restaurant.findUnique({ where: { slug: newSlug } });
  if (existing) throw new Error("This slug is already taken.");

  try {
    await prisma.restaurant.update({ where: { id: restaurant.id }, data: { slug: newSlug } });
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new Error("This slug is already taken.");
    }
    throw err;
  }
  revalidatePath(`/edit/${editToken}`);
  revalidatePath(`/m/${restaurant.slug}`);
  revalidatePath(`/m/${newSlug}`);
  return newSlug;
}
