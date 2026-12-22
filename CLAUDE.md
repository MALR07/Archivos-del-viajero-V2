# CLAUDE.md · Archivo del Viajero (Destiny_lore)

Web de fans, sin ánimo de lucro, sobre el lore de Destiny 1 y Destiny 2, en español.
El plan de trabajo y el estado de cada fase están en [PLAN.md](PLAN.md). Léelo antes de empezar.

## Reglas que no se negocian
- **Se queda en React** (React 18, Vite 6, TypeScript). No migrar a otro framework.
- **No romper lo que ya funciona.** Haz cambios aditivos. Los estilos nuevos van en `src/styles/theme.css`, no reescribas `src/styles.css`.
- **Nunca leas ni modifiques `.env`** (contiene `DATABASE_URL`, `BUNGIE_API_KEY` y `OPENAI_API_KEY`). Plantilla: `.env.example`.
- **Docker es del usuario**: no toques `docker-compose.yml` ni el `Dockerfile` y no levantes contenedores. Él prueba en `http://localhost:8888`.
- En la máquina del usuario no hay Node ni git en el host. No se puede compilar aquí: revisa los tipos a mano.
- Sin copias de seguridad del proyecto: el usuario tiene git.
- No descargues ni extraigas assets del juego por tu cuenta. Las imágenes las aporta el usuario o vienen de la API pública de Bungie (URLs `bungie.net`).
- Comunícate en español de España.

## TypeScript estricto
`npm run build` = `tsc --noEmit && vite build`, con `strict`, `noUnusedLocals` y `noUnusedParameters`.
Cualquier import o variable sin usar rompe el despliegue. Revísalo en cada cambio.

## CSP (netlify.toml)
- `script-src 'self'`: no se pueden cargar scripts externos (ni la API de YouTube). Por eso el reproductor usa un iframe con `postMessage`.
- `frame-src`: solo `youtube-nocookie.com` y `youtube.com`.
- `img-src 'self' data: blob: https:`.
- `media-src 'self' blob:`: el audio y el vídeo solo pueden ser locales.
- `connect-src 'self' https://www.bungie.net`: el frontend llama a `/api/*` y, solo para el visor 3D, descarga desde bungie.net los archivos TGXM de geometría/texturas (Bungie los sirve con CORS abierto). Nada de geometría se guarda en el repo: `gear_assets` solo guarda nombres de archivo (`scripts/sync-gear-assets.mjs`, `netlify/functions/gear-asset.mjs`, `src/lib/tgx.ts`, `src/components/GearModelViewer.tsx`).

## Estructura
- `src/App.tsx`: estado y "router" manual. `archiveMode` + `game`; las rutas están en `src/lib/routes.ts`.
- `src/components/`:
  - Una vista por archivo: `GamePortal`, `StellarMap`, `RaidArchive`, `RaidDetail`, `TimelineArchive`, `CatalogReader`, `LoreReader`, y otras.
  - `SiteHeader`: navegación, selector D1/D2 y `MusicPlayer`.
  - `ApiLoading`: pantalla de carga; exporta `GhostLoader` (el Espectro en SVG).
  - `InspectViewer`: inspector pseudo-3D de armas y armaduras.
  - `EquipmentTile`: casilla de inventario con rareza y ficha emergente.
  - `CharacterRoster`: pantalla de Personajes, al estilo de cuando hablas con un vendedor.
  - `ReadAloud`: botón «Escuchar».
- `src/data/`: datos editoriales.
  - `raids.ts` y `raid-artwork.ts`.
  - `raid-pgcr.generated.ts`: lo genera un script; no se edita a mano.
  - `release-artwork.ts` y `destination-artwork.ts`.
  - `soundtrack.ts`: la música del reproductor.
  - `media.ts`.
- `src/lib/`:
  - `api.ts`: cliente de `/api`.
  - `rarity.ts`: rareza → tier del juego.
  - `routes.ts`, `release-icons.ts` y `text.ts`.
- `src/styles.css`: estilos base. `src/styles/theme.css`: tokens, tema D1/D2, animaciones y reduced-motion. Se carga después.
- `netlify/functions/`: API con PostgreSQL (Neon).
- `scripts/`: sincronización con los manifiestos de Bungie. Los ejecuta el usuario con su clave.
- `database/init.sql`: esquema.


## Tema D1 / D2
`App.tsx` pone `<html data-era="d1|d2">`. El selector de la cabecera tiene tres opciones:
- **AUTO** (por defecto): sigue al juego. `/destiny…` → `d1`; el resto → `d2`.
- **D1** / **D2**: fuerzan ese estilo en toda la web, por ejemplo el estilo de D1 dentro de D2.

Se guarda en `localStorage["archivo:era"]`.

**Calco de la UI:** la referencia es [docs/referencias-ui/SPEC-UI.md](docs/referencias-ui/SPEC-UI.md), con medidas a 1080p y capturas. Los tokens `--d-*` de `theme.css` salen de ahí.
- El fondo nunca es negro plano: es el arte desenfocado bajo un velo (D1 azul pizarra claro, D2 gris).
- `MenuHints` es la barra inferior de ayudas.
- La cabecera recibe `activeSection` y el título del apartado.

