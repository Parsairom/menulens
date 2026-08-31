import { prisma } from "./prisma";

export async function requireMenu(editToken: string) {
  const restaurant = await prisma.restaurant.findUnique({
    where: { editToken },
    include: { menus: { orderBy: { createdAt: "desc" }, take: 1 } },
  });
  const menu = restaurant?.menus[0];
  if (!restaurant || !menu) throw new Error("Menu not found");
  return { restaurant, menu, lang: menu.languages[0] ?? "de" };
}
