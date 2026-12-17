# SPEC-UI · Calco de los menús de Destiny 1 y Destiny 2

Especificación escrita a partir de capturas reales a 1920×1080 (Game UI Database), de vídeos de YouTube y de medidas tomadas píxel a píxel.
Está pensada para que el modelo de VS Code la implemente **sin tener que ver las imágenes**. Las imágenes están en esta misma carpeta por si quieres comprobar algo.

Reglas del proyecto que siguen en vigor (ver `CLAUDE.md`): cambios aditivos, estilos nuevos en `src/styles/theme.css`, letra mínima 12px, toda animación nueva se desactiva en `prefers-reduced-motion`, nada de flechas en los textos, TypeScript estricto.

**Cómo leer las medidas.** Todas están en píxeles de una pantalla de 1920×1080. Para pasarlas a CSS responsive: `px / 19.2 = vw` y `px / 10.8 = vh`. Usa `clamp(mínimo, Xvw, máximo)` cuando sea texto.
Las marcadas con **(medido)** salen de muestrear la captura; las marcadas con **(aprox.)** están estimadas a ojo con un margen de ±10 %.

---

## 0. Índice de capturas

| Carpeta | Qué hay |
|---|---|
| `vistas_clave/` | Las 12 pantallas más importantes de D1 y D2 (personaje, ficha de arma, inspección, inventario, vendedor, subclase, ajustes, triunfos, mapa de zona). |
| `D1_mapa_movimiento/` | Fotogramas del mapa estelar de D1: órbita, sistema solar, Tierra, Marte y los dos fotogramas de transición. |
| `D1_video_review/` | Órbita, personaje con ficha, progreso/misiones y ajustes de D1 (vídeo de análisis UX). |
| `D2_video_final/` | **La UI más reciente de D2** (actualización final «Monument of Triumph»): título, director antes y después, línea temporal de la saga, Leyendas, Principios (Tenets), órbita con anuncios, colecciones. |
| `referencias-ui-capturas.zip` (si lo guardaste) | Las 127 capturas completas de Game UI Database, con su categoría en el nombre. |

---

## 1. Diferencia fundamental D1 / D2 (lo que hoy está mal en la web)

El tema actual usa un fondo casi negro en los dos juegos. **Eso no es así en el juego**:

- **D1 es CLARO.** Los menús son un velo azul pizarra claro y translúcido sobre la escena, con un degradado de izquierda (más claro) a derecha (más oscuro). Medido en la pantalla de personaje: izquierda `#71919c`, derecha `#375c71`, arriba con tinte de la escena `#7c9dac`. El texto es blanco y gris azulado. No hay negro salvo en la barra inferior de botones.
- **D2 es GRIS OSCURO TRANSLÚCIDO, no negro.** El fondo es la escena desenfocada con un velo gris cálido: `#6c5f52` (izquierda, zona iluminada) a `#454544`/`#52514e` (resto) (medido). En el director y en las listas, el velo es más oscuro (≈ `rgba(10,12,16,.55)`) pero siempre se ve el arte detrás.

**Acción:** cambiar `--ui-bg` y el fondo de `body` en `html[data-era="d1"]` por el velo claro, y en `d2` usar un velo gris sobre arte, no negro plano. Detalle en el apartado 7.

---

## 2. DESTINY 1

### 2.1 Estructura común de todas las pantallas de menú

```
┌──────────────────────────────────────────────────────────────────────┐
│ [L1] roster  progress  character  inventory  settings [R1]  ┌──────┐ │ barra superior 96px
│─────────────────────────────────────────────────────────────│emblema│ │ línea 2px clara
│                                                             └──────┘ │
│                        CONTENIDO                                     │
│                                                                      │
│▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓ (B) Dismiss ▓▓▓▓│ barra inferior 84px negra
└──────────────────────────────────────────────────────────────────────┘
```

