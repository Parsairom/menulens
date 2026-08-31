import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireMenu } from "@/lib/menu-access";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ error: "Missing token" }, { status: 400 });

  let restaurant, menu;
  try {
    ({ restaurant, menu } = await requireMenu(token));
  } catch {
    return NextResponse.json({ error: "Menu not found" }, { status: 404 });
  }

  const categories = await prisma.category.findMany({
    where: { menuId: menu.id },
    orderBy: { position: "asc" },
    include: { items: { orderBy: { position: "asc" } } },
  });

  return NextResponse.json({
    restaurant: { name: restaurant.name, slug: restaurant.slug },
    menu: { languages: menu.languages, status: menu.status, theme: menu.theme },
    categories: categories.map((cat) => ({
      names: cat.names,
      items: cat.items.map((item) => ({
        names: item.names,
        descriptions: item.descriptions,
        priceCents: item.priceCents,
        currency: item.currency,
        vatRate: item.vatRate,
        tags: item.tags,
        allergens: item.allergens,
        isAvailable: item.isAvailable,
      })),
    })),
  });
}
