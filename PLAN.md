# PLAN · Rediseño "calco" de los menús de Destiny

Objetivo: que el Archivo del Viajero se sienta como los menús de Destiny 1 y Destiny 2. Eso significa:
- artes vivos y animaciones de juego;
- un inventario fiel;
- un inspector de objetos;
- música;
- un mapa estelar con vida;

y todo sin romper lo existente.

Leyenda: ✅ hecho · 🟡 parcial / pendiente de probar · ⏳ pendiente

## Fase 0 · Limpieza y base ✅
- ✅ Borrados ~35 MB de originales sin uso. Ya tenían copia `.optimized` o no se referenciaban:
  - `archivo.png`, `carga.gif`
  - `cosmodoromoi.png`, `lina.png`, `TowerPlaza.png`
  - `age-of-triumph-art.jpg`, `the-dark-below-hd.jpg`, `the-taken-king-hd.jpg`, `desertores.jpg`
  - `root-of-nightmares-d2.jpg`, `salvations-edge-d2.jpg`
- ✅ Eliminado el ternario muerto `catalogRarities` de `App.tsx` (ahora es la constante `CATALOG_RARITIES`).
- ✅ Rareza "Peculiar" sin estilo → `src/lib/rarity.ts` la normaliza a tier `rare`.
- ✅ Colores de rareza del juego: el exótico pasa a dorado `#ceae33`, antes era morado.
- ✅ Letra mínima de 12px en todo `styles.css`. Token `--fs-min`.
- ✅ `prefers-reduced-motion` completo en `theme.css`.
- ✅ README: corregido el aviso legal (línea 18) y actualizado lo del vídeo, la música, la carga y las raids.
- ⏳ Recomprimir los medios pesados. No hay ffmpeg en el host; lo hace el usuario:
  - `public/media/audio/audio_d1-obita.mp3` (57 MB). Pasarlo a 128 kbps:
    `ffmpeg -i audio_d1-obita.mp3 -b:a 128k audio_d1-obita.mp3`
    Ocupará unos 6–8 MB.
  - `public/media/videos/{titan,hechicero,cazador}.mp4` (≈60 MB). 720p H.264 sin audio:
    `ffmpeg -i titan.mp4 -vf scale=-2:720 -c:v libx264 -crf 28 -preset slow -an titan.mp4`
- ⏳ Mover la documentación larga del README a `docs/`. Opcional.
- ⏳ Partir `App.tsx` (~1100 líneas) en `routes/` + hooks (`useArchiveRoute`, `useCatalogQuery`). No hay prisa; hazlo cuando se pueda compilar y probar.

## Fase 1 · Identidad D1 / D2 ✅🟡
- ✅ `src/styles/theme.css` con tokens `--ui-*`, `--tier-*` y `--el-*`.
- ✅ `<html data-era>`: el estilo sigue al juego que se explora. En las páginas generales se cambia con el selector D1/D2 de la cabecera.
- ✅ Cursor circular de Destiny (solo con ratón).
- ✅ D2: contorno blanco desplazado al pasar el cursor. D1: brillo azulado y borde dorado.
- 🟡 Revisar en Docker cada vista en los dos estilos y ajustar contrastes.
- ⏳ Tipografía más fiel: D2 usa Neue Haas Grotesk y D1 una similar. Ahora se usan Jost y Rajdhani; valorar otra fuente libre parecida.

## Fase 2 · Animaciones de menú y artes vivos ✅
- ✅ Entrada de secciones (`menu-in`) y rejillas con entrada escalonada.
- ✅ Línea de escaneo bajo los títulos.
- ✅ Ken Burns lento en:
  - la portada y los portales D1/D2;
  - las cabeceras de juego;
  - las raids, las fichas de lanzamiento y el Recorrido.
- ✅ Polvo estelar en la portada y respiración de la luz.
- ✅ Ficha lateral con entrada tipo cajón; panel de música con "pop".

## Fase 3 · Pantalla de carga ✅
- ✅ `carga.gif` (3,7 MB) sustituido por `GhostLoader`, un Espectro en SVG con fragmentos que giran y anillo de progreso.
- ⏳ Opcional: pantalla de "viaje" a pantalla completa al cambiar de juego (como el vuelo en órbita).

