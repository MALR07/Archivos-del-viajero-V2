/**
 * Personajes del universo de Destiny (lista curada: el manifiesto mezcla
 * vendedores con quioscos, cofres y terminales).
 *
 * - `aliases`: nombres en inglés con los que aparecen en el manifiesto (vendedores).
 *   Si coinciden, se usa su retrato oficial de la API.
 * - `image`: imagen local opcional (tuya) en `public/media/site-art/personajes/`;
 *   tiene prioridad sobre la de la API. Úsala para los que no son vendedores.
 * - `lore`: resumen propio en español; `wiki`: página de Destinypedia para leer más.
 */
export type CharacterGame = "destiny1" | "destiny2";

export interface CharacterProfile {
  id: string;
  name: string;
  aliases: string[];
  role: string;
  games: CharacterGame[];
  faction: string;
  lore: string;
  wiki: string;
  image?: string;
  /** Original en alta resolución (Destinypedia). Se carga encima de `image`; si falla, se queda `image`. */
  imageFull?: string;
  /**
   * Frases icónicas con su audio en español (clips tuyos en public/media/audio/personajes/).
   * Ejemplo: voiceLines: [{ quote: "…", src: "/media/audio/personajes/zavala-1.mp3" }]
   */
  voiceLines?: { quote: string; src: string }[];
}

