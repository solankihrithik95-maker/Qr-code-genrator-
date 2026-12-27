export interface ParsedBulkDish {
  name: string;
  description: string | null;
}

export interface ParsedBulkDishWithPrice {
  name: string;
  price_label: string | null;
  description: string | null;
}

function looksLikePrice(token: string): boolean {
  const cleaned = token.trim();
  if (!cleaned) return false;
  return /^(?:₹|rs\.?\s*)?\d+(?:\s*\/\s*\d+)?$|^mrp$/i.test(cleaned);
}

export function parseBulkMenuLines(rawText: string): ParsedBulkDish[] {
  return rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const pipeIndex = line.indexOf("|");
      if (pipeIndex === -1) {
        return { name: line.slice(0, 80), description: null };
      }
      const name = line.slice(0, pipeIndex).trim().slice(0, 80);
      const description = line.slice(pipeIndex + 1).trim().slice(0, 180);
      return {
        name,
        description: description.length > 0 ? description : null,
      };
    })
    .filter((entry) => entry.name.length > 0);
}

/**
 * Rich bulk parser supporting:
 *   "Masala Dosa | 80 | Crisp golden dosa"
 *   "Masala Dosa | 80"
 *   "Masala Dosa | Crisp dosa"
 *   "Masala Dosa"
 */
export function parseBulkMenuLinesWithPrices(
  rawText: string,
): ParsedBulkDishWithPrice[] {
  return rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const parts = line.split("|").map((p) => p.trim());
      const name = (parts[0] ?? "").slice(0, 80);
      if (parts.length >= 3) {
        const maybePrice = parts[1] ?? "";
        const desc = parts.slice(2).join(" | ").trim().slice(0, 180);
        return {
          name,
          price_label: maybePrice ? maybePrice.slice(0, 24) : null,
          description: desc || null,
        };
      }
      if (parts.length === 2) {
        const second = parts[1] ?? "";
        if (looksLikePrice(second)) {
          return {
            name,
            price_label: second.slice(0, 24),
            description: null,
          };
        }
        return {
          name,
          price_label: null,
          description: second ? second.slice(0, 180) : null,
        };
      }
      return { name, price_label: null, description: null };
    })
    .filter((entry) => entry.name.length > 0);
}
