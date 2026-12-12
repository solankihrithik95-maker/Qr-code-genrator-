export interface ParsedBulkDish {
  name: string;
  description: string | null;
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