- **Barra superior** (medido): alto ≈ 96px. Fondo: banda translúcida un poco más oscura que el velo. Termina con una **línea horizontal de 2px** `#929e9e` (≈ `rgba(220,235,240,.55)`) que cruza toda la pantalla.
- **Pestañas en minúsculas** (¡en D1 van en minúscula!): `roster · progress · character · inventory · settings`. En español: `escuadra · progreso · personaje · inventario · ajustes`. Tamaño ≈ 26px, peso 400, espaciado normal. Inactivas: blanco al 45 %. Activa: blanco al 100 % con una **barra de 3px blanca debajo**, del ancho de la palabra, pegada a la línea de 2px.
- Separación entre pestañas ≈ 40px. Empiezan en x ≈ 165px. A los lados, iconos pequeños de los gatillos (L1/R1) en gris; **en la web no los pongas** (es la misma idea que «sin tecla ESC»).
- **Caja del jugador** (arriba a la derecha, medido): x 1340–1815, y 48–139 (≈ 475×91px). Fondo `#324b48` (verde azulado oscuro) con el emblema a la izquierda (cuadrado 91px). Nombre en blanco 30px peso 400. A la derecha, el **nivel** «40» en 52px peso 300, y debajo la **Luz** «✦225» en 24px color `#e5d14a`.
- **Barra inferior** (medido): alto ≈ 84px, color `#030305` casi negro, opaca. A la derecha, ayudas de botón: icono circular de 22px + texto 22px blanco al 85 %. Ej.: «Mostrar tipos de daño», «Salir».
- **Fondo**: velo azul pizarra (apartado 1) + **retícula de cruces «+»** muy tenues (blanco al 6–8 %, trazo 1px, brazo 10px) cada ≈ 100px, solo en la zona de casillas vacías. Y el **símbolo de la clase gigante** (triángulos del hechicero, etc.) en blanco al 6 % detrás del personaje.

### 2.2 Pantalla de Personaje (`character`)

Referencia: `vistas_clave/D1_personaje.jpg`.

- Personaje en 3D centrado (en la web: el retrato/vídeo de clase).
- **Columna izquierda** (x ≈ 465px): Subclase (casilla grande ≈ 122px) y debajo, en vertical: **Principal, Especial, Pesada**, luego un botón «▼» para ver más (Espectro, Emblema, Shader, Nave, Colibrí). Junto a la subclase: el nivel «40» (≈ 96px, peso 300, `#a5b8bf`) y debajo «⧉ 1670» (experiencia) en 26px.
- **Columna derecha** (x ≈ 1350px): **Casco, Guanteletes, Pecho, Piernas, Objeto de clase, Artefacto** (y Espectro en el año 2). A su izquierda la **Luz** «✦225» en 58px `#e5d14a` y debajo tres estadísticas en columna: **Intelecto, Disciplina, Fuerza**, cada una con su icono (24px) y el número (22px) debajo con una rayita discontinua.
- **Casilla de equipo** (medido): **100×100px**, separación vertical 25px (paso 125px). Borde **2px `#f9e052`** (dorado) en las casillas equipadas. Imagen del icono a sangre. Sin esquinas redondeadas.
- Al seleccionar una casilla, a su izquierda aparece una **fila de las otras 9 opciones** (hasta 3×3) con título en versalitas «ARMAS PESADAS» (22px, peso 600, `#ffffff` al 70 %) y una línea fina encima. Las casillas vacías se ven como cruces «+».

### 2.3 Ficha emergente de objeto (tooltip) D1

Referencia: `vistas_clave/D1_personaje_ficha_arma.jpg` y `D1_video_review/D1yt_02_personaje_ficha_arma.jpg`.

- Ancho ≈ **504px**. Aparece pegada a la casilla, a su derecha y centrada en vertical.
- **Cabecera** (≈ 108px de alto) del color de la rareza. Raro medido: `#577c99`. Legendario: `#522f65`. Exótico: `#ceae33` (con texto oscuro). Poco común: `#366f42`. Común: `#c3bcb4`.
  - Nombre en **MAYÚSCULAS**, 34px, peso 700, blanco.
  - Debajo el tipo («Lanzacohetes»), 24px, peso 400, blanco al 75 %.
  - A la derecha, la rareza («Raro») en 22px, blanco al 45 %, y arriba a la derecha un icono pequeño (marca de bloqueo/clase).
- **Cuerpo**: fondo `#26323e` (medido) al 95 %.
  - «Requiere nivel 38», 22px, blanco al 80 %.
  - **Valor de ataque/defensa**: icono de daño (estrella de 8 puntas para cinético, color del elemento si lo tiene) + número **224** en 64px peso 300 **color `#8fd0ff`** (azul claro) + «ATAQUE» en 24px del mismo azul.
  - Frase de ambientación en cursiva, 22px, blanco al 80 %.
  - Separador: línea 1px `rgba(255,255,255,.18)`.
  - **Estadísticas**: etiqueta alineada a la derecha (24px, peso 600, blanco) en una columna de ≈ 170px, y a su derecha la **barra**: alto 22px, ancho 250px, fondo `#2b3238`, relleno `#eaebed`. La última fila («Cargador 3») es un número, no barra.
  - Ventajas: icono circular 36px + texto 22px.
