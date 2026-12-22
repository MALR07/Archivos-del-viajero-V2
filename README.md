<div align="center">

# Archivo del Viajero

![Archivo del Viajero](archivo.png)

*Los guardianes forjan su propio destino.*

**El lore de Destiny y Destiny 2, en español, con la interfaz de los menús del juego.**

[Qué incluye](#qué-incluye) · [Cómo funciona](#cómo-funciona) · [Arrancar en local](#arrancar-en-local-paso-a-paso) · [Publicar en Netlify](#publicar-en-netlify-paso-a-paso) · [Actualizar Neon](#actualizar-la-base-de-datos-de-producción-neon) · [Comandos](#comandos) · [Estructura](#estructura)

</div>

---

## Qué incluye

| Sección | Qué encontrarás |
| --- | --- |
| **Destiny y Destiny 2** | Un portal por juego: relatos y Grimorio, mapa estelar interactivo, actividades y lanzamientos. |
| **Relatos y Grimorio** | Todo el lore oficial de Bungie (Grimorio de D1 y relatos de D2), en español cuando existe traducción oficial, con lectura en voz alta. |
| **Raids, mazmorras y asaltos** | Cada actividad con su imagen oficial, jefe final, vídeo y botín. Pestañas con los iconos oficiales de incursión, mazmorra y asalto. |
| **Lanzamientos** | Todas las expansiones y temporadas, numeradas y en orden, con su arte, cinemáticas, relatos y equipo. |
| **Crónicas** | Libros de lore, el recorrido del Guardián y la historia del universo por capítulos. |
| **Personajes (aliados)** | Vendedores y personajes clave con retrato, papel, facción, historia y su cita. |
| **Enemigos** | Casi 3000 enemigos con nombre, raza, facción (con su icono: Legión Roja, Casas de los Caídos, Colmena de Oryx…), imagen y lore. Jefes de raid incluidos. |
| **Archivo del universo** | Colecciones al estilo del juego: armas (principal, especial y pesada), armaduras, espectros, colibríes, naves, emblemas y shaders, con filtros. |
| **Visor 3D** | Exóticos y legendarios de D2 con su modelo oficial: tintes, cristal de las miras, brillos y auras de color. Las armaduras se muestran sobre un maniquí. |
| **Todo conectado** | Cada ficha enlaza con la historia, los aliados, los enemigos, el Grimorio y las armas relacionadas («Conectado con»). |
| **Radio** | Mini reproductor con la banda sonora de cada juego y temporada. |

La interfaz imita los menús de Destiny 2: fondos desenfocados, casillas de inventario con colores de rareza, cursor propio y sonidos de menú, que se pueden silenciar.

> Proyecto comunitario hecho por y para fans, sin ánimo de lucro, no oficial y sin afiliación con Bungie. Destiny, sus textos, iconos e ilustraciones pertenecen a Bungie, Inc. y se muestran con fines divulgativos a partir de su API pública. Cualquier titular puede pedir la retirada de un elemento.

## Cómo funciona

```text
 Bungie (API y manifiestos)
         |
         |  scripts de sincronización (con tu BUNGIE_API_KEY)
         v
 PostgreSQL  (local en Docker / Neon en producción)
         |
         |  Netlify Functions  (/api/...)
         v
 Web en React  (Vite + TypeScript)
         |
         |  el visor 3D descarga los modelos directamente de bungie.net
         v
 Tu navegador
```

1. **Los datos salen de Bungie.** Los scripts de `scripts/` descargan los manifiestos oficiales de Destiny 1 y Destiny 2, en inglés y español, y los guardan en PostgreSQL. La clave de Bungie solo se usa en el servidor.
2. **La API es propia.** Las Netlify Functions (`netlify/functions/`) leen la base de datos y responden a la web en `/api/...`.
3. **La web es React.** Pide los datos a esa API y los muestra. Algunos contenidos son editoriales y viven en el propio repositorio: música, actividades, personajes, enemigos y arte local.
4. **El visor 3D no guarda modelos.** La base de datos solo guarda los nombres de archivo. El navegador descarga la geometría oficial desde bungie.net. Si un objeto no tiene modelo, se muestra su imagen con la etiqueta «Vista 2D · sin modelo 3D».

### Stack

- **Frontend:** React 18, TypeScript estricto y Vite 6.
- **API:** Netlify Functions (Node.js).
- **Datos:** PostgreSQL 17 en local (Docker) y [Neon](https://neon.tech) en producción.
- **Despliegue:** Netlify (web y funciones) más una GitHub Action para actualizar Neon.

## Arrancar en local (paso a paso)

Solo necesitas **Docker Desktop**. No hace falta instalar Node ni PostgreSQL.

1. **Crea tu `.env`.** Copia `.env.example` como `.env` y rellena `BUNGIE_API_KEY` con tu clave de [bungie.net/developer](https://www.bungie.net/en/Application). Con Docker no hace falta `DATABASE_URL`: `compose.yaml` ya apunta a la base local.
2. **Arranca todo:**

   ```sh
   docker compose up --build
   ```

3. **Espera a la primera sincronización.** La primera vez descarga los manifiestos de Bungie y llena la base de datos, y tarda unos minutos. En los siguientes arranques solo sincroniza lo que haya cambiado.
4. **Abre <http://localhost:8888>.**
5. **Si cambias código y no lo ves:** en Windows, Vite dentro de Docker no siempre detecta los cambios. Reinicia el contenedor y recarga con **Ctrl+F5**:

   ```sh
   docker compose restart app
   ```

> Si la web muestra «Unexpected token '<'», la API está devolviendo HTML. O se ha abierto en `:5173` en vez de `:8888`, o Netlify aún está arrancando o sincronizando.

## Publicar en Netlify (paso a paso)

1. **Conecta el repositorio** de GitHub a un sitio de Netlify. `netlify.toml` ya lleva la configuración de compilación, funciones, cabeceras de seguridad y rutas.
2. **Añade las variables** en *Site configuration*, *Environment variables*:
   - `DATABASE_URL`: la cadena de conexión de Neon (con SSL).
   - `BUNGIE_API_KEY`: tu clave de Bungie.
3. **Sube los cambios a GitHub.** Netlify ejecuta `npm run build`, que comprueba los tipos (`tsc --noEmit`) y compila con Vite.
4. **Si el despliegue falla**, abre el log del deploy en Netlify. El error más habitual es `error TS6133 … is declared but its value is never read`, una variable o un import sin usar. TypeScript está en modo estricto y cualquier resto sin usar rompe la compilación.

> Netlify **no** actualiza la base de datos al desplegar. Para eso está el paso siguiente.

## Actualizar la base de datos de producción (Neon)

Hazlo cuando cambie la versión de alguna sincronización en `scripts/bootstrap.mjs`, por ejemplo al subir `CATALOG_SYNC_VERSION`.

1. **La primera vez, añade los secretos** en GitHub: *Settings*, *Secrets and variables*, *Actions*, *New repository secret*:
   - `DATABASE_URL`: la misma cadena de Neon que usa Netlify.
   - `BUNGIE_API_KEY`: tu clave de Bungie.
2. **Lanza la acción:** pestaña **Actions**, **«Actualizar base de datos (Neon)»**, **Run workflow**.
3. **Elige el modo:**
   - **bootstrap** (recomendado): crea las tablas o columnas nuevas y ejecuta solo las sincronizaciones pendientes.
   - **catalogo**: fuerza de nuevo el catálogo de D1 y D2, los modelos 3D y las temporadas de cada objeto.
4. **Espera a que termine**, entre 10 y 40 minutos según lo que haya pendiente, y recarga la web.

No borra datos: solo añade y actualiza.

## Variables de entorno

| Variable | Para qué | Nota |
| --- | --- | --- |
| `DATABASE_URL` | Web y sincronización | En Neon, la cadena con SSL que te da Neon. |
| `BUNGIE_API_KEY` | Sincronizar los manifiestos | Solo se usa en el servidor; nunca llega al navegador. |
| `OPENAI_API_KEY` | Traducción bajo demanda | Opcional. |
| `OPENAI_MODEL` | Traducción bajo demanda | Opcional; por defecto `gpt-4o-mini`. |

Nunca subas `.env` al repositorio. Si una clave se filtra en un chat, una captura o un commit, revócala y genera otra.

## Comandos

Con Docker, antepón `docker compose exec app` a cada comando (por ejemplo, `docker compose exec app npm run sync:lore`).

```sh
npm run dev:netlify        # Web + funciones (lo que arranca Docker)
npm run build              # Comprobar tipos y compilar (lo que ejecuta Netlify)
npm run db:init            # Crear o actualizar tablas e índices
npm run bootstrap          # Esquema + sincronizaciones pendientes (lo que hace la Action)
npm run sync:lore          # Relatos de Destiny 2
npm run sync:d1            # Grimorio de Destiny 1
npm run sync:catalog:d1    # Catálogo de Destiny 1
npm run sync:catalog:d2    # Catálogo de Destiny 2
npm run sync:lore-groups   # Libros, categorías y lanzamientos
npm run sync:release-items # Objetos de cada lanzamiento
npm run sync:item-seasons  # Temporada de cada objeto
npm run sync:raid-images   # Imagen oficial y nombre en español de las actividades
node scripts/sync-gear-assets.mjs  # Referencias a los modelos 3D (tabla gear_assets)
```

## Estructura

```text
src/
  App.tsx               Estado y navegación ("router" manual)
  components/           Una vista por archivo (portal, raids, enemigos, visor 3D…)
  data/                 Datos editoriales: música, actividades, personajes, arte
  lib/                  Cliente de la API, rutas, lector de modelos 3D (tgx.ts)…
  styles.css            Estilos base
  styles/theme.css      Tema de los menús de Destiny, rarezas y animaciones
netlify/functions/      API (/api/...) sobre PostgreSQL
scripts/                Sincronización con los manifiestos de Bungie
database/init.sql       Esquema de la base de datos
data/                   Índices editoriales (lanzamientos, libros, objetos)
public/data/            Enemigos e historia (JSON)
public/media/           Arte, iconos, portadas, audio y vídeos locales
.github/workflows/      Acción para actualizar Neon
```

## Añadir contenido

- **Música:** una línea en `src/data/soundtrack.ts` con el `youtubeId` del vídeo.
- **Personajes:** `src/data/characters.ts` (nombre, papel, facción, lore e imagen).
- **Actividades:** `src/data/activities.ts` (mazmorras y asaltos) y `src/data/raids.ts`.
- **Imágenes propias:** en `public/media/site-art/<sección>/`, en WebP o JPEG optimizado.
- **Vídeos de un lanzamiento:** `src/data/media.ts`, enlazados por `releaseSlug`.

Las normas de trabajo del proyecto están en [CLAUDE.md](CLAUDE.md) y el estado de cada fase en [PLAN.md](PLAN.md).

## Límites conocidos del visor 3D

- Bungie no publica modelo para algunos objetos (por ejemplo, Verdad). En esos casos se ve la imagen 2D.
- La versión «mobile» de los modelos no indica qué zonas de una pieza llevan el color principal o el secundario del tinte. Algún arma, como La Carga de Izanagi, puede salir con una zona del color que no toca.
- Las auras y los efectos se mueven en el juego. Aquí son una aproximación fija.