Cursor del juego: `GuardianCursor.tsx`, medido en las capturas: en D2 un disco oscuro con anillo interior; en D1 un disco azul con borde luminoso. Funciona con ratón; frena y se atrae hacia lo pulsable (magnetismo del menú) y oculta el cursor nativo con `html.has-guardian-cursor`.

Sin flechitas (↗ → ↓ ←) en los textos, sin tecla `ESC` dibujada y sin créditos de imagen visibles («Imagen: Bungie…» se oculta por CSS): el usuario no los quiere.

Los artes con Ken Burns siguen moviéndose despacio aunque el sistema pida reducir movimiento: el usuario lo quiere así.

Si la web muestra «Unexpected token '<'», la API devuelve HTML. Se ha abierto en `:5173` en lugar de `:8888`, o Netlify aún está arrancando o sincronizando.

También pone `data-view=<archiveMode>`.

Las variables están en `theme.css` (`--ui-*`). Fuente: Inter / Inter Tight, lo más parecido a la Neue Haas Grotesk de los menús. Estilo de cada juego:
- **D2:** plano, negro y blanco, esquinas rectas. Al pasar el cursor, contorno blanco desplazado y la casilla crece. Amarillo solo para avisos.
- **D1:** paneles azul pizarra translúcidos con degradado, títulos finos y espaciados, halo blanco-azulado.

## Colores del juego (tokens de `theme.css`)
- Rarezas:
  - Exótico `#ceae33`
  - Legendario `#522f65`
  - Raro/Peculiar `#5076a3`
  - Poco común `#366f42`
  - Común `#c3bcb4`
- Elementos:
  - Solar `#f0631e`
  - Arco `#79bbe8`
  - Vacío `#b185df`
  - Estasis `#4d88ff`
  - Filamento `#35e366`
- Tamaño mínimo de letra: **12px** (`--fs-min`).

## Accesibilidad
- Toda animación nueva debe desactivarse en `@media (prefers-reduced-motion: reduce)`, al final de `theme.css`.
- Mantén los `aria-*` existentes y el foco visible.

## Cómo añadir cosas
- **Música:** añade una línea en `src/data/soundtrack.ts` con `youtubeId` (el `?v=` de la URL) o con `src` local en `/media/audio/`.
- **Vídeo del Recorrido:** `STORY_VIDEO_BY_RELEASE` en `TimelineArchive.tsx`. Criterio: español de España, campaña completa y todas las cinemáticas. Si no hay vídeo, se muestra el arte del lanzamiento.
- **Imagen oficial de raids D2:** sale de la API (`pgcrImage`). La genera `npm run sync:raid-images` (necesita `BUNGIE_API_KEY`; el bootstrap la ejecuta solo). No hay imágenes locales de raids D2.
- **Armadura de raid:** `RaidDetail` la busca por la fuente oficial (`source_text`, de `DestinyCollectibleDefinition` en D2 y `DestinyRewardSourceDefinition` en D1) y la agrupa por clase. Si una raid no la encuentra, ajusta `armorSource` / `excludeSources` en `src/data/raids.ts`.
- **Arte animado de temporadas (GIF/webm):** el archivo va en `public/media/site-art/lanzamientos/animados/` y se añade una línea en `ANIMATED_RELEASE_ARTWORK` (`src/data/release-artwork.ts`). Si falla, se usa la imagen fija.
- **Personajes** (`/personajes/<all|destiny|destiny2>[/<id>]`, `CharacterRoster.tsx`): vendedores del manifiesto. El retrato es `largeIcon` (D2) o `vendorPortrait` (D1) y el título va en `item_type`. Para un bucle de vídeo propio, pon el clip en `public/media/site-art/personajes/` y añádelo a `src/data/character-media.ts`.
- **Personajes (lista curada):** en `src/data/characters.ts`, con nombre, papel, facción, lore propio y wiki. `aliases` enlaza con el vendedor del manifiesto para usar su retrato oficial. `image` es opcional y apunta a una imagen local tuya en `public/media/site-art/personajes/`, para los que no son vendedores.
- **Archivo del universo = Colecciones:** `CollectionsView.tsx`. Los presets van en `COLLECTION_PRESETS`. Naves, colibríes, espectros, emblemas y shaders se filtran por `item_type` con el parámetro `type` de `/api/catalog`, términos separados por `|`.
- **Sonidos del menú:** `src/lib/ui-sound.ts` los sintetiza con Web Audio, sin archivos del juego. Los conecta `UiSounds.tsx` y se silencian desde la cabecera.
- **Iconos:** los SVG propios de Director, incursión y Grimorio están en `GameIcons.tsx`.
- **Leer en voz alta:** `ReadAloud.tsx` usa la síntesis de voz del navegador (es-ES; en Edge suenan mejor las voces «Natural»). Está en `LoreReader`, `BookContext` y `Personajes`.
- **Modelos 3D:** la API no los da como malla lista. La vía oficial es la geometría TGX (`DestinyGearAssetsDefinition`) con three.js, que es un proyecto aparte. No usar modelos extraídos por terceros.
- **Re-sincronizar el catálogo:** sube `CATALOG_SYNC_VERSION` en `scripts/bootstrap.mjs`. Va por la `v19` (añade `ammo_type`: 1 principal, 2 especial, 3 pesada).