- **Pie**: franja `#181f25` de 40px con «△ Detalles» alineado a la derecha.
- Animación al aparecer (aprox.): opacidad 0 a 1 y desplazamiento 8px horizontal en 120ms, `ease-out`.

### 2.4 Inspección de objeto (pantalla completa)

Referencia: `vistas_clave/D1_inspeccion_arma.jpg`.

- Fondo: velo azul pizarra con **anillos concéntricos** muy tenues centrados detrás del arma.
- Arriba a la izquierda (x 255, y 85): icono del objeto 96px + nombre «OMOLON TEST FR1» en **72px peso 700 mayúsculas** blanco + icono de rareza a la derecha. Debajo el tipo en 32px mayúsculas peso 400 blanco al 85 %.
- Descripción 22px cursiva y una línea de ayuda 22px.
- Línea separadora de 1px que llega hasta x ≈ 1290px.
- Bloque de ataque a la izquierda (icono de elemento 56px + «200» 60px + «ATTACK»), y a su derecha la tabla de estadísticas (mismo estilo que el tooltip).
- **Fila de nodos de ventajas**: círculos de **96px** de diámetro, fondo azul `#2f7fc1` para los activos, gris claro para inactivos; el seleccionado con anillo blanco de 3px. Tooltip de nodo: caja `#1b222a` de ≈ 510px con título en mayúsculas.
- El arma en 3D ocupa la mitad derecha (en la web: `InspectViewer`). Logo del fabricante abajo a la derecha en blanco al 60 %.

### 2.5 Inventario (`inventory`)

Referencia: `vistas_clave/D1_inventario.jpg`.

- Debajo de la barra superior, una **franja de monedas** a todo el ancho (alto ≈ 50px, fondo `#5b7280` al 60 %): Lumen (icono cubo azul) 1136 · Marcas · otras. Números en 36px peso 300.
- **Categorías en bloques**, cada una con: icono circular a la izquierda (40px, trazo fino), **título en MAYÚSCULAS 22px peso 600**, una **línea de 2px `#a5bcc4`** que va hasta el final del bloque, y el **contador** «11/20» alineado a la derecha encima de la línea.
- Categorías que se ven en el juego: **MATERIALES (20)**, **ORNAMENTOS (12)**, **CONSUMIBLES (20)**, **MISIÓN (10)**. En `progress`: **LIBROS DE REGISTRO, MISIONES, ENCARGOS, REPUTACIÓN**.
- Casillas de **96×96px**, separación **7px**, en filas de 5. Contador de cantidad abajo a la derecha, 24px, blanco con sombra. Borde 2px blanco al 50 %.

### 2.6 Vendedor

Referencia: `vistas_clave/D1_vendedor_Eris.jpg`. Es la pantalla a la que debe parecerse `CharacterRoster`.

- Personaje en primer plano ocupando la mitad izquierda, iluminado.
- Nombre a la izquierda (x 200, y 215): **icono en rombo** de la facción (≈ 96px, fondo blanco al 20 %, borde blanco) + **«ERIS MORN» en 80px peso 400 MAYÚSCULAS** blanco.
- Columna derecha (x ≈ 1165 a 1775):
  - Descripción del personaje 22px, blanco al 85 %, 2 líneas.
  - Monedas (36px).
  - **Secciones de venta**: título en mayúsculas 22px con línea de 2px debajo («RANGO DE LA PERDICIÓN DE CROTA 5», «INTERCAMBIO DE MATERIALES»), y casillas de 90px en fila de 6 con 10px de separación.
  - Recuadro final «STOCK REFRESH 4 Days 7:59:11» con fondo blanco al 15 % y texto 26px.
- Fondo: el mismo velo claro pero aquí más gris (`#8a8f94` aprox.), con **dos franjas diagonales** blancas al 8 % arriba a la izquierda.

### 2.7 Subclase

Referencia: `vistas_clave/D1_subclase_arbol.jpg`.

- Título «STORMCALLER» 72px peso 700 + «WARLOCK SUBCLASS» 32px. Icono 96px.
- Barras de Armadura/Recuperación/Agilidad (blanco + tramo verde `#6ac46a` para el bonus).
- Rejilla de nodos circulares de **≈ 120px** en columnas separadas por **líneas verticales de 1px** blanco al 25 %. Nodo activo: relleno azul `#3c8ccc`. Nodo inactivo: blanco al 20 %. Seleccionado: anillo verde `#7bd36f` de 4px.
- A la derecha, el icono de la subclase gigante con rayos (arte animado).

