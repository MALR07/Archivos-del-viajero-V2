/**
 * Maniquí del visor 3D: para que una pieza de armadura no se vea «flotando», se monta
 * un cuerpo con las piezas básicas de su clase (public/data/mannequins.json, solo nombres
 * de archivo de bungie.net) y se quita la de la misma ranura que la pieza que se mira.
 */
export type ArmorSlot = "helmet" | "arms" | "chest" | "legs" | "class";

const SLOT_WORDS: [ArmorSlot, RegExp][] = [
  ["helmet", /casco|capucha|m[aá]scara|yelmo|helmet|helm\b|mask|hood|cover/],
  ["arms", /guantelete|guante|brazal|gauntlet|glove|grip|grasp|bracer/],
  ["legs", /pierna|grebas|perneras|botas|leg armor|greaves|boots|strides|legs/],
  ["chest", /pecho|torso|coraza|peto|t[uú]nica|chaleco|chest|plate|robe|vest|cuirass/],
  ["class", /marca|capa|v[ií]nculo|objeto de clase|mark|cloak|bond|class item/],
];

/** Ranura a partir del tipo del objeto («Guanteletes», «Leg Armor»…); null si no se sabe. */
export function armorSlotFor(itemType: string | null | undefined): ArmorSlot | null {
  const value = (itemType ?? "").toLocaleLowerCase("es");
  if (!value) return null;
  return SLOT_WORDS.find(([, pattern]) => pattern.test(value))?.[0] ?? null;
}

interface MannequinFile {
  classes: Record<string, Partial<Record<Exclude<ArmorSlot, "class">, string[]>>>;
}

let mannequins: Promise<MannequinFile | null> | null = null;

/** Archivos de geometría del maniquí de una clase, sin la ranura indicada. */
export async function mannequinFiles(classType: number, exclude: ArmorSlot): Promise<string[]> {
  mannequins ??= fetch("/data/mannequins.json")
    .then((response) => (response.ok ? (response.json() as Promise<MannequinFile>) : null))
    .catch(() => null);
  const data = await mannequins;
  const pieces = data?.classes?.[String(classType)];
  if (!pieces) return [];
  const files = Object.entries(pieces)
    .filter(([slot]) => slot !== exclude)
    .flatMap(([, list]) => list ?? []);
  return [...new Set(files)];
}
