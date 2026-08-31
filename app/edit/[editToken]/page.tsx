import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { EditScreen } from "@/components/edit/EditScreen";

export default async function EditPage(props: PageProps<"/edit/[editToken]">) {
  const { editToken } = await props.params;

  const restaurant = await prisma.restaurant.findUnique({
    where: { editToken },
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

  const lang = menu.languages[0] ?? "de";

  return (
    <EditScreen
      editToken={editToken}
      restaurantName={restaurant.name}
      slug={restaurant.slug}
      menuStatus={menu.status}
      sourceFiles={menu.sourceFiles as string[]}
      lang={lang}
      languages={menu.languages}
      theme={menu.theme}
      accentHex={restaurant.accentHex}
      logoUrl={restaurant.logoUrl}
      viewCount={menu.viewCount}
      qrScanCount={menu.qrScanCount}
      categories={menu.categories.map((cat) => ({
        id: cat.id,
        position: cat.position,
        name: (cat.names as Record<string, string>)[lang] ?? "",
        items: cat.items.map((item) => ({
          id: item.id,
          position: item.position,
          name: (item.names as Record<string, string>)[lang] ?? "",
          description: (item.descriptions as Record<string, string>)[lang] ?? "",
          priceCents: item.priceCents,
          currency: item.currency,
          vatRate: item.vatRate,
          tags: item.tags,
          allergens: item.allergens,
          needsReview: item.needsReview,
          isAvailable: item.isAvailable,
        })),
      }))}
    />
  );
}