### 2.8 Ajustes

Referencia: `vistas_clave/D1_ajustes.jpg`.
- Espectro en 3D en el centro. Dos columnas de **botones de 330×95px**: fondo blanco al 15 %, borde 1px blanco al 30 %, texto en mayúsculas 24px. Los de la izquierda con el texto alineado a la derecha; los de la derecha, a la izquierda (el texto «apunta» al Espectro). Subtexto 18px («Por defecto»).

---

## 3. DESTINY 1 · MAPA ESTELAR (director) y cómo se mueve

Referencias: `D1_mapa_movimiento/` (8 fotogramas) y la medición del vídeo 16553 de Game UI Database (38 s a 1080p, analizado a 6 fotogramas por segundo).

### 3.1 Niveles del mapa

1. **Órbita**: la nave sobre la Tierra. Abajo a la izquierda, botón «⊕ FIJAR DESTINO» (caja translúcida blanca al 12 %, borde 1px, texto 24px mayúsculas con espaciado 0.12em).
2. **Sistema solar**: fondo **gris carbón con textura de papel/ruido** (no negro puro, ≈ `#1d1f22` con grano), y planetas como esferas realistas de distinto tamaño:
   - Tierra grande abajo al centro (≈ 300px), Torre (≈ 130px) en el centro, Luna, Venus, Marte, el Arrecife, Vanguardia y Crisol como iconos.
   - Cada planeta tiene **órbitas finas** (círculos de 1px blanco al 12 %) a su alrededor y **líneas rectas** que lo unen con otros.
   - **Etiqueta** del destino: texto en **versalitas pequeñas (18px) con espaciado muy amplio (0.4em)**, blanco al 60 %, con un pequeño icono cuadrado delante («▣ EARTH»).
   - **Marcadores de actividad** encima de los planetas: rombo o triángulo de 36px, morado `#8e4bb8` para historia, dorado `#e4b540` para patrulla.
   - Abajo a la izquierda: **título de la ubicación** «SOLAR SYSTEM» en 40px peso 700 mayúsculas y debajo «Milky Way Galaxy, Local Group» en 22px blanco al 55 %, separados por una línea de 1px de ≈ 420px. Encima, fila de iconos circulares de 36px (bloqueos de actividades).
3. **Planeta** (Tierra, Marte…): **mapa topográfico en líneas blancas** sobre gris oscuro, con zonas y nombres en versalitas espaciadas, marcadores de actividad (estrellas `✦` naranja `#e57a3c` para patrulla, escudos azules para Asalto, etc.). Un circulito grande con la siguiente ubicación (Fobos, Muro de la Ciudad) en el borde.

### 3.2 Ficha emergente del mapa

`D1map_01_sistema_solar_tooltip.png`: caja de **≈ 380px** de ancho. **Borde superior de 3px dorado `#e4c55b`**. Fondo `#1a1d21` al 92 %. Título en mayúsculas 24px peso 700 («OLD RUSSIA, EARTH»). Texto en cursiva 20px blanco al 80 %. Pie con «⊗ Seleccionar» alineado a la derecha. Aparece a la izquierda del cursor.

En la vista de planeta (`D1map_05_tierra_tooltip.jpg`) la ficha es mayor (≈ 560px): cabecera con icono 48px + título «PATROL THE COSMODROME», subtítulo «Old Russia, Earth», fila «Level 4 Patrol · Easy», descripción, y lista con guiones.

### 3.3 Movimiento (medido)

- **En reposo el mapa no está quieto.** La diferencia media entre fotogramas en reposo es ≈ 1–1.5 sobre 255: planetas que giran muy despacio, nubes, brillo. Traducción a la web: **rotación de la textura de cada planeta** (`background-position` en bucle de 60–120 s) y un ligero **parpadeo del brillo** (opacidad 0.9–1 en 4–6 s).
- **Desplazamiento siguiendo al cursor (pan).** La cámara del mapa se mueve **a golpes cortos** cuando el cursor se acerca a un borde o a un destino:
  - Duración de cada movimiento: **0.5 a 1.2 s**.
  - Velocidad máxima medida: ≈ **360 px/s** a 1080p; típica, 60–180 px/s.
  - Curva: arranca rápido y frena suave (`cubic-bezier(.2,.7,.2,1)`, que ya es tu `--ui-ease`).
  - Recorrido máximo ≈ 6 % del ancho de la pantalla en cada eje.
  - Implementación recomendada: `transform: translate3d()` sobre la capa del mapa con un `requestAnimationFrame` que interpola hacia `(cursor - centro) * -0.06` con un factor de suavizado de **0.08 por fotograma**. Las capas de estrellas lejanas se mueven a 0.3× y las cercanas a 1×.
