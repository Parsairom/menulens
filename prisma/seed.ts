import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEMO_SLUG = "cafe-kreuzberg-demo";
const DEMO_EDIT_TOKEN = "demo-token-cafe-kreuzberg";

const de = (text: string) => ({ de: text });

async function main() {
  const existing = await prisma.restaurant.findUnique({ where: { slug: DEMO_SLUG } });
  if (existing) {
    console.log(`Demo restaurant already seeded.`);
    console.log(`  Edit:   /edit/${existing.editToken}`);
    console.log(`  Public: /m/${existing.slug}`);
    return;
  }

  const restaurant = await prisma.restaurant.create({
    data: {
      name: "Café Kreuzberg",
      slug: DEMO_SLUG,
      editToken: DEMO_EDIT_TOKEN,
      menus: {
        create: {
          status: "PUBLISHED",
          languages: ["de"],
          sourceFiles: [],
          categories: {
            create: [
              {
                position: 0,
                names: de("Frühstück"),
                items: {
                  create: [
                    {
                      position: 0,
                      names: de("Frühstücksteller"),
                      descriptions: de("Rührei, Speck, Brötchen, Butter und Marmelade"),
                      priceCents: 890,
                      vatRate: 19,
                      allergens: ["A", "C"],
                    },
                    {
                      position: 1,
                      names: de("Croissant mit Butter und Marmelade"),
                      descriptions: de("Frisch gebacken"),
                      priceCents: 320,
                      vatRate: 7,
                      tags: ["vegetarian"],
                      allergens: ["A", "G"],
                    },
                    {
                      position: 2,
                      names: de("Rührei mit Speck"),
                      descriptions: de("Drei Eier, knuspriger Speck"),
                      priceCents: 750,
                      vatRate: 19,
                      allergens: ["C"],
                    },
                  ],
                },
              },
              {
                position: 1,
                names: de("Kaffee & Getränke"),
                items: {
                  create: [
                    { position: 0, names: de("Caffè Latte"), descriptions: de(""), priceCents: 380, vatRate: 19, allergens: ["G"] },
                    { position: 1, names: de("Cappuccino"), descriptions: de(""), priceCents: 350, vatRate: 19, allergens: ["G"] },
                    { position: 2, names: de("Frisch gepresster Orangensaft"), descriptions: de(""), priceCents: 450, vatRate: 19, tags: ["vegan"] },
                    { position: 3, names: de("Hausgemachte Limonade"), descriptions: de("Zitrone, Minze, Soda"), priceCents: 420, vatRate: 19, tags: ["vegan"] },
                  ],
                },
              },
              {
                position: 2,
                names: de("Kleine Gerichte"),
                items: {
                  create: [
                    {
                      position: 0,
                      names: de("Tomatensuppe"),
                      descriptions: de("Mit geröstetem Brot"),
                      priceCents: 590,
                      vatRate: 19,
                      tags: ["vegetarian"],
                      allergens: ["A"],
                    },
                    {
                      position: 1,
                      names: de("Bruschetta"),
                      descriptions: de("Geröstetes Brot mit Tomaten und Basilikum"),
                      priceCents: 650,
                      vatRate: 19,
                      tags: ["vegetarian"],
                      allergens: ["A"],
                    },
                    {
                      position: 2,
                      names: de("Wiener Schnitzel mit Kartoffelsalat"),
                      descriptions: de("Paniertes Kalbsschnitzel, hausgemachter Kartoffelsalat"),
                      priceCents: 1490,
                      vatRate: 19,
                      allergens: ["A", "C"],
                    },
                    {
                      position: 3,
                      names: de("Falafel-Teller"),
                      descriptions: de("Mit Hummus, Salat und Fladenbrot"),
                      priceCents: 1090,
                      vatRate: 19,
                      tags: ["vegan"],
                      allergens: ["A"],
                    },
                    {
                      position: 4,
                      names: de("Tagesfisch"),
                      descriptions: de("Fragen Sie unser Personal nach dem Tagesfisch"),
                      priceCents: null,
                      vatRate: 19,
                      needsReview: true,
                      allergens: ["D"],
                    },
                  ],
                },
              },
              {
                position: 3,
                names: de("Kuchen & Desserts"),
                items: {
                  create: [
                    {
                      position: 0,
                      names: de("Käsekuchen"),
                      descriptions: de("Hausgemacht, nach Omas Rezept"),
                      priceCents: 480,
                      vatRate: 7,
                      tags: ["vegetarian"],
                      allergens: ["A", "C", "G"],
                    },
                    {
                      position: 1,
                      names: de("Schokoladenkuchen"),
                      descriptions: de("Dunkle Schokolade, leicht bitter"),
                      priceCents: 520,
                      vatRate: 7,
                      tags: ["vegetarian"],
                      allergens: ["A", "C", "G"],
                    },
                    {
                      position: 2,
                      names: de("Tiramisu"),
                      descriptions: de("Mit Espresso und Mascarpone"),
                      priceCents: 600,
                      vatRate: 7,
                      tags: ["vegetarian"],
                      allergens: ["C", "G"],
                    },
                  ],
                },
              },
            ],
          },
        },
      },
    },
  });

  console.log("Seeded demo restaurant: Café Kreuzberg");
  console.log(`  Edit:   /edit/${restaurant.editToken}`);
  console.log(`  Public: /m/${restaurant.slug}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
