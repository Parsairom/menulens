import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { PublicMenuView } from "@/components/menu/PublicMenuView";

export default async function PublicMenuPage(props: PageProps<"/m/[slug]">) {
  const { slug } = await props.params;
  const searchParams = await props.searchParams;
  const previewToken = typeof searchParams.preview === "string" ? searchParams.preview : null;
  const requestedLang = typeof searchParams.lang === "string" ? searchParams.lang : null;
  const source = typeof searchParams.src === "string" ? searchParams.src : null;

  const restaurant = await prisma.restaurant.findUnique({
    where: { slug },
    include: {
      menus: {
        orderBy: { createdAt: "desc" },
        take: 1,
        include: {
          categories: {
            orderBy: { position: "asc" },
            include: { items: { orderBy: { position: "asc" } } },
          },
        },
      },
    },
  });

  const menu = restaurant?.menus[0];
  if (!restaurant || !menu) notFound();

  const isPreview = previewToken !== null && previewToken === restaurant.editToken;
  if (menu.status !== "PUBLISHED" && !isPreview) notFound();

  const defaultLang = menu.languages[0] ?? "de";
  const lang = requestedLang && menu.languages.includes(requestedLang) ? requestedLang : defaultLang;

  if (!isPreview) {
    await prisma.menu.update({
      where: { id: menu.id },
      data: {
        viewCount: { increment: 1 },
        ...(source === "qr" && { qrScanCount: { increment: 1 } }),
      },
    });
  }

  return (
    <PublicMenuView
      restaurantName={restaurant.name}
      logoUrl={restaurant.logoUrl}
      theme={menu.theme}
      accentHex={restaurant.accentHex}
      languages={menu.languages}
      lang={lang}
      isPreview={isPreview}
      categories={menu.categories
        .filter((cat) => cat.items.some((it) => it.isAvailable))
        .map((cat) => ({
          id: cat.id,
          name: (cat.names as Record<string, string>)[lang] ?? (cat.names as Record<string, string>)[defaultLang] ?? "",
          items: cat.items
            .filter((it) => it.isAvailable)
            .map((item) => ({
              id: item.id,
              name: (item.names as Record<string, string>)[lang] ?? (item.names as Record<string, string>)[defaultLang] ?? "",
              description:
                (item.descriptions as Record<string, string>)[lang] ??
                (item.descriptions as Record<string, string>)[defaultLang] ??
                "",
              priceCents: item.priceCents,
              currency: item.currency,
              tags: item.tags,
              allergens: item.allergens,
            })),
        }))}
    />
  );
}