- **El cursor se «pega» a los destinos** (magnetismo): al entrar en un radio de ≈ 60px de un planeta, el cursor se desplaza hacia su centro y el anillo del cursor crece. Ya lo tienes en `GuardianCursor`; aplícalo también a los nodos del mapa.
- **Transición órbita a sistema solar** (fotogramas `D1map_00` y `D1map_03`): **fundido a negro en ≈ 150 ms**, aparece solo el anillo de carga del cursor en negro, y el mapa entra con **fundido de 300 ms + leve zum de 1.04 a 1** (el texto de la interfaz aparece antes que los planetas).
- **Transición sistema solar a planeta** (fotograma `D1map_04`): **fundido a negro de 200 ms**, negro con solo la interfaz (título y pie) durante ≈ 150 ms, y el mapa del planeta entra con **fundido de 300–400 ms y zum de 1.06 a 1**.
- **Al pasar el cursor por un planeta**: su órbita se ilumina (blanco del 12 % al 45 %), la esfera escala a 1.06 en 150 ms y aparece la ficha.

---

## 4. DESTINY 2 (versión más reciente: «Monument of Triumph», 2025)

### 4.1 Director (mapa de destinos)

Referencias: `D2_video_final/D2yt_03_director_final_destinos.jpg` (actual) y `D2yt_02_director_antes.jpg` (temporada anterior).

**Disposición actual:**

- Fondo: espacio con nebulosa suave y **la curva de la Tierra** iluminada en la parte inferior central (ocupa ≈ 70 % del ancho, horizonte a y ≈ 610px). Encima, una **rejilla circular** muy tenue (círculos concéntricos y radios, blanco al 6 %) centrada en la Torre.
- **Arriba a la izquierda** (x 70, y 30): icono del contenido actual (40px) + **«MONUMENT OF TRIUMPH»** en 26px peso 700 mayúsculas, espaciado 0.04em, y debajo «REWARDS PASS RANK 1» en 18px blanco al 60 % con espaciado 0.08em.
- **Arriba a la derecha**: pestañas en **MAYÚSCULAS 20px peso 500, espaciado 0.06em**: `STORE · REWARDS PASS · QUESTS · MAP · DESTINATIONS`, separadas ≈ 40px. Activa: blanco 100 % con **subrayado de 2px blanco** 10px por debajo. Inactivas: blanco al 75 %. Al final, icono de amigos + número y un icono de gatillo.
- **Destinos**: esferas realistas dentro de un **anillo fino** (1px blanco al 25 %) con un halo suave. Tamaños: Pale Heart ≈ 140px (protagonista), Neptuno/Lawless Frontier ≈ 160px, Europa ≈ 120px, resto 80–110px. La Torre va en el centro, sobre el horizonte, dentro de un **círculo con borde** (≈ 110px).
- **Etiquetas de destino**: **versalitas con remates finos y espaciado muy amplio** («E U R O P A», «T H E  P A L E  H E A R T»), 18px, blanco al 85 %, centradas bajo la esfera. Es una fuente distinta de la del resto del menú (tipo romana fina). Alternativa libre recomendada: **Cinzel** o **Marcellus SC** con `letter-spacing: .35em`.
- Debajo de la etiqueta, **iconitos de estado** de 14px (cuadrados de color turquesa `#3fb6b0`, blancos o dorados) que indican actividades.
- **Fila inferior central**: 5 **iconos hexagonales/octogonales** de ≈ 64px (Vanguardia, Crisol, Gambito, Leyendas, temporada) con borde de 2px blanco al 60 % y fondo de color (rojo para Crisol `#8a2c2a`, turquesa para el último `#1f6f78`).
- **Laterales**: rombos de 48px a media altura (izquierda y derecha) para cambiar de página.
- **Barra de ayudas** abajo a la derecha: icono de tecla (caja redondeada 20px) + texto 18px blanco al 85 %: «Anuncios · 1 amigo conectado · Invitar · Centro de temporada · Menú · Salir», separadas por barras verticales de 1px.

