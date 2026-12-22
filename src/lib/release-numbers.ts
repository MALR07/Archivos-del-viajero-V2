import { useEffect, useState } from "react";
import { getLoreGroups } from "./api";
import type { LoreGroup } from "../types/lore";

let allReleases: Promise<LoreGroup[]> | null = null;

/**
 * Numeración estable: se calcula con la lista COMPLETA de lanzamientos (pedida una vez),
 * así una búsqueda que filtre la lista no cambia el número de cada uno.
 */
export function useReleaseSequence(): Map<string, number> {
  const [sequence, setSequence] = useState<Map<string, number>>(() => new Map());
  useEffect(() => {
    let active = true;
    allReleases ??= getLoreGroups("release", "").catch((error: unknown) => {
      allReleases = null;
      throw error;
    });
    allReleases
      .then((groups) => { if (active) setSequence(releaseSequence(groups)); })
      .catch(() => { /* Sin lista completa: se muestra «LANZAMIENTO» sin número. */ });
    return () => { active = false; };
  }, []);
  return sequence;
}

/**
 * Número de orden de cada lanzamiento dentro de su juego (1 = el primero que salió),
 * según `releaseOrder`. Así también se numeran las expansiones y los de Destiny 1,
 * que no traen número de temporada oficial.
 */
export function releaseSequence(groups: LoreGroup[]): Map<string, number> {
  const byGame = new Map<string, LoreGroup[]>();
  for (const group of groups) {
    const list = byGame.get(group.sourceGame) ?? [];
    list.push(group);
    byGame.set(group.sourceGame, list);
  }
  const numbers = new Map<string, number>();
  byGame.forEach((list) => {
    [...list]
      .sort((left, right) => (left.releaseOrder ?? Number.MAX_SAFE_INTEGER) - (right.releaseOrder ?? Number.MAX_SAFE_INTEGER))
      .forEach((group, index) => numbers.set(String(group.id), index + 1));
  });
  return numbers;
}

/** «LANZAMIENTO 12 · TEMPORADA 8» o «LANZAMIENTO 3». */
export function releaseLabel(group: LoreGroup, sequence: Map<string, number>): string {
  const order = sequence.get(String(group.id));
  const parts = [order ? `LANZAMIENTO ${order}` : "LANZAMIENTO"];
  if (group.releaseNumber) parts.push(`TEMPORADA ${group.releaseNumber}`);
  return parts.join(" · ");
}
