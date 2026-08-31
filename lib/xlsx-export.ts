import ExcelJS from "exceljs";

type ExportItem = {
  name: string;
  description: string;
  priceCents: number | null;
  vatRate: number;
  tags: string[];
  allergens: string[];
};

type ExportCategory = {
  name: string;
  items: ExportItem[];
};

const TAG_LABELS_DE: Record<string, string> = {
  vegan: "vegan",
  vegetarian: "vegetarisch",
  spicy: "scharf",
  halal: "halal",
  new: "neu",
};

const HEADERS = ["Kategorie", "Artikelname", "Beschreibung", "Preis (€)", "MwSt (%)", "Tags", "Allergene"];
const MAX_COLUMN_WIDTH = 50;

export async function buildMenuWorkbook(categories: ExportCategory[]): Promise<ExcelJS.Buffer> {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Speisekarte", {
    views: [{ state: "frozen", ySplit: 1 }],
  });

  sheet.addRow(HEADERS);
  const headerRow = sheet.getRow(1);
  headerRow.font = { bold: true };
  headerRow.eachCell((cell) => {
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE5DFFB" } };
  });

  for (const category of categories) {
    for (const item of category.items) {
      const row = sheet.addRow([
        category.name,
        item.name,
        item.description,
        item.priceCents === null ? "auf Anfrage" : item.priceCents / 100,
        item.vatRate,
        item.tags.map((t) => TAG_LABELS_DE[t] ?? t).join(", "),
        item.allergens.join(", "),
      ]);
      const priceCell = row.getCell(4);
      if (typeof priceCell.value === "number") {
        priceCell.numFmt = "#,##0.00";
      }
    }
  }

  sheet.columns.forEach((column, i) => {
    let maxLen = HEADERS[i]?.length ?? 10;
    column.eachCell?.({ includeEmpty: false }, (cell) => {
      const len = String(cell.value ?? "").length;
      if (len > maxLen) maxLen = len;
    });
    column.width = Math.min(maxLen + 2, MAX_COLUMN_WIDTH);
  });

  return workbook.xlsx.writeBuffer();
}
