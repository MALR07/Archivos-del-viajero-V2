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
  {
    id: "oryx", name: "Oryx", aliases: [],
    role: "El Rey de los Poseídos", games: ["destiny1"], faction: "Colmena",
    lore: "Dios-rey de la Colmena que vino a vengar a su hijo Crota. Su Acorazado se ancló en los anillos de Saturno y su caída en la incursión de la Caída del Rey es leyenda.",
    wiki: "https://www.destinypedia.com/Oryx",
    image: "/media/site-art/personajes/oryx.jpg",
  },
  {
    id: "savathun", name: "Savathûn", aliases: [],
    role: "La Reina Bruja", games: ["destiny2"], faction: "Colmena",
    lore: "Diosa del engaño y hermana de Oryx. Robó la Luz y construyó su Mundo Trono a base de mentiras, hasta que su verdad quedó al descubierto en La Reina Bruja.",
    wiki: "https://www.destinypedia.com/Savath%C3%BBn",
    image: "/media/site-art/personajes/savathun.jpg",
  },
  {
    id: "calus", name: "Calus", aliases: ["Emperor Calus"],
    role: "Emperador cabal", games: ["destiny2"], faction: "Leviatán",
    lore: "Emperador exiliado del Imperio Cabal, amante del placer y de los espectáculos. Desde el Leviatán buscó un sentido al fin de todo, hasta convertirse en Discípulo del Testigo.",
    wiki: "https://www.destinypedia.com/Calus",
    image: "/media/site-art/personajes/calus.jpg",
  },
  {
    id: "caiatl", name: "Caiatl", aliases: ["Caiatl", "Empress Caiatl"],
    role: "Emperatriz cabal", games: ["destiny2"], faction: "Cabal",
    lore: "Hija de Calus y emperatriz del Imperio Cabal. Primero rival y después aliada de la Vanguardia frente a la Colmena y al Testigo.",
    wiki: "https://www.destinypedia.com/Caiatl",
    image: "/media/site-art/personajes/caiatl.jpg",
  },
  {
    id: "witness", name: "El Testigo", aliases: [],
    role: "Enemigo final de la saga de la Luz y la Oscuridad", games: ["destiny2"], faction: "Oscuridad",
    lore: "Entidad formada por una civilización entera que quiso dar un «sentido final» al universo. Persiguió al Viajero a través de las eras y fue derrotado en La Forma Final.",
    wiki: "https://www.destinypedia.com/The_Witness",
    image: "/media/site-art/personajes/witness.jpg",
  },
];