## Fase 4 · Elige tu leyenda ✅🟡
- ✅ El vídeo se recorta a pantalla completa (cover + escala) y se funde con máscara radial: adiós al borde negro.
- ✅ Esquinas de visor y animación de entrada.
- ✅ Las opciones de clase se iluminan con el color de su clase.
- ⏳ Mostrar las tres guardianas a la vez (una de cada clase) en una fila tipo "selección de personaje". Hace falta que el usuario grabe o recorte tres clips o imágenes con fondo limpio, mejor PNG/WebM con transparencia. Cuando existan, añadirlos en `CLASS_PREVIEW_VIDEOS` / `CLASS_ICONS`.

## Fase 5 · Música ✅🟡
- ✅ `MusicPlayer` en la cabecera: lista por juego y temporada, reproducir/pausar/parar, volumen (30 % por defecto).
- ✅ Funciona con ficheros locales o con YouTube a través de un iframe oculto y `postMessage`, compatible con la CSP.
- 🟡 Rellenar `src/data/soundtrack.ts` con los IDs de YouTube de cada temporada. Los grupos vacíos no se muestran.
- ⏳ Recordar la última pista o volumen (localStorage).

## Fase 6 · Inventario del universo ✅🟡
- ✅ Casillas tipo D2: fondo y borde con el color de la rareza, franja inferior y brillo al pasar el cursor; los exóticos "respiran".
- ✅ Ficha emergente al pasar el cursor, con la cabecera del color de la rareza, el tipo y el texto de ambientación.
- ✅ La ficha del objeto (`CatalogReader`) lleva la cabecera del color de la rareza, como la pantalla de inspección.
- ⏳ Revisar qué objetos "no son según el juego". Opciones: filtrar los `itemType` que no son equipo real (shaders, ornamentos, dummies) en `scripts/catalog.mjs` o en la consulta de `netlify/functions`, y resincronizar. Hace falta acordar la lista con el usuario.
- ⏳ Mostrar el elemento (Solar, Arco…) si se añade `defaultDamageType` al catálogo. Requiere una columna nueva y resincronizar.

## Fase 7 · Inspector 3D 🟡
- ✅ `InspectViewer` pseudo-3D:
  - usa el render oficial del objeto (`screenshot` del manifiesto, guardado como `imageKind: "artwork"`);
  - se gira arrastrando y se centra con doble clic;
  - balanceo en reposo, halo, suelo holográfico, reflejo y destello.
- ✅ Se activa en exóticos y legendarios (armas y armaduras) y en todo el botín de raid (`largeArtwork`).
- ✅ 3D real (primera versión): geometría TGX oficial (`DestinyGearAssetsDefinition`) cargada desde bungie.net con un visor WebGL2 propio, sin dependencias. Exóticos y legendarios de D2 (incluye raid); si falla, vuelve al inspector de imagen. Pendiente: tintes/shaders reales (gear JS `default_dyes`), normal maps y variantes femeninas.
- ⏳ D1: los objetos de D1 no tienen `screenshot` en muchos casos; el inspector cae al icono.
- 🟡 Materiales del visor 3D (`GearModelViewer`), pendiente de comparar con el juego:
  - Ranura del tinte por `gear_dye_change_color_index` (comprobado con capturas oficiales): armaduras `[0,0,1,1,2,2,3,3]`, armas `[1,1,0,0,2,2,3,3]`; par = cara principal, impar = secundaria.
  - Gearstack (subido sin premultiplicar): R = oclusión, G = rugosidad, A = máscara de tinte (≥40) y desgaste (`(A-48)/207`); B = recorte por transparencia (<32, solo piezas con bandera 0x8) y emisivo (`(B-40)/215` si >40).
  - Qué se dibuja lo decide `stage_part_offsets` (24 fases): 0 metal, 1-2 calcomanías, 6 calcomanías de luz, 7 transparentes (cristal de miras, pinlights, efectos), 16 retícula. El resto son copias para sombras, profundidad o distorsión y no se dibujan. En la fase 7, cristal = `cubemap|clear_coat|lens|glass`; humo, nebulosas y ondas animadas son «auras»: un halo tenue con el color emisivo del tinte, que se apaga en los planos vistos de canto (Bobina de Wardcliff).
  - Remaps de Bungie: `[base, pendiente, mín, máx]` → `mix(mín, máx, saturate(base + pendiente·x))` (deducido de los datos).
  - `material_params`: x = detalle de color, y = detalle de relieve, z = metal (deducido).
  - Mapa de normales, texturas de detalle de los tintes (`dye_index_set`, en REPEAT) y reflejos de estudio.
  - Piezas de efecto (luces, energía, retículas): partes con texturas fijas `vfx_…` o geometrías sin planchas (p. ej. región 17). Se dibujan en una segunda pasada aditiva, sin escribir profundidad, con el emisivo del tinte (blanco cálido si es blanco puro o negro). No cuentan para el encuadre.
  - El brillo emisivo de las piezas normales sale del canal B del gearstack. Falta el color exacto de los efectos: la rampa `vfx_funky_gradients` es gris.
  - La API no trae más datos que estos: `content` solo tiene geometry, textures, dye_index_set y region_index_sets, y todo se descarga ya.
