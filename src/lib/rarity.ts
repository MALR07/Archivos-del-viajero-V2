/**
 * Normaliza la rareza del manifiesto (en español o inglés) al "tier" del juego.
 * Colores oficiales en src/styles/theme.css (--tier-*).
 *   Excepcional/Exotic → exotic · Leyenda/Legendary → legendary
 *   Peculiar/Raro/Rare → rare  · Poco común/Uncommon → uncommon · Común/Common → common
 */
export type RarityTier = "exotic" | "legendary" | "rare" | "uncommon" | "common" | "unknown";

export function rarityTier(rarity: string | null | undefined): RarityTier {
  const value = (rarity ?? "")
    .toLocaleLowerCase("es")
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim();
  if (!value) return "unknown";
  if (value.includes("excepcional") || value.includes("exotic") || value.includes("exotico")) return "exotic";
  if (value.includes("leyenda") || value.includes("legend")) return "legendary";
  if (value.includes("peculiar") || value.includes("raro") || value.includes("rare")) return "rare";
  if (value.includes("poco") || value.includes("uncommon")) return "uncommon";
  if (value.includes("comun") || value.includes("common") || value.includes("basic") || value.includes("basico")) return "common";
  return "unknown";
}

/** Objetos que merecen el inspector "3D" (exóticos y equipo de incursión). */
export function isInspectable(tier: RarityTier, category: string): boolean {
  return (category === "weapons" || category === "armor") && (tier === "exotic" || tier === "legendary");
}
