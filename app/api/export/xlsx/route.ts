import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireMenu } from "@/lib/menu-access";
import { buildMenuWorkbook } from "@/lib/xlsx-export";

export async function GET(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token");
  if (!token) return NextResponse.json({ error: "Missing token" }, { status: 400 });

  let restaurant, menu, lang;
  try {
    ({ restaurant, menu, lang } = await requireMenu(token));
  } catch {
    return NextResponse.json({ error: "Menu not found" }, { status: 404 });
  }

  const categories = await prisma.category.findMany({
    where: { menuId: menu.id },
    orderBy: { position: "asc" },
    include: { items: { orderBy: { position: "asc" } } },
  });

  const buffer = await buildMenuWorkbook(
    categories.map((cat) => ({
      name: (cat.names as Record<string, string>)[lang] ?? "",
      items: cat.items.map((item) => ({
        name: (item.names as Record<string, string>)[lang] ?? "",
        description: (item.descriptions as Record<string, string>)[lang] ?? "",
        priceCents: item.priceCents,
        vatRate: item.vatRate,
        tags: item.tags,
        allergens: item.allergens,
      })),
    }))
  );

  const date = new Date().toISOString().slice(0, 10);
  const filename = `${restaurant.slug}-menu-${date}.xlsx`;

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}