- ✅ Revisado a 22-12-2026 contra capturas oficiales: Susurro del Gusano, Brote Perfeccionado, Dulce Negocio, Simulador Durmiente, Lumina, Disparo Solar, La Carga de Izanagi, Espino, As de Picas, Halcón Nocturno Celestial y Corona de Tempestades. La esfera de Brote y la mancha verde de Dulce Negocio eran humo animado; el cañón de Susurro y el de Izanagi se perdían por clasificar mal las piezas.
- ⏳ Luz Dura (227756207) no tiene geometría en `gear_assets`: muestra el inspector de imagen.
- ⏳ Sin modelo por parte de Bungie: 1369 de 20156 entradas de `DestinyGearAssetsDefinition` tienen `content` vacío (p. ej. Verdad, 1201830623). No hay arreglo posible sin assets de terceros.
- Auras: con color emisivo propio del tinte, intensidad alta en armaduras (Corazón de la Luz más Íntima) y suave en armas (la esfera SIVA de Brote); sin color, halo tenue.
- Manos y cuello genéricos (`player_gloves_*`, `collar_*`, archivo sin planchas): pieza teñida, no efecto.
- Límite conocido: la geometría «mobile» no indica qué zonas de una pieza van con la cara principal o la secundaria del tinte (`dyeslot` viene vacío; R/G/B/A del gearstack y la normal no lo codifican). Por eso La Carga de Izanagi sale con el receptor claro y el As de Picas con la parte baja del cañón clara.

## Fase 8 · Mapa estelar vivo ✅
- ✅ Capas encima de la carta: estrellas a la deriva con parpadeo (dos planos), tres órbitas inclinadas con un "satélite", barrido de radar y viñeta.
- ✅ Los puntos laten con un "ping".
- La carta no se mueve, para que los puntos sigan en su sitio.

## Fase 9 · Imágenes de raids D2 🟡
- ✅ `scripts/sync-raid-images.mjs` (`npm run sync:raid-images`): lee `pgcrImage` de `DestinyActivityDefinition` y genera `src/data/raid-pgcr.generated.ts`.
- ✅ `getRaidArtwork` usa la imagen del juego si existe y la local como respaldo (`fallbackSrc`).
- ⏳ El usuario lo ejecuta con su `BUNGIE_API_KEY` y revisa el resultado.

## Fase 10 · Grimorio, libros y lanzamientos unificados 🟡
- ✅ Mismos bordes, radio, panel y hover (según D1/D2) en tarjetas de lore, lanzamientos, libros, raids y destinos.
- ⏳ Unificar la estructura interna (cabecera con icono, título, contador y CTA) en un componente común `ArchiveTile`.

## Fase 11 · Recorrido ✅
- ✅ Si un lanzamiento no tiene vídeo de campaña (actualización o sin vídeo válido en español de España), muestra su arte con la nota "SIN VÍDEO DE CAMPAÑA". Si no hay arte, muestra su emblema.
- ⏳ Ir añadiendo vídeos en `STORY_VIDEO_BY_RELEASE` según se encuentren.

## Qué probar en Docker tras estos cambios
1. `npm run build` sin errores de TypeScript. Aquí no se pudo compilar.
2. Selector D1/D2: en la portada cambia el estilo; dentro de `/destiny` y `/destiny2` queda fijo.
3. Música: abrir el panel, reproducir "Órbita", cambiar el volumen, parar.
4. Universo:
   - casillas con los colores de rareza;
   - ficha emergente al pasar el cursor;
   - abrir un exótico → inspector que gira.
