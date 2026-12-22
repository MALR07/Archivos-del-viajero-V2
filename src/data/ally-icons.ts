/**
 * Icono de cada aliado tal y como sale en el juego (DestinyVendorDefinition de Destiny 2,
 * servido por bungie.net):
 *  - El estandarte verde del mapa (`mapIcon`) de los vendedores.
 *  - El rombo de emblema (`icon`) de los vendedores del primer año.
 * Quien no es vendedor lleva el de su facción (ALLY_FACTION_ICONS) o, si no, el genérico.
 */
const ICONS = "https://www.bungie.net/common/destiny2_content/icons/";

const GENERIC = `${ICONS}27c41490cf3227b3c383b459e5bb8e39.png`; // estandarte de vendedor sin símbolo propio

export const ALLY_ICONS: Record<string, string> = {
  // Estandartes del mapa
  zavala: `${ICONS}b46bfdaa8287c0af02e597a6090ca767.png`,
  ikora: `${ICONS}aed3be2d6f7b16b3ec490462fc315ea5.png`,
  cayde: `${ICONS}702319d9771374247e2d9e71cd78567d.png`,
  shaxx: `${ICONS}63912bb6dbdbaab769880e7a15a55386.png`,
  banshee: `${ICONS}16f38e867ad607cb5e1aae5c3594fbdc.png`,
  eris: `${ICONS}897fa3ab9b98f4f07d81b3752fafb71e.png`,
  xur: `${ICONS}0c4e426abcae67819183ec3ce6d2a68c.png`,
  rahool: `${ICONS}7d7a4a683f376fe4db02e5f6700f1844.png`,
  saladin: `${ICONS}e21e97ef6c0343c611a46b77f8b9937c.png`,
  petra: `${ICONS}fc3cd3d68b1853f3bcf14797fbe32d28.png`,
  variks: `${ICONS}5c10e5368ea852046f8f1493d1a3c0a8.png`,
  ada: `${ICONS}d6f3f0c87b93d90e1c2896780c16ef58.png`,
  hawthorne: `${ICONS}623f8563759a5aaf695b742e7dc0134f.png`,
  amanda: `${ICONS}f73dfe0589a3db436c950f54f958825a.png`,
  tess: `${ICONS}a65d9c6367e4140e9b836e302e68d8e3.png`,
  devrim: GENERIC,
  spider: `${ICONS}2c8e790d14478f7e012c442a1c23548e.png`,
  crow: `${ICONS}40736ad01275a7d7dcaf21274e72f695.png`,
  failsafe: GENERIC,
  shaw: GENERIC,
  eva: `${ICONS}1c4e6b2e47f20124771f494f7c6d2794.png`,
  nimbus: `${ICONS}a43bb58bb640d56ecc573e69e0800fe3.png`,
  fynch: `${ICONS}8bb925d33ab9b927a67e0bc8697c6589.png`,
  lodi: `${ICONS}cbda6fe97929905e3478f99acde34b98.png`,
  quinn: `${ICONS}7bae2f1539a409a269c0ee36da5e4ce2.png`,
  micah: `${ICONS}51310dc03b2373f7b4e2c757b6d77fb0.png`,
  kadi: `${ICONS}e5a35d1c6c0e79bb9dadd7049a5b740f.png`,
  drifter: `${ICONS}b7c164377f46128cd26d9268115039ad.png`, // «El Nómada»
  saint: `${ICONS}7add0da73da4c4d88cb3cbb717d5ddf9.png`, // «San-14»
  // Rombos de emblema (vendedores del primer año)
  ana: `${ICONS}ac0d964be27180bd67bbefda39a092de.png`,
  rasputin: `${ICONS}ac0d964be27180bd67bbefda39a092de.png`,
  hideo: `${ICONS}48c80bf3cfe66efb4a847313250a1414.png`,
  jalaal: `${ICONS}48c80bf3cfe66efb4a847313250a1414.png`,
  lakshmi: `${ICONS}48c80bf3cfe66efb4a847313250a1414.png`,
  asher: `${ICONS}992269d58d34c7e51b2284ae98baa0b2.png`,
  sloane: `${ICONS}992269d58d34c7e51b2284ae98baa0b2.png`,
  benedict: `${ICONS}d72f688015a48e2ee317769a9db05be4.png`,
  vance: `${ICONS}3c4794679e9de55a1f5a9390d197ea94.png`,
  tyra: `${ICONS}c88d71023e82028fb124db4e1e2cb5d6.png`,
};

/** Por facción, para los aliados que no son vendedores. */
const ALLY_FACTION_ICONS: Record<string, string> = {
  "Los Nueve": ALLY_ICONS.xur,
  Arrecife: ALLY_ICONS.petra,
  Crisol: ALLY_ICONS.shaxx,
  Gambito: ALLY_ICONS.drifter,
  "Señores de Hierro": ALLY_ICONS.saladin,
  "Estandarte de Hierro": ALLY_ICONS.saladin,
  Leviatán: ALLY_ICONS.benedict,
  Neomuna: ALLY_ICONS.nimbus,
  Bray: ALLY_ICONS.ana,
  Osiris: ALLY_ICONS.vance,
  "Culto de Osiris": ALLY_ICONS.vance,
  "Seguidores de Osiris": ALLY_ICONS.vance,
  Eververso: ALLY_ICONS.tess,
  "Casa de la Luz": ALLY_ICONS.variks,
  Vanguardia: ALLY_ICONS.zavala,
};

export function allyIconFor(id: string, faction: string): string {
  return ALLY_ICONS[id] ?? ALLY_FACTION_ICONS[faction] ?? GENERIC;
}