**Movimiento del director D2** (aprox., observado en el vídeo):
- Las esferas giran sobre sí mismas muy despacio (una vuelta en 90–180 s).
- Parallax con el cursor muy sutil: fondo 0.5 %, planetas 1.5 % del desplazamiento.
- Al cambiar de página (pestaña o rombo lateral): **fundido a negro rápido** (≈ 200 ms, `D2yt_07` y `D2yt_08` muestran el fundido cruzado entre pantallas) y la nueva vista entra con fundido de 250 ms. No hay barridos laterales.
- Hover sobre destino: el anillo pasa de 25 % a 80 % de opacidad, la esfera crece a 1.05.

### 4.2 Línea temporal «The Fate Saga» (nueva)

`D2yt_05_timeline_final.jpg`: título centrado arriba «T H E  F A T E  S A G A» (versalitas espaciadas 16px). Una **línea horizontal fina** a media altura con **hexágonos** (≈ 70px) por cada expansión, conectados con líneas verticales a su ficha: nombre en 40px peso 700 mayúsculas espaciado 0.15em («RENEGADES»), lema en 18px, iconos de actos «I II». La expansión actual lleva encima «Current Expansion» en amarillo `#e8c547`. Al final, «THE STORY CONTINUES…» en versalitas. **Esto encaja perfecto en tu `TimelineArchive`.**

### 4.3 Leyendas (actividades antiguas)

`D2yt_09_leyendas.jpg`: fondo negro con estrellas y **círculos concéntricos dorados muy tenues**. Nodos circulares (raids 110px con arte dentro y anillo con muescas; mazmorras e misiones exóticas 50px con icono). Nombre en versalitas espaciadas 18px y debajo el tipo («RAID», «DUNGEON») en 13px blanco al 45 %. **Ideal para `RaidArchive`.**

### 4.4 Pantalla de personaje D2

Referencias: `vistas_clave/D2_personaje_2020.png`, `D2_seleccion_arma_ficha.png`, `D2_personaje_ficha_armadura.png`.

- **Cabecera dorada** (medido): banda superior de **≈ 115px** con el arte del emblema; color dominante `#ad9652` a `#af8725`. Nombre «EddCoates» 34px peso 700 blanco; debajo «//SEASON RANK 1/✦750/⛉0» en 18px con espaciado 0.08em y las dos barras «//» delante. **Barra de progreso** fina de 4px `#dbca9e` bajo el nombre (≈ 380px).
- Pestañas en la cabecera: `CLAN · COLLECTIONS · TRIUMPHS · CHARACTER · INVENTORY · ⚙` en 20px peso 500 mayúsculas. Activa con subrayado de 2px.
- **Subclase**: rombo de 154px (cuadrado girado 45°) con el icono.
- **Columna izquierda** (armas): **Cinética, Energía, Potente**, y **Espectro**. **Columna derecha** (armadura): **Casco, Guanteletes, Pecho, Piernas, Objeto de clase**.
- **Casilla** (medido): **96×96px**, paso vertical 126px. Sin borde visible salvo el color de rareza del fondo del icono. Arriba a la izquierda de cada casilla, un pequeño cuadrado con el icono de elemento o de energía.
- **Poder** arriba a la derecha: «POWER» 16px y **«✦750» en 64px peso 500 color amarillo `#f5dc56`**.
- **Estadísticas** en columna con icono: en 2020 eran Movilidad, Resistencia, Recuperación, Disciplina, Intelecto, Fuerza. **En la versión actual (Edge of Fate, 2025) son: Armas, Salud, Clase, Granada, Súper, Cuerpo a cuerpo**. Usa las actuales.
- **Al seleccionar una ranura**: aparece a su izquierda una **rejilla 3×3** de las otras 9 opciones, con el título **«/ARMAS CINÉTICAS»** (con barra inclinada delante, 22px mayúsculas espaciado 0.08em). Casillas vacías con cruces «+».
- Abajo: «Estadísticas del equipo · Salir» a la derecha.

### 4.5 Ficha emergente D2

- Ancho **≈ 460px**.
- **Cabecera** del color de rareza (Raro medido `#587b96`; Poco común medido `#3c6c44`; Legendario `#522f65`; Exótico `#ceae33`). Nombre 34px peso 700 mayúsculas; tipo debajo 20px al 75 %; rareza a la derecha 20px al 45 %.
- **Cuerpo** `#191e24` (armas) o `#242d25` (tono de la rareza muy oscurecido). Fila de poder: **«755» en 56px peso 600** + icono de munición en caja con borde + «PRIMARY». Para armadura: «750 DEFENSE».
- Estadísticas: etiqueta 20px a la derecha, **barra de 14px de alto** blanca `#eaeceb` sobre blanco al 12 %, números a la derecha («+17»).
- Pie: «Detalles» a la derecha con icono de tecla.
- Animación: aparece en 100 ms (opacidad), sin desplazamiento.

