/**
 * Iconos oficiales de los tipos de actividad (DestinyActivityModeDefinition de la API pública
 * de Bungie): glifos blancos sobre fondo transparente, como en el director del juego.
 */
const ICON_BASE = "https://www.bungie.net/common/destiny2_content/icons/DestinyActivityModeDefinition_";

export const ACTIVITY_ICON = {
  raids: `${ICON_BASE}bfe80e3dafe6686a9dc42df0606bdc9b.png`,
  dungeons: `${ICON_BASE}f20ebb76bee675ca429e470cec58cc7b.png`,
  strikes: `${ICON_BASE}38e26baf417d26bb3548d97bf4872b54.png`,
} as const;

export type ActivityIconKind = keyof typeof ACTIVITY_ICON;
