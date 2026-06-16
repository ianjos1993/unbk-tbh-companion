import { gradeTitle } from "./grades";

/** "GEAR" -> "Gear", "MATERIAL" -> "Material". */
export function typeLabel(type: string, lang?: string): string {
  if (!type || type === "UNKNOWN") return lang === "pt-BR" ? "Desconhecido" : "Unknown";
  const title = type[0] + type.slice(1).toLowerCase();
  if (lang === "pt-BR") {
    const mappings: Record<string, string> = {
      Gear: "Equipamento",
      Material: "Material",
      Chest: "Baú",
      Unknown: "Desconhecido",
    };
    return mappings[title] ?? title;
  }
  return title;
}

export function gradeLabel(grade: string, lang?: string): string {
  const title = gradeTitle(grade);
  if (lang === "pt-BR") {
    const mappings: Record<string, string> = {
      Common: "Comum",
      Uncommon: "Incomum",
      Rare: "Raro",
      Legendary: "Lendário",
      Immortal: "Imortal",
      Arcana: "Arcana",
      Beyond: "Além",
      Celestial: "Celestial",
      Divine: "Divino",
      Cosmic: "Cósmico",
    };
    return mappings[title] ?? title;
  }
  return title;
}
