import { useEffect, useState } from "react";
import { getCatalog } from "./api";
import type { CatalogEntry } from "../types/lore";

/**
 * Iconos oficiales de las especies enemigas: DestinyEnemyRaceDefinition de Destiny 1
 * (iconPath). Los guarda en la base de datos `sync-catalog-d1.mjs` con la BUNGIE_API_KEY,
 * en el catálogo «species». La web solo lee esas fichas: la clave nunca llega al navegador.
 */
export type RaceIcons = Partial<Record<string, string>>;

const RACE_BY_NAME: Record<string, string> = {
  fallen: "fallen",
  hive: "hive",
  vex: "vex",
  cabal: "cabal",
  taken: "taken",
};

const ENEMY_RACE_PREFIX = "d1:DestinyEnemyRaceDefinition:";

function raceOf(entry: CatalogEntry): string | null {
  if (!entry.bungieId?.startsWith(ENEMY_RACE_PREFIX) || !entry.imageUrl) return null;
  return RACE_BY_NAME[entry.titleEn.trim().toLowerCase()] ?? null;
}

let cache: Promise<RaceIcons> | null = null;

async function fetchRaceIcons(): Promise<RaceIcons> {
  const icons: RaceIcons = {};
  for (let page = 1; page <= 5; page += 1) {
    const result = await getCatalog("", page, "destiny1", "species");
    for (const entry of result.items) {
      const race = raceOf(entry);
      if (race && !icons[race]) icons[race] = entry.imageUrl ?? undefined;
    }
    if (page * result.limit >= result.total) break;
  }
  return icons;
}

function loadRaceIcons(): Promise<RaceIcons> {
  cache ??= fetchRaceIcons().catch(() => {
    cache = null;
    return {};
  });
  return cache;
}

export function useRaceIcons(): RaceIcons {
  const [icons, setIcons] = useState<RaceIcons>({});
  useEffect(() => {
    let active = true;
    void loadRaceIcons().then((value) => { if (active) setIcons(value); });
    return () => { active = false; };
  }, []);
  return icons;
}