5. Raids D2 → botín → inspector.
6. Mapa estelar D1 y D2: animaciones y clics en los puntos.
7. Elige tu leyenda: el vídeo ya no tiene franjas negras.
8. Recorrido: los lanzamientos sin vídeo muestran una imagen.
9. Con "reducir movimiento" activado en el sistema, no debe haber animaciones.

## Fase 12 · Personajes, voz y datos oficiales 🟡
- ✅ `/personajes`: pantalla de vendedor con el retrato del manifiesto, una animación en reposo, el diálogo escribiéndose solo, «Escuchar» y la lista por juego. Requiere el catálogo `v17`.
- ⏳ Bucles de vídeo por personaje (los aporta el usuario) en `src/data/character-media.ts`.
- ✅ Armadura de raid por fuente oficial y por clase (`source_text`).
- ✅ Imágenes de raids D2 desde la API (`pgcrImage`); se borraron las locales.
- ✅ Botón «Escuchar» (voz es-ES del navegador) en el Grimorio, los relatos, los libros y los personajes.
- ✅ Soporte de GIF/webm animados para el arte de temporadas (`ANIMATED_RELEASE_ARTWORK`).
- ✅ Mapa estelar con parallax al mover el ratón y deriva continua (D1 y D2).
- ✅ Se ocultan los créditos de imagen y se quita la tecla ESC.
- ⏳ UI 1:1 de D1 y D2: hacen falta capturas de pantalla de referencia en `docs/referencias-ui/`.
- ⏳ Modelos 3D: la vía oficial es TGX + three.js (proyecto aparte).
- ✅ Aliados con su icono del juego (`src/data/ally-icons.ts`: estandarte del mapa o rombo de vendedor de D2; si no, el de su facción).
- 🟡 Enemigos: icono oficial de especie de D1 (`DestinyEnemyRaceDefinition`, `src/lib/race-icons.ts`) para Caídos, Colmena, Vex, Cabal y Poseídos.
- ✅ Iconos SVG de especies y facciones enemigas de `justrealmilk/destiny-icons` (CC0, el usuario dio la fuente): `public/media/site-art/enemigos/iconos/`, `src/lib/enemy-factions.ts`. Colmena, Vex y Escoria con SVG; Caídos, Cabal y Poseídos con el oficial de D1. Facción por enemigo (casas caídas, Banda de la Araña, Legión Roja, Progenie de Crota) deducida de su ficha.
- ✅ Más iconos del mismo paquete: Horrores (`arrivals`), Pesadillas (`shadowkeep`), Casa de la Salvación (`beyond-light`), Empalmadores/SIVA (`splicer`), Imperio Cabal (`the-chosen`), Nacidos de la Ira / Xivu Arath (`the-hunt`).
- ✅ Nombres oficiales de es-ES (comprobados en el manifiesto de D2): Repudiados (no Despreciados), Horrores (no Pavor), Lacayo (Thrall), Maga (Wizard), Sirviente (Servitor), Aguijón (Shank), Torturador (Tormentor), Subyugadora. Corregidos en `enemies.json` (743 fichas).
- ⏳ Sin icono: Otros, Casa del Exilio y legiones Cabal menores (Legión Sombría…). Sin imagen: Blight (solo existe la carta del grimorio).

## Fase 13 · Calco SPEC-UI (apartado 8) 🟡
- ✅ 1. Fondo y velo por era (arte desenfocado + velo; D1 claro, D2 gris).
- ✅ 2. Cabecera de 96px: D1 en minúsculas con línea de 2px y caja del jugador; D2 con título del apartado y pestañas en mayúsculas.
- ✅ 3. `MenuHints`: barra inferior de ayudas.
- ✅ 4–5. Casillas de 96/100px, solo icono con ratón, ficha emergente con las medidas de 2.3 y 4.5.
- ✅ 6. Mapa estelar: pan con rAF, etiquetas espaciadas (Cinzel en D2), órbitas, título de ubicación en D1, rombos y hexágonos en D2, entrada con fundido desde negro.
- ✅ 7. Personajes como la pantalla de Eris Morn.
- ✅ 8. Recorrido con el estilo «The Fate Saga».
- ✅ 9. Incursiones con el estilo «Leyendas».
- ✅ 10. Movimiento reducido.
- ✅ Cursor recalibrado con las capturas.
- ⏳ Comparar en `:8888` con las capturas y ajustar.