### 4.6 Colecciones (última versión)

`D2yt_13_colecciones_espectros.jpg`:
- Fondo gris oscuro liso `#2b2d30` con **marcas en esquina** (pequeñas «L» de 10px en las 4 esquinas del panel).
- Título con icono: «EQUIPMENT» 40px peso 700 + subtítulo «GHOST SHELLS» 30px peso 400 blanco al 55 %.
- **Pestañas de icono** cuadradas de 80px (la activa con fondo blanco al 90 % e icono oscuro).
- **Lista de temporadas** a la izquierda: filas de 64px, fondo blanco al 8 %, borde 1px blanco al 15 %, texto 20px mayúsculas espaciado 0.06em. Fila activa: fondo blanco al 35 %.
- **Rejilla de objetos** en 3 columnas: cada fila 330×100px, con el icono (100px, fondo dorado `#b8a14d` para exóticos) y el nombre a la derecha en 20px. Separación 4px. Hover: fondo blanco al 20 %.

### 4.7 Ventanas modales

`D2yt_12_anuncio_modal.jpg` y `D2yt_14_monumento_modal.jpg`: franja horizontal a todo el ancho (no una caja centrada), fondo `#0f1114` al 92 %, con **una línea de 3px blanca arriba**. Título centrado en 40px peso 700 mayúsculas con espaciado 0.2em, subtítulo en dorado `#e8c547` 20px mayúsculas. Botón «OK» abajo a la derecha.

---

## 5. Categorías del inventario (para el catálogo de la web)

Así ordena el juego el equipo. Úsalo como orden fijo de filtros y secciones en `CatalogReader` / universo.

**Destiny 1**
1. Subclase
2. Armas: Principal · Especial · Pesada
3. Armadura: Casco · Guanteletes · Pecho · Piernas · Objeto de clase · Artefacto
4. Espectro
5. Cosméticos: Emblema · Shader · Nave · Colibrí · Gesto · Bocina
6. Inventario general: Materiales · Consumibles · Ornamentos · Misión
7. Progreso: Libros de registro · Misiones · Encargos · Reputación

**Destiny 2**
1. Subclase
2. Armas: Cinética · Energía · Potente
3. Armadura: Casco · Guanteletes · Pecho · Piernas · Objeto de clase
4. Espectro · Colibrí · Nave · Emblema · Remate · Gestos
5. Inventario: Consumibles · Modificaciones
6. Colecciones (por temporada/episodio, de la más reciente a la más antigua)
7. Triunfos (Cuenta / Personaje, con categorías por clase)

---

## 6. Tipografía

- **Menús (D1 y D2)**: Neue Haas Grotesk Display. Tu sustituto actual (Inter / Inter Tight) vale. Ajustes para que se parezca más:
  - Títulos grandes: `font-weight: 700`, `letter-spacing: 0.01em`, MAYÚSCULAS.
  - Pestañas y etiquetas pequeñas: `font-weight: 500`, `letter-spacing: 0.06em`, MAYÚSCULAS (D2) / minúsculas (pestañas de D1).
  - Números grandes (nivel, Luz, Poder): `font-weight: 300` en D1, `500` en D2, `font-variant-numeric: tabular-nums`.
- **Etiquetas de destinos y títulos de la saga (D2 actual)**: versalitas con remate fino y espaciado 0.35–0.4em. Libre: **Cinzel** (Google Fonts). Solo para esas etiquetas.
- **Cursiva** para las frases de ambientación (lore) en las fichas.

---

## 7. Tokens propuestos para `theme.css` (añadir, no sustituir)