export const CHARACTERS: CharacterProfile[] = [
  {
    id: "zavala", name: "Comandante Zavala", aliases: ["Commander Zavala", "Zavala"],
    role: "Comandante de la Vanguardia", games: ["destiny1", "destiny2"], faction: "Vanguardia",
    lore: "Titán Insomne y líder de la Vanguardia desde la Torre. Defendió la Última Ciudad durante la Guerra Roja y cargó con el peso de cada pérdida, de Cayde-6 a la caída del Viajero. Su voz firme es la primera que oye un Guardián al volver de cada misión.",
    wiki: "https://www.destinypedia.com/Zavala",
    image: "/media/site-art/personajes/zavala.png",
  },
  {
    id: "ikora", name: "Ikora Rey", aliases: ["Ikora Rey", "Ikora"],
    role: "Hechicera de la Vanguardia", games: ["destiny1", "destiny2"], faction: "Vanguardia",
    lore: "Hechicera erudita, guardiana del conocimiento de la Torre y maestra de la Luz del Vacío. Dirige a los Ocultos, su red de espías, y fue de las primeras en buscar respuestas sobre la Oscuridad cuando los demás solo veían una amenaza.",
    wiki: "https://www.destinypedia.com/Ikora_Rey",
    image: "/media/site-art/personajes/ikora.jpg",
  },
  {
    id: "cayde", name: "Cayde-6", aliases: ["Cayde-6"],
    role: "Cazador de la Vanguardia", games: ["destiny1", "destiny2"], faction: "Vanguardia",
    lore: "Exo jugador, bromista y el Cazador más querido de la Torre. Prefería el campo de batalla a los informes. Cayó en la Prisión de los Ancianos a manos de Uldren Sov, y su muerte desencadenó la venganza de Los Renegados.",
    wiki: "https://www.destinypedia.com/Cayde-6",
    image: "/media/site-art/personajes/cayde.jpg",
  },
  {
    id: "shaxx", name: "Lord Shaxx", aliases: ["Lord Shaxx", "Shaxx"],
    role: "Maestro del Crisol", games: ["destiny1", "destiny2"], faction: "Crisol",
    lore: "Titán veterano de la Batalla de la Brecha del Crepúsculo que dirige el Crisol, donde los Guardianes se enfrentan entre sí para afilar su Luz. Sus gritos de ánimo por megafonía son leyenda en la Torre.",
    wiki: "https://www.destinypedia.com/Lord_Shaxx",
    image: "/media/site-art/personajes/shaxx.jpg",
  },
  {
    id: "banshee", name: "Banshee-44", aliases: ["Banshee-44"],
    role: "Armero", games: ["destiny1", "destiny2"], faction: "Torre",
    lore: "Exo armero de la Torre, con una memoria que falla cada vez más tras sus muchos reinicios. Nadie conoce las armas como él, aunque a veces no recuerde con quién está hablando.",
    wiki: "https://www.destinypedia.com/Banshee-44",
    image: "/media/site-art/personajes/banshee.jpg",
  },
  {
    id: "eris", name: "Eris Morn", aliases: ["Eris Morn", "Eris"],
    role: "Superviviente de la Boca del Infierno", games: ["destiny1", "destiny2"], faction: "Vanguardia",
    lore: "Única superviviente del equipo que bajó a la Boca del Infierno para matar a Crota. Pasó años atrapada en la oscuridad de la Luna y volvió con un conocimiento de la Colmena que nadie más tiene.",
    wiki: "https://www.destinypedia.com/Eris_Morn",
    image: "/media/site-art/personajes/eris.png",
  },
  {
    id: "xur", name: "Xûr", aliases: ["Xûr", "Xur", "Agent of the Nine"],
    role: "Agente de los Nueve", games: ["destiny1", "destiny2"], faction: "Los Nueve",
    lore: "Emisario de los Nueve, entidades incomprensibles más allá de Júpiter. Aparece cada fin de semana en un lugar distinto con equipo exótico y frases que nadie termina de entender.",
    wiki: "https://www.destinypedia.com/X%C3%BBr",
    image: "/media/site-art/personajes/xur.jpg",
  },
  {
    id: "rahool", name: "Maestro Rahool", aliases: ["Master Rahool", "Rahool"],
    role: "Criptarca", games: ["destiny1", "destiny2"], faction: "Torre",
    lore: "Criptarca jefe de la Torre: descifra los engramas que traen los Guardianes. Su seriedad es tan famosa como lo poco que suele alegrarse por los hallazgos ajenos.",
    wiki: "https://www.destinypedia.com/Master_Rahool",
    image: "/media/site-art/personajes/rahool.jpg",
  },
  {
    id: "saladin", name: "Lord Saladin", aliases: ["Lord Saladin", "Saladin"],
    role: "Señor de Hierro", games: ["destiny1", "destiny2"], faction: "Estandarte de Hierro",
    lore: "Último de los Señores de Hierro tras la tragedia de SIVA. Guarda el Estandarte de Hierro y su llama, y enseñó a los Guardianes de la Ciudad lo que cuesta portar la Luz con honor.",
    wiki: "https://www.destinypedia.com/Lord_Saladin_Forge",
    image: "/media/site-art/personajes/saladin.jpg",
  },
  {
    id: "petra", name: "Petra Venj", aliases: ["Petra Venj", "Petra"],
    role: "Emisaria de la Reina", games: ["destiny1", "destiny2"], faction: "Arrecife",
    lore: "Despertada leal a Mara Sov y su voz en el Arrecife. Tras la caída de la Reina, se quedó en la Ciudad Ensoñada para cargar con su maldición, ciclo tras ciclo.",
    wiki: "https://www.destinypedia.com/Petra_Venj",
    image: "/media/site-art/personajes/petra.jpg",
  },
  {
    id: "mara", name: "Mara Sov", aliases: ["Mara Sov", "Queen Mara Sov"],
    role: "Reina de los Despertados", games: ["destiny1", "destiny2"], faction: "Arrecife",
    lore: "Reina de los Despertados, estratega que juega en un tablero que pocos ven. Se enfrentó a Oryx, desapareció, y regresó para enfrentarse a su enemiga más antigua: Savathûn.",
    wiki: "https://www.destinypedia.com/Mara_Sov",
    image: "/media/site-art/personajes/mara.jpg",
  },
  {
    id: "variks", name: "Variks", aliases: ["Variks", "Variks, the Loyal"],
    role: "El Leal", games: ["destiny1", "destiny2"], faction: "Arrecife",
    lore: "Eliksni de la Casa del Juicio que sirvió a la Reina como carcelero de la Prisión de los Ancianos. Su lealtad acabó siendo tan peligrosa como sus traiciones.",
    wiki: "https://www.destinypedia.com/Variks",
    image: "/media/site-art/personajes/variks.jpg",
  },
  {
    id: "osiris", name: "Osiris", aliases: ["Osiris"],
    role: "Hechicero exiliado", games: ["destiny1", "destiny2"], faction: "Seguidores de Osiris",
    lore: "Antiguo Comandante de la Vanguardia, exiliado por su obsesión con el Vex y el futuro. Estudió los caminos del Bosque Infinito y, tras perder a su Espectro, siguió luchando con su ingenio.",
    wiki: "https://www.destinypedia.com/Osiris",
    image: "/media/site-art/personajes/osiris.jpg",
  },
  {
    id: "saint", name: "Saint-14", aliases: ["Saint-14"],
    role: "Titán legendario", games: ["destiny2"], faction: "Faro",
    lore: "Titán Exo legendario, protector de los inocentes. Murió en el Bosque Infinito buscando a Osiris y fue rescatado del pasado. Hoy supervisa las Pruebas de Osiris en el Faro.",
    wiki: "https://www.destinypedia.com/Saint-14",
    image: "/media/site-art/personajes/saint.jpg",
  },
  {
    id: "drifter", name: "El Vagabundo", aliases: ["The Drifter", "Drifter"],
    role: "Señor del Gambito", games: ["destiny2"], faction: "Gambito",
    lore: "Guardián que juega con la Oscuridad sin rendirse a ella. Dirige el Gambito desde la Granja y su Derelicto, siempre con un trato, una sonrisa y algún secreto de más.",
    wiki: "https://www.destinypedia.com/The_Drifter",
    image: "/media/site-art/personajes/drifter.jpg",
  },
  {
    id: "ada", name: "Ada-1", aliases: ["Ada-1"],
    role: "Forja de armaduras", games: ["destiny2"], faction: "Torre",
    lore: "Exo creada por la Fundición Black Armory para custodiar sus secretos. Tras la caída de sus forjas, se instaló en la Torre para ayudar a los Guardianes a dar forma a su equipo.",
    wiki: "https://www.destinypedia.com/Ada-1",
    image: "/media/site-art/personajes/ada.jpg",
  },
  {
    id: "hawthorne", name: "Suraya Hawthorne", aliases: ["Suraya Hawthorne", "Hawthorne"],
    role: "Líder del Clan", games: ["destiny2"], faction: "Granja",
    lore: "Superviviente sin Luz que ayudó a refugiados tras la Guerra Roja. Desconfiaba de los Guardianes, pero acabó siendo una aliada imprescindible y la voz de los Clanes en la Torre.",
    wiki: "https://www.destinypedia.com/Suraya_Hawthorne",
    image: "/media/site-art/personajes/hawthorne.jpg",
  },
  {
    id: "amanda", name: "Amanda Holliday", aliases: ["Amanda Holliday", "Amanda"],
    role: "Mecánica de naves", games: ["destiny1", "destiny2"], faction: "Torre",
    lore: "Mecánica jefe del hangar de la Torre. Tiene las naves y colibríes de media Ciudad en el aire y un acento que llena el hangar.",
    wiki: "https://www.destinypedia.com/Amanda_Holliday",
    image: "/media/site-art/personajes/amanda.jpg",
  },
  {
    id: "tess", name: "Tess Everis", aliases: ["Tess Everis", "Tess"],
    role: "Eververso", games: ["destiny1", "destiny2"], faction: "Eververso",
    lore: "Comerciante del Eververso, el bazar de cosméticos de la Torre. Siempre sonriente, siempre con algo nuevo y brillante que ofrecer.",
    wiki: "https://www.destinypedia.com/Tess_Everis",
    image: "/media/site-art/personajes/tess.jpg",
  },
  {
    id: "devrim", name: "Devrim Kay", aliases: ["Devrim Kay", "Devrim"],
    role: "Guardián de la ZME", games: ["destiny2"], faction: "ZME",
    lore: "Francotirador y aristócrata exiliado que vigila la Zona Muerta Europea desde un campanario. Té caliente, buena puntería y un humor muy británico.",
    wiki: "https://www.destinypedia.com/Devrim_Kay",
    image: "/media/site-art/personajes/devrim.jpg",
  },
  {
    id: "spider", name: "La Araña", aliases: ["Spider", "The Spider"],
    role: "Señor del crimen eliksni", games: ["destiny2"], faction: "Costa Enmarañada",
    lore: "Eliksni que dirige el contrabando de la Costa Enmarañada. Ayudó a cazar a los Barones a cambio de favores y siempre cobra sus deudas.",
    wiki: "https://www.destinypedia.com/Spider",
    image: "/media/site-art/personajes/spider.jpg",
  },
  {
    id: "mithrax", name: "Mithrax", aliases: ["Mithrax", "Mithrax, the Kell of Light"],
    role: "Kell de la Luz", games: ["destiny2"], faction: "Casa de la Luz",
    lore: "Eliksni que buscó la paz con la Humanidad y fundó la Casa de la Luz. Su lealtad a los Guardianes abrió la Torre a su pueblo.",
    wiki: "https://www.destinypedia.com/Mithrax",
    image: "/media/site-art/personajes/mithrax.jpg",
  },
  {
    id: "crow", name: "Cuervo", aliases: ["Crow"],
    role: "Cazador renacido", games: ["destiny2"], faction: "Vanguardia",
    lore: "Uldren Sov renacido como Guardián, sin recuerdos de su vida anterior. Trabaja en las sombras para la Vanguardia mientras aprende a cargar con el pasado de otro.",
    wiki: "https://www.destinypedia.com/Crow",
    image: "/media/site-art/personajes/crow.png",
  },
  {
    id: "elsie", name: "Elsie Bray", aliases: ["Elsie Bray", "The Exo Stranger", "Exo Stranger"],
    role: "La Extraña", games: ["destiny1", "destiny2"], faction: "Bray",
    lore: "La Exo Extraña: una Elsie Bray de un futuro perdido que viaja en el tiempo para evitar una catástrofe. «No tengo tiempo para explicar por qué no tengo tiempo para explicarlo».",
    wiki: "https://www.destinypedia.com/Exo_Stranger",
    image: "/media/site-art/personajes/elsie.jpg",
  },
  {
    id: "ana", name: "Ana Bray", aliases: ["Ana Bray"],
    role: "Guardiana del legado Bray", games: ["destiny2"], faction: "Bray",
    lore: "Hechicera y heredera de la familia que construyó a Rasputin. Investigó la Cúpula de Cristal y el origen de los Exos hasta despertar a la mente bélica.",
    wiki: "https://www.destinypedia.com/Ana_Bray",
    image: "/media/site-art/personajes/ana.jpg",
  },
  {
    id: "rasputin", name: "Rasputin", aliases: ["Rasputin"],
    role: "Mente bélica", games: ["destiny1", "destiny2"], faction: "Bray",
    lore: "La última mente bélica de la Edad de Oro, diseñada para defender la Tierra. Silenciosa durante siglos, despertó para luchar contra la Oscuridad hasta su sacrificio.",
    wiki: "https://www.destinypedia.com/Rasputin",
    image: "/media/site-art/personajes/rasputin.png",
  },
  {
    id: "speaker", name: "El Orador", aliases: ["The Speaker", "Speaker"],
    role: "Voz del Viajero", games: ["destiny1", "destiny2"], faction: "Ciudad",
    lore: "Guardián del conocimiento del Viajero y su intérprete ante la Ciudad. Cayó durante la Guerra Roja; su máscara sigue siendo un símbolo de la Luz.",
    wiki: "https://www.destinypedia.com/The_Speaker",
    image: "/media/site-art/personajes/speaker.jpg",
  },
  // Oryx, Savathûn, Calus, el Testigo, Eramis y Riven no van aquí: tienen su ficha en Enemigos
  // (public/data/enemies.json) y se enlazan desde «Conectado con».
  {
    id: "caiatl", name: "Caiatl", aliases: ["Caiatl", "Empress Caiatl"],
    role: "Emperatriz cabal", games: ["destiny2"], faction: "Cabal",
    lore: "Hija de Calus y emperatriz del Imperio Cabal. Primero rival y después aliada de la Vanguardia frente a la Colmena y al Testigo.",
    wiki: "https://www.destinypedia.com/Caiatl",
    image: "/media/site-art/personajes/caiatl.jpg",
  },

  // ── Personajes de temporadas, episodios y expansiones (no son vendedores del manifiesto) ──
  {
    id: "sloane", name: "Sloane", aliases: ["Deputy Commander Sloane", "Sloane"],
    role: "Subcomandante de la Vanguardia", games: ["destiny2"], faction: "Vanguardia",
    lore: "Titán y exploradora de la Vanguardia. Durante la Guerra Roja fue la mano derecha de Zavala y aseguró Titán como puesto avanzado. Años después se unió a Ahsa, una criatura enemiga del Testigo, y quedó parcialmente poseída.",
    wiki: "https://www.destinypedia.com/Sloane",
    image: "/media/site-art/personajes/sloane.jpg",
  },
  {
    id: "failsafe", name: "Failsafe", aliases: ["Failsafe"],
    role: "IA de la nave colonia Éxodo Negro", games: ["destiny2"], faction: "Nessus",
    lore: "Ordenador central de la nave colonia Éxodo Negro, varada en Nessus desde la Edad de Oro. Por los daños en su sistema alterna entre dos personalidades: una alegre y servicial, y otra deprimida y sarcástica. Acabó siendo una aliada inseparable de los Guardianes.",
    wiki: "https://www.destinypedia.com/Failsafe",
    image: "/media/site-art/personajes/failsafe.jpg",
  },
  {
    id: "asher", name: "Asher Mir", aliases: ["Asher Mir"],
    role: "Investigador de los Vex en Ío", games: ["destiny2"], faction: "Escribas de Gensym",
    lore: "Hechicero insomne, gruñón y brillante, experto en los Vex. En la Guerra Roja montó un puesto de investigación en Ío para estudiar a los Vex y curar el virus que transformaba poco a poco su brazo. Ayudó a Eris Morn a investigar la Oscuridad.",
    wiki: "https://www.destinypedia.com/Asher_Mir",
    image: "/media/site-art/personajes/asher.jpg",
  },
  {
    id: "vance", name: "Hermano Vance", aliases: ["Brother Vance"],
    role: "Discípulo del Culto de Osiris", games: ["destiny1", "destiny2"], faction: "Culto de Osiris",
    lore: "Discípulo ciego y portavoz del Culto de Osiris. Durante la Rebelión de los Lobos reclutó a los mejores Guardianes para las Pruebas de Osiris desde el Arrecife y después dirigió el Faro de Mercurio, siempre esperando el regreso de su maestro.",
    wiki: "https://www.destinypedia.com/Brother_Vance",
    image: "/media/site-art/personajes/vance.jpg",
  },
  {
    id: "lakshmi", name: "Lakshmi-2", aliases: ["Lakshmi-2"],
    role: "Líder del Culto de la Guerra Futura", games: ["destiny1", "destiny2"], faction: "Culto de la Guerra Futura",
    lore: "Exo líder del Culto de la Guerra Futura y representante en el Consenso de la Ciudad. Su mente guardaba la huella de Maya Sundaresh. Su muerte provocó el colapso de su facción.",
    wiki: "https://www.destinypedia.com/Lakshmi-2",
    image: "/media/site-art/personajes/lakshmi.jpg",
  },
  {
    id: "hideo", name: "Ejecutor Hideo", aliases: ["Executor Hideo"],
    role: "Líder de la Nueva Monarquía", games: ["destiny1", "destiny2"], faction: "Nueva Monarquía",
    lore: "Representante de la Nueva Monarquía en el Consenso de la Última Ciudad. Desde la Torre ofrecía armas y armaduras con los colores de su facción, partidaria de un gobierno fuerte y unido en torno a los Guardianes.",
    wiki: "https://www.destinypedia.com/Executor_Hideo",
    image: "/media/site-art/personajes/hideo.jpg",
  },
  {
    id: "jalaal", name: "Arach Jalaal", aliases: ["Arach Jalaal"],
    role: "Líder de la Órbita Muerta", games: ["destiny1", "destiny2"], faction: "Órbita Muerta",
    lore: "Insomne que representaba a la Órbita Muerta en el Consenso. Pasaba los días en los hangares de la Torre preparando la flota con la que su facción quería abandonar la Tierra para buscar un nuevo hogar lejos del Viajero.",
    wiki: "https://www.destinypedia.com/Arach_Jalaal",
    image: "/media/site-art/personajes/jalaal.jpg",
  },
  {
    id: "shaw", name: "Shaw Han", aliases: ["Shaw Han"],
    role: "Explorador del Cosmódromo", games: ["destiny2"], faction: "Vanguardia",
    lore: "Cazador al servicio de la Vanguardia que guía a los nuevos Guardianes en el Cosmódromo. Perdió a su escuadra en una emboscada de la Colmena de Navôta y, desde entonces, vigila la Antigua Rusia como su punto de patrulla.",
    wiki: "https://www.destinypedia.com/Shaw_Han",
    image: "/media/site-art/personajes/shaw.jpg",
  },
  {
    id: "eva", name: "Eva Levante", aliases: ["Eva Levante"],
    role: "Diseñadora de la Torre", games: ["destiny1", "destiny2"], faction: "Última Ciudad",
    lore: "Humana que vestía a los Guardianes en la Torre con sus emblemas y shaders. En la Guerra Roja organizó la resistencia dentro de la Ciudad ocupada por la Legión Roja; hoy dirige los eventos de temporada, como La Aurora y el Festival de los Perdidos.",
    wiki: "https://www.destinypedia.com/Eva_Levante",
    image: "/media/site-art/personajes/eva.jpg",
  },
  {
    id: "tyra", name: "Tyra Karn", aliases: ["Tyra Karn"],
    role: "Criptarca de los Señores de Hierro", games: ["destiny1", "destiny2"], faction: "Criptarquía",
    lore: "Criptarca insomne que guardó la historia de los Señores de Hierro en la Edad Oscura y ayudó a fundar la Criptarquía. Volvió al Templo de Hierro durante la crisis de SIVA y más tarde custodió los archivos que esconde el Cosmódromo.",
    wiki: "https://www.destinypedia.com/Tyra_Karn",
    image: "/media/site-art/personajes/tyra.jpg",
  },
  {
    id: "shiro", name: "Shiro-4", aliases: ["Shiro-4"],
    role: "Explorador de la Vanguardia", games: ["destiny1", "destiny2"], faction: "Vanguardia",
    lore: "Guardián exo, armero experto y explorador de confianza de la Vanguardia. Coordinó con Saladin y Cayde la campaña contra los Caídos durante la crisis de SIVA desde el Templo de Hierro, acompañado de su Espectro Suzume.",
    wiki: "https://www.destinypedia.com/Shiro-4",
    image: "/media/site-art/personajes/shiro.jpg",
  },
  {
    id: "sagira", name: "Sagira", aliases: ["Sagira"],
    role: "Espectro de Osiris", games: ["destiny2"], faction: "Osiris",
    lore: "Espectro del legendario Osiris, ingeniosa y mordaz. Para esconder a su Guardián de Panoptes, que podía verla, Osiris la sacó del Bosque Infinito; así guio a los Guardianes en La Maldición de Osiris.",
    wiki: "https://www.destinypedia.com/Sagira",
    image: "/media/site-art/personajes/sagira.jpg",
  },
  {
    id: "eido", name: "Eido", aliases: ["Eido"],
    role: "Escriba de la Casa de la Luz", games: ["destiny2"], faction: "Casa de la Luz",
    lore: "Eliksni curiosa y valiente, escriba de la Casa de la Luz e hija adoptiva de Mithrax. Lleva el nombre de Sjur Eido, la antigua Ira de la Reina. Estudia la Oscuridad y el Viajero con un entusiasmo que contagia a los Guardianes.",
    wiki: "https://www.destinypedia.com/Eido",
    image: "/media/site-art/personajes/eido.jpg",
  },
  {
    id: "nimbus", name: "Nimbus", aliases: ["Nimbus"],
    role: "Caminante de las Nubes de Neomuna", games: ["destiny2"], faction: "Neomuna",
    lore: "El último de los Caminantes de las Nubes, los defensores cibernéticos de Neomuna. Impulsivo y entregado, aprendió de Rohan a proteger la ciudad y lucha junto a los Guardianes y la Coalición contra el Testigo.",
    wiki: "https://www.destinypedia.com/Nimbus",
    image: "/media/site-art/personajes/nimbus.jpg",
  },
  {
    id: "rohan", name: "Rohan", aliases: ["Rohan"],
    role: "Caminante de las Nubes", games: ["destiny2"], faction: "Neomuna",
    lore: "Veterano de los Caminantes de las Nubes y mentor de Nimbus. Cayó defendiendo Neomuna de Calus y la Legión de las Sombras al comienzo de Eclipse.",
    wiki: "https://www.destinypedia.com/Rohan",
    image: "/media/site-art/personajes/rohan.jpg",
  },
  {
    id: "fynch", name: "Fynch", aliases: ["Fynch"],
    role: "Espectro del Mundo del Trono", games: ["destiny2"], faction: "Mundo del Trono de Savathûn",
    lore: "Espectro que sirvió a la Colmena Lúcida de Savathûn. Arrepentido, se convirtió en aliado de los Guardianes en el Mundo del Trono y les ayudó a desvelar cómo la Reina Bruja había robado la Luz.",
    wiki: "https://www.destinypedia.com/Fynch",
    image: "/media/site-art/personajes/fynch.jpg",
  },
  {
    id: "lodi", name: "Lodi", aliases: ["Lodi"],
    role: "Emisario de los Nueve", games: ["destiny2"], faction: "Los Nueve",
    lore: "Humano de la Era Espacial, nacido Louis Yero, arrastrado a través del tiempo para convertirse en el actual Emisario de los Nueve. Acompaña a los Guardianes en Kepler durante Los Confines del Destino.",
    wiki: "https://www.destinypedia.com/Lodi",
    image: "/media/site-art/personajes/lodi.jpg",
  },
  {
    id: "chioma", name: "Chioma Esi", aliases: ["Chioma Esi"],
    role: "Científica de la Edad de Oro", games: ["destiny2"], faction: "Colectivo Ishtar",
    lore: "Investigadora del Colectivo Ishtar en Venus y esposa de Maya Sundaresh. Durante el Colapso huyó a bordo del Éxodo Índigo hasta Neptuno, donde descubrió el Velo y fundó la ciudad de Neomuna.",
    wiki: "https://www.destinypedia.com/Chioma_Esi",
    image: "/media/site-art/personajes/chioma.jpg",
    imageFull: "https://destiny.wiki.gallery/images/7/7a/Chioma_Echoes.png",
  },
  {
    id: "efrideet", name: "Lady Efrideet", aliases: ["Lady Efrideet"],
    role: "Señora de Hierro", games: ["destiny1", "destiny2"], faction: "Señores de Hierro",
    lore: "Cazadora y la más joven de los Señores de Hierro. No luchó en la batalla del Sitio 6, así que sobrevivió a la destrucción de la orden. Abandonó la Tierra con otros Portadores de la Luz para explorar nuevas formas de usar su poder.",
    wiki: "https://www.destinypedia.com/Lady_Efrideet",
    image: "/media/site-art/personajes/efrideet.jpg",
  },
  {
    id: "felwinter", name: "Lord Felwinter", aliases: ["Lord Felwinter", "Felwinter"],
    role: "Señor de Hierro", games: ["destiny1", "destiny2"], faction: "Señores de Hierro",
    lore: "Hechicero caminante del vacío y antiguo señor de la guerra que renunció a su poder para unirse a los Señores de Hierro. Cayó en la batalla del Sitio 6 frente a SIVA, que más tarde lo reanimó.",
    wiki: "https://www.destinypedia.com/Felwinter",
    image: "/media/site-art/personajes/felwinter.jpg",
  },
  {
    id: "micah", name: "Micah-10", aliases: ["Micah-10"],
    role: "Exploradora de los Seis Coyotes", games: ["destiny2"], faction: "Vanguardia",
    lore: "Cazadora exo, nacida Micah Abram, que cuidó de las manadas de Espectros que buscaban a sus Guardianes en los inicios de la Era de la Ciudad. Formó parte de los Seis Coyotes y exploró el Cosmódromo; su holograma guía a los nuevos Guardianes.",
    wiki: "https://www.destinypedia.com/Micah-10",
    image: "/media/site-art/personajes/micah.jpg",
  },
  {
    id: "sjur", name: "Sjur Eido", aliases: ["Sjur Eido"],
    role: "Primera Ira de la Reina", games: ["destiny1", "destiny2"], faction: "Arrecife",
    lore: "Paladín insomne, primera Ira de la Reina y amante de Mara Sov. Murió durante las Guerras del Arrecife y Petra Venj heredó su cargo. Su nombre sigue vivo en Eido, la hija adoptiva de Mithrax.",
    wiki: "https://www.destinypedia.com/Sjur_Eido",
    image: "/media/site-art/personajes/sjur.jpg",
    imageFull: "https://destiny.wiki.gallery/images/5/56/Sjur_Eido_Archer.jpg",
  },
  {
    id: "starhorse", name: "Starhorse", aliases: ["Starhorse"],
    role: "Presentador de los Desafíos de la Eternidad", games: ["destiny2"], faction: "Los Nueve",
    lore: "Misteriosa entidad vinculada a los Nueve que presenta el concurso cósmico de los Desafíos de la Eternidad, con Xûr como copresentador y traductor. Nadie sabe qué es en realidad.",
    wiki: "https://www.destinypedia.com/Starhorse",
    image: "/media/site-art/personajes/starhorse.jpg",
    imageFull: "https://destiny.wiki.gallery/images/a/a1/Starhorse.jpg",
  },
  {
    id: "orin", name: "Orin", aliases: ["Orin", "Orin the Lost"],
    role: "Antigua Emisaria de los Nueve", games: ["destiny2"], faction: "Los Nueve",
    lore: "Titán rompesoles, nacida Nasya Sarwar, que sirvió en la Guardia Peregrina y fue amiga de Mara Sov. Al buscar a los Nueve se convirtió en su Emisaria; reaparece perdida y transformada en Los Confines del Destino.",
    wiki: "https://www.destinypedia.com/Orin",
    image: "/media/site-art/personajes/orin.jpg",
  },
  {
    id: "benedict", name: "Benedict 99-40", aliases: ["Benedict 99-40"],
    role: "Emisario de Calus en la Torre", games: ["destiny2"], faction: "Leviatán",
    lore: "Autómata del bazar de la Torre controlado a distancia por los leales del emperador Calus. Recompensaba a quienes superaban la incursión del Leviatán a cambio de las fichas del emperador.",
    wiki: "https://www.destinypedia.com/Benedict_99-40",
    image: "/media/site-art/personajes/benedict.jpg",
  },
  {
    id: "quinn", name: "Quinn Laghari", aliases: ["Quinn Laghari"],
    role: "Archivista de Neomuna", games: ["destiny2"], faction: "Neomuna",
    lore: "Archivista humana que, como holograma, custodia el Salón de los Héroes de Neomuna y toda la historia que sobrevivió al Colapso. En patrulla sabotea la ciudad para volverla contra los Cabal y los Vex.",
    wiki: "https://www.destinypedia.com/Quinn_Laghari",
    image: "/media/site-art/personajes/quinn.jpg",
  },
  {
    id: "ophiuchus", name: "Ofiuco", aliases: ["Ophiuchus"],
    role: "Espectro de Ikora Rey", games: ["destiny2"], faction: "Vanguardia",
    lore: "Espectro de Ikora Rey. Su relación fue tensa durante décadas y solo empezó a sanar cuando Ikora se reencontró con Osiris en Mercurio y cerró sus cuentas pendientes con él.",
    wiki: "https://www.destinypedia.com/Ophiuchus",
    image: "/media/site-art/personajes/ophiuchus.jpg",
  },
  {
    id: "toland", name: "Toland el Destrozado", aliases: ["Toland, the Shattered", "Toland"],
    role: "Erudito de la Colmena", games: ["destiny1", "destiny2"], faction: "Ascendente",
    lore: "Hechicero caminante del vacío expulsado de la Ciudad por estudiar la Oscuridad y la magia de la Colmena. Formó parte del equipo que entró en el reino de Crota y quedó atrapado en el plano ascendente, desde donde sigue susurrando a Eris Morn.",
    wiki: "https://www.destinypedia.com/Toland",
    image: "/media/site-art/personajes/toland.jpg",
  },
  {
    id: "nine", name: "Los Nueve", aliases: ["The Nine"],
    role: "Entidades del Espacio Desconocido", games: ["destiny1", "destiny2"], faction: "Los Nueve",
    lore: "Grupo de entidades enigmáticas ligadas al Sol y a los planetas del Sistema Solar. Gobiernan el Espacio Desconocido y hablan a través de su Emisario y de Xûr, su agente en la Torre.",
    wiki: "https://www.destinypedia.com/The_Nine",
    image: "/media/site-art/personajes/nine.jpg",
  },
  {
    id: "kadi", image: "/media/site-art/personajes/kadi.jpg", name: "Kadi 55-30", aliases: ["Kadi 55-30"],
    role: "Administradora de correos de la Torre", games: ["destiny1", "destiny2"], faction: "Última Ciudad",
    lore: "Autómata encargada del correo de la Torre. Guarda los mensajes y recompensas de los Guardianes, y recoge los engramas y objetos que se pierden por el camino.",
    wiki: "https://www.destinypedia.com/Kadi_55-30",
  },
  {
    id: "shin", image: "/media/site-art/personajes/shin.jpg", name: "Shin Malphur", aliases: ["Shin Malphur"],
    role: "El hombre de la pistola de oro", games: ["destiny1", "destiny2"], faction: "Pistoleros",
    lore: "Cazador pistolero y discípulo de Jaren Ward. Heredó su revólver, La Última Palabra, y lo usó para vengar a su maestro matando al infame Dredgen Yor. Desde entonces caza a los Guardianes que abrazan la Oscuridad.",
    wiki: "https://www.destinypedia.com/Shin_Malphur",
  },
];