```css
:root {
  /* medidas a 1080p convertidas a vw (px / 19.2) */
  --d-slot: clamp(56px, 5vw, 100px);          /* 96px D2 / 100px D1 */
  --d-slot-gap: clamp(4px, .36vw, 7px);
  --d-topbar-h: clamp(56px, 5vw, 96px);
  --d-bottombar-h: clamp(44px, 4.4vw, 84px);
  --d-tooltip-w: clamp(320px, 24vw, 504px);
  --d-bar-h: clamp(8px, .7vw, 14px);
  --d-power: #f5dc56;                          /* Poder D2 */
  --d-light-d1: #e5d14a;                       /* Luz D1 (medido) */
  --d-equipped-d1: #f9e052;                    /* borde casilla equipada D1 (medido) */
  --d-attack-d1: #8fd0ff;
  --d-season-gold: #e8c547;
  --d-map-gold: #e4c55b;                       /* borde de ficha del mapa D1 */
  --font-dest: "Cinzel", "Times New Roman", serif;
}

html[data-era="d1"] {
  --ui-bg: #4e6a80;
  --d1-veil: linear-gradient(90deg, #71919c 0%, #5b7d8d 45%, #375c71 100%);
  --ui-panel: rgba(255, 255, 255, .10);
  --ui-panel-solid: #26323e;                   /* cuerpo de tooltip (medido) */
  --ui-line: rgba(220, 235, 240, .35);
  --ui-line-strong: #a5bcc4;                   /* línea de sección (medido) */
  --ui-text-2: #dde7ec;
  --ui-muted: rgba(255, 255, 255, .45);
  --d1-bottombar: #030305;                     /* medido */
  --d1-playerbox: #324b48;                     /* medido */
}

html[data-era="d2"] {
  --d2-veil: rgba(18, 20, 24, .55);            /* sobre arte desenfocado, NO negro plano */
  --d2-header-gold: linear-gradient(90deg, #ad9652, #af8725);
  --ui-panel-solid: #191e24;                   /* cuerpo de tooltip (medido) */
  --d2-list-bg: #2b2d30;
}
```

Fondo de D1 (sustituye al degradado negro actual en `html[data-era="d1"] body`):

```css
html[data-era="d1"] body {
  background:
    radial-gradient(ellipse at 30% 40%, rgba(255,255,255,.10), transparent 55%),
    var(--d1-veil);
  background-attachment: fixed;
}
```

Retícula de cruces de D1 (para zonas de casillas):

```css
.d1-cross-grid {
  background-image:
    linear-gradient(rgba(255,255,255,.08), rgba(255,255,255,.08)),
    linear-gradient(rgba(255,255,255,.08), rgba(255,255,255,.08));
  background-size: 1px 20px, 20px 1px;
  background-position: 50% 50%, 50% 50%;
  background-repeat: no-repeat;
  /* repetir en una rejilla con un contenedor de 100×100 o usar un SVG de una cruz como fondo repetido */
}
```

---

## 8. Tareas concretas para implementar (en orden)

1. **Fondo y velo por era** (`theme.css`): D1 claro azul pizarra; D2 velo gris sobre arte. Revisar contraste (el texto blanco sobre `#71919c` necesita `text-shadow: 0 1px 2px rgba(0,0,0,.35)`).
2. **`SiteHeader`**: barra superior de 96px. En D1, pestañas en minúscula y línea de 2px a todo el ancho con subrayado de 3px en la activa. En D2, pestañas en MAYÚSCULAS a la derecha con subrayado de 2px, título del apartado a la izquierda con subtítulo pequeño (como «MONUMENT OF TRIUMPH / REWARDS PASS RANK»).
3. **Barra inferior de ayudas** (nuevo componente `MenuHints`): D1 negra opaca de 84px; D2 sin fondo, alineada abajo a la derecha. Textos tipo «Inspeccionar · Salir». Sin dibujar la tecla ESC.
4. **`EquipmentTile`**: 96px (D2) / 100px (D1); borde dorado de 2px en D1 para equipadas; marca de elemento arriba a la izquierda en D2; cruces «+» para huecos vacíos.
5. **Ficha emergente** (la de `EquipmentTile`): medidas de los apartados 2.3 y 4.5. Barra de estadísticas con etiqueta a la derecha.
6. **`StellarMap`**:
   - D1: fondo gris carbón con grano, órbitas finas, etiquetas en versalitas espaciadas, título de ubicación abajo a la izquierda, pan con el cursor por golpes (apartado 3.3), transiciones de fundido a negro con zum.
   - D2: disposición del director actual (apartado 4.1), etiquetas en Cinzel espaciada, fila inferior de iconos hexagonales, rombos laterales.
7. **`CharacterRoster`**: copiar la pantalla de vendedor de D1 (2.6): nombre enorme con rombo, columna derecha con secciones y línea de 2px.
8. **`TimelineArchive`**: estilo «The Fate Saga» (4.2).
9. **`RaidArchive`**: estilo Leyendas (4.3).
10. Añadir al final de `theme.css` los `@media (prefers-reduced-motion: reduce)` de todo lo nuevo (pan del mapa, rotación de planetas, zum de transiciones).

Cuando esté hecho, ábrelo en `http://localhost:8888` y pide a Claude (la app) que compare la web con estas capturas.
