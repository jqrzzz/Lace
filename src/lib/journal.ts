import type { Locale } from "./i18n";

export type JournalSection =
  | { type: "paragraph" | "heading"; text: string }
  | { type: "illustration"; alt: string };

interface JournalText {
  title: string;
  dek: string;
  excerpt: string;
  category: string;
  genre: "Essay" | "Fiction" | "Ensayo" | "Ficción";
  authorRole: string;
  coverAlt: string;
  coverCaption: string;
  tags: string[];
  body: JournalSection[];
  relatedLabel: string;
}

// Share publication facts and routes. Each edition has a complete text, including alt text.
interface JournalEntry {
  slug: string;
  author: string;
  date: string; // YYYY-MM-DD
  cover: string;
  spread: string;
  featured?: boolean;
  relatedHref: string;
  text: Record<Locale, JournalText>;
}

export type JournalPost = Omit<JournalEntry, "text"> & JournalText;

const entries: JournalEntry[] = [
  {
    slug: "language-of-lace",
    author: "Luz Maria Hernández",
    date: "2026-03-14",
    cover: "/images/story/generations.webp",
    spread: "/images/story/dressing.webp",
    featured: true,
    relatedHref: "/story",
    text: {
      en: {
        title: "The Language of Lace",
        dek: "What my grandmother taught me about preparing for prayer, in the time it took her to unfold a veil.",
        excerpt: "Luz Maria Hernández reflects on three generations of women in her family and the small ritual of putting on a lace veil before worship.",
        category: "Heritage",
        genre: "Essay",
        authorRole: "Founder",
        coverAlt: "A mother and daughter in ivory and blush veils, seen from behind inside a church",
        coverCaption: "Two generations in prayer. Illustration for the Journal.",
        tags: ["veil", "faith", "heritage", "tradition"],
        relatedLabel: "Read our family story",
        body: [
          { type: "paragraph", text: "There is a moment in our family, repeated across three generations now, that I have never been able to fully describe. My grandmother would lift her veil from its tissue before worship, hold it in both hands for a breath, and then settle it over her hair like a decision." },
          { type: "paragraph", text: "That is what the veil has always been for the women in my family. A small, quiet decision to be reverent. To arrive differently. To soften the day’s noise at the doorway of the sanctuary." },
          { type: "heading", text: "At the door of the sanctuary" },
          { type: "paragraph", text: "You can walk through the door with your mind still on the street outside. It takes a moment for the rest of you to catch up." },
          { type: "paragraph", text: "I keep coming back to that pause while the veil was still in my grandmother’s hands. The small work of finding the edge of the lace gives you that moment. Reverence, when it is real, seeks a shape." },
          { type: "illustration", alt: "An older woman adjusts the lace at a younger woman’s temple" },
          { type: "heading", text: "What lace remembers" },
          { type: "paragraph", text: "Fabric holds memory better than people do. The veil my mother wore to her baptism still carries the faintest trace of her mother’s rose oil. I wonder what someone will remember about mine." },
          { type: "paragraph", text: "If you are curious about wearing a veil for the first time, begin with the part my grandmother taught me. Hold it in both hands for a breath. Give yourself that long to arrive." },
        ],
      },
      es: {
        title: "El lenguaje del encaje",
        dek: "En el tiempo que tardaba en desdoblar su velo, mi abuela me enseñó a prepararme para la oración.",
        excerpt: "Luz Maria Hernández recuerda cómo se preparaban para orar las mujeres de su familia y lo que significa ponerse el velo después de tres generaciones.",
        category: "Herencia",
        genre: "Ensayo",
        authorRole: "fundadora",
        coverAlt: "Madre e hija de espaldas en el templo, con velos de color marfil y rosa",
        coverCaption: "Dos generaciones en oración. Ilustración para el diario.",
        tags: ["velo", "fe", "herencia", "tradición"],
        relatedLabel: "Conoce la historia de nuestra familia",
        body: [
          { type: "paragraph", text: "Hay un gesto que las mujeres de mi familia hemos repetido a lo largo de tres generaciones y que todavía me cuesta describir. Antes del culto, mi abuela sacaba el velo de entre las hojas de papel de china. Lo sostenía con las dos manos, respiraba y, con ese aire de quien acaba de tomar una decisión, se lo acomodaba sobre el pelo." },
          { type: "paragraph", text: "Eso ha sido siempre el velo para nosotras. La decisión íntima de entrar con reverencia, de dejar que el ruido del día se vaya apagando a las puertas del templo." },
          { type: "heading", text: "A la entrada del templo" },
          { type: "paragraph", text: "A veces una ya cruzó la puerta y sigue con la cabeza en la calle. Hace falta un momento para llegar del todo." },
          { type: "paragraph", text: "Pienso mucho en aquella pausa, cuando mi abuela aún tenía el velo entre las manos. A veces basta con buscar la orilla del encaje entre los dedos para darse ese tiempo. Así toma forma la reverencia." },
          { type: "illustration", alt: "Una mujer mayor le acomoda el encaje a una joven a la altura de la sien" },
          { type: "heading", text: "Lo que guarda el encaje" },
          { type: "paragraph", text: "Hay telas que tienen mejor memoria que una. En el velo que llevó mi mamá el día de su bautismo todavía se alcanza a distinguir el aroma del aceite de rosas que usaba su madre. Me pregunto qué recordará alguien del mío." },
          { type: "paragraph", text: "Si te da curiosidad usar un velo por primera vez, prueba lo que me enseñó mi abuela. Sostenlo entre las dos manos y respira. Date ese momento para llegar." },
        ],
      },
    },
  },
  {
    slug: "bali-to-guadalajara",
    author: "Esteban Ruiz",
    date: "2026-02-22",
    cover: "/images/story/stitching.webp",
    spread: "/images/story/lace.webp",
    relatedHref: "/shop",
    text: {
      en: {
        title: "Bali to Guadalajara",
        dek: "Follow a length of Bali lace from the first look at its pattern to the finished edge of a veil.",
        excerpt: "A closer look at the Bali lace selected for our veils, how we finish them in Guadalajara and the difference a scalloped edge makes.",
        category: "Craft",
        genre: "Essay",
        authorRole: "Head of Atelier",
        coverAlt: "Hands stitching the edge of a piece of lace",
        coverCaption: "Finishing a lace border by hand. Illustration for the Journal.",
        tags: ["craft", "Bali lace", "Guadalajara", "scalloped edge"],
        relatedLabel: "Compare the veils",
        body: [
          { type: "paragraph", text: "Hold a length of lace flat and you see a repeating pattern. Lift one corner and let the rest fall over your hand. The flowers crowd together on one side of the fold and all but disappear on the other. That second view tells you a great deal about how a veil will wear." },
          { type: "heading", text: "Choosing the lace" },
          { type: "paragraph", text: "Our veils begin with lace selected in Bali. The spaces between the stitches matter as much as the flowers. A field of open mesh lets light through. Where two folds overlap, the pattern grows darker and more intricate." },
          { type: "paragraph", text: "To see the effect for yourself, try looking at a piece of lace against a window, then against a dark sleeve. A detail you hardly noticed in the light can become the first thing you see." },
          { type: "illustration", alt: "Ivory lace, scissors and spools of thread on a wooden worktable" },
          { type: "heading", text: "Finishing in Guadalajara" },
          { type: "paragraph", text: "In Guadalajara, where we finish our veils, the eye travels to the border. On the Grace Veil, the scallops carry the pattern into a row of shallow curves. Each one casts a small shadow when the lace rests against the face." },
          { type: "paragraph", text: "Compare that silhouette with the simple edge of the Luz Veil. Both use Bali lace. Each little curve on the Grace catches the light. On the Luz, one fine line follows the folds of the lace over the shoulders." },
        ],
      },
      es: {
        title: "De Bali a Guadalajara",
        dek: "Seguimos una pieza de encaje de Bali desde que elegimos el dibujo hasta la última curva de la orilla de un velo.",
        excerpt: "Cómo elegimos el encaje de Bali, qué acabados damos a los velos en Guadalajara y cómo cambia la caída de un velo con la orilla festoneada.",
        category: "Oficio",
        genre: "Ensayo",
        authorRole: "jefe de taller",
        coverAlt: "Unas manos cosen la orilla de una pieza de encaje",
        coverCaption: "El acabado a mano de una orilla de encaje. Ilustración para el diario.",
        tags: ["oficio", "encaje de Bali", "Guadalajara", "orilla festoneada"],
        relatedLabel: "Compara los velos",
        body: [
          { type: "paragraph", text: "Extiende un tramo de encaje sobre la mesa y verás cómo se repite el dibujo. Ahora levanta una esquina y deja que la tela caiga sobre tu mano. De un lado del pliegue, las flores se juntan. Del otro, casi desaparecen. Ahí empiezas a ver cómo va a lucir el velo al ponértelo." },
          { type: "heading", text: "Cómo elegimos el encaje" },
          { type: "paragraph", text: "Elegimos en Bali el encaje de nuestros velos. Nos fijamos tanto en las flores como en los espacios que quedan entre las puntadas. Por la malla abierta pasa la luz. Donde se enciman dos pliegues, el dibujo se oscurece y se vuelve más complejo." },
          { type: "paragraph", text: "Puedes hacer la prueba. Mira un pedacito de encaje a contraluz junto a una ventana y luego colócalo sobre una manga oscura. Un detalle que apenas distinguías puede ser lo primero que te llame la atención." },
          { type: "illustration", alt: "Encaje marfil, tijeras y carretes de hilo sobre una mesa de trabajo de madera" },
          { type: "heading", text: "Los acabados en Guadalajara" },
          { type: "paragraph", text: "En Guadalajara, donde terminamos los velos a mano, nos detenemos en la orilla. En el Velo Grace, el dibujo remata en una serie de curvas suaves que llamamos festones. Cada una proyecta una pequeña sombra cuando el encaje roza la cara." },
          { type: "paragraph", text: "Compara esas curvas con la orilla sencilla del Velo Luz. Los dos llevan encaje de Bali. En el Grace, la mirada se detiene en cada festón. En el Luz sigue una línea fina que recorre los pliegues del encaje sobre los hombros." },
        ],
      },
    },
  },
  {
    slug: "one-hundred-years-of-light",
    author: "Luz Maria Hernández",
    date: "2026-01-12",
    cover: "/images/story/courtyard.webp",
    spread: "/images/story/walk.webp",
    relatedHref: "/centennial",
    text: {
      en: {
        title: "One Hundred Years of Light",
        dek: "A family reflection on a century of Sunday mornings and the veil designed to mark the occasion.",
        excerpt: "The centennial of La Luz del Mundo in 2026 inspired a commemorative veil and a family reflection on passing down a tradition of prayer.",
        category: "Heritage",
        genre: "Essay",
        authorRole: "Founder",
        coverAlt: "Lace hanging in a sunny Guadalajara courtyard framed by bougainvillea",
        coverCaption: "Morning in Guadalajara. Illustration for the Journal.",
        tags: ["centennial", "La Luz del Mundo", "heritage"],
        relatedLabel: "See the Centennial design",
        body: [
          { type: "paragraph", text: "The church my grandmother joined is a hundred years old this year. La Luz del Mundo began in Guadalajara in 1926. When I try to picture the whole century at once, I find myself thinking about a single Sunday morning." },
          { type: "paragraph", text: "There is the rustle of tissue paper as a veil comes out of its box. Then come the hymns. By the time the lace is folded away again, someone younger has seen how it is done." },
          { type: "illustration", alt: "Two women in veils walking beneath a colonnade" },
          { type: "heading", text: "What we hand on" },
          { type: "paragraph", text: "The card we designed for the Centennial veil carries two dates, 1926 and 2026. It has me thinking about the work of keeping something for the next person. A veil folded away in a drawer will keep for a long time. What happens to the custom of wearing it?" },
          { type: "paragraph", text: "I think of the women who made a place for a child next to them, close enough to see the flowers in the lace. That is how a hundred years of Sundays can fit into one morning." },
        ],
      },
      es: {
        title: "Cien años de luz",
        dek: "Un siglo de mañanas de domingo, visto desde nuestra familia y desde el velo que diseñamos para el centenario.",
        excerpt: "El centenario de La Luz del Mundo en 2026 nos inspiró a diseñar un velo conmemorativo y a pensar en cómo se hereda la costumbre de orar.",
        category: "Herencia",
        genre: "Ensayo",
        authorRole: "fundadora",
        coverAlt: "Un velo de encaje y bugambilias en un patio soleado de Guadalajara",
        coverCaption: "Una mañana en Guadalajara. Ilustración para el diario.",
        tags: ["centenario", "La Luz del Mundo", "herencia"],
        relatedLabel: "Descubre el diseño del Centenario",
        body: [
          { type: "paragraph", text: "La iglesia a la que se unió mi abuela cumple cien años. La Luz del Mundo nació en Guadalajara en 1926. Cuando trato de imaginarme el siglo entero, lo que me viene a la mente es una sola mañana de domingo." },
          { type: "paragraph", text: "Primero se oye el crujido del papel de china al sacar el velo de su caja. Luego vienen los himnos. Para cuando se vuelve a doblar el encaje, alguien más joven ya vio cómo se hace." },
          { type: "illustration", alt: "Dos mujeres con velo caminan por un corredor entre columnas" },
          { type: "heading", text: "Lo que dejamos en otras manos" },
          { type: "paragraph", text: "La tarjeta que diseñamos para el velo del Centenario lleva dos fechas, 1926 y 2026. He pensado mucho en lo que cuesta conservar algo para quien viene después. Un velo bien doblado en un cajón puede durar años. ¿Y la costumbre de ponérselo?" },
          { type: "paragraph", text: "Pienso en las mujeres que le hacían un lugar a una niña a su lado, tan cerquita que podía ver las flores del encaje. Así caben cien años de domingos en una sola mañana." },
        ],
      },
    },
  },
  {
    slug: "a-morning-in-nairobi",
    author: "Sofia Hernández",
    date: "2026-02-04",
    cover: "/images/traveler/nairobi.webp",
    spread: "/images/story/hymn.webp",
    relatedHref: "/traveler/nairobi",
    text: {
      en: {
        title: "A Morning in Nairobi",
        dek: "A short work of fiction inspired by the acacia on our Nairobi veil.",
        excerpt: "A fictional vignette about making room for a newcomer, inspired by the acacia tree on the Nairobi design in our Traveler Collection.",
        category: "Sisterhood",
        genre: "Fiction",
        authorRole: "Co-Founder",
        coverAlt: "A golden acacia tree beside a copper-tone pendant on olive lace",
        coverCaption: "The Nairobi motif. Design illustration for the Traveler Collection.",
        tags: ["Nairobi", "Traveler Collection", "acacia", "sisterhood", "fiction"],
        relatedLabel: "Explore the Nairobi veil",
        body: [
          { type: "paragraph", text: "By the time she reaches the door, the first hymn has begun. From the back of the room she can see a row of shoulders, an open book and, just beyond it, a square of sunlight on an empty seat." },
          { type: "paragraph", text: "She hesitates. A woman at the end of the row catches her eye and moves her bag to the floor. The next woman slides over a little. By the time the newcomer reaches them, the empty seat has traveled all the way to the aisle." },
          { type: "paragraph", text: "Her neighbor tilts the book so they can both see. A fold of olive lace slips forward over the page. In the light she can make out a small tree at its edge, the branches spreading wide enough to shade half a line of music." },
          { type: "illustration", alt: "Ivory lace beside a closed hymnal on a wooden pew" },
          { type: "heading", text: "The acacia in the lace" },
          { type: "paragraph", text: "The scene is imagined. The tree comes from the broad crowns of the acacias on the plains outside Nairobi. In our design a narrow trunk opens into fine branches, with little knots of gold across the canopy. Each time I look at it I picture one more person finding a place in the shade." },
        ],
      },
      es: {
        title: "Una mañana en Nairobi",
        dek: "Un relato de ficción inspirado en la acacia de nuestro velo de Nairobi.",
        excerpt: "Un relato de ficción sobre cómo hacerle un lugar a quien llega por primera vez, inspirado en la acacia del diseño Nairobi de la Colección Viajera.",
        category: "Hermandad",
        genre: "Ficción",
        authorRole: "cofundadora",
        coverAlt: "Una acacia dorada junto a un dije en tono cobre sobre encaje verde olivo",
        coverCaption: "La acacia de Nairobi. Ilustración del diseño para la Colección Viajera.",
        tags: ["Nairobi", "Colección Viajera", "acacia", "hermandad", "ficción"],
        relatedLabel: "Conoce el velo de Nairobi",
        body: [
          { type: "paragraph", text: "Cuando llega a la puerta, ya están cantando el primer himno. Desde el fondo alcanza a ver una hilera de hombros, un libro abierto y, un poco más allá, un cuadro de sol sobre un asiento vacío." },
          { type: "paragraph", text: "Se detiene. La mujer de la orilla la ve y baja su bolsa al piso. La de al lado se recorre un poquito. Para cuando la recién llegada alcanza la fila, el lugar vacío ha viajado hasta el pasillo." },
          { type: "paragraph", text: "Su vecina inclina el libro para que las dos puedan leer. Un pliegue de encaje verde olivo se desliza sobre la página. A contraluz se distingue un arbolito en la orilla. Sus ramas se abren tanto que le hacen sombra a medio pentagrama." },
          { type: "illustration", alt: "Un velo de encaje marfil junto a un himnario sobre una banca de madera" },
          { type: "heading", text: "La acacia en el encaje" },
          { type: "paragraph", text: "La escena es imaginaria. El árbol viene de las acacias de copa ancha que crecen en las llanuras a las afueras de Nairobi. En nuestro diseño, un tronco delgado se abre en ramas finas con nuditos de hilo dorado en la copa. Cada vez que lo miro, me imagino que a su sombra cabe alguien más." },
        ],
      },
    },
  },
];

function edition(lang: Locale): JournalPost[] {
  return entries.map(({ text, ...entry }) => ({ ...entry, ...text[lang] }));
}

export const JOURNAL_POSTS = edition("en");
const posts: Record<Locale, JournalPost[]> = { en: JOURNAL_POSTS, es: edition("es") };

export function getPostBySlug(slug: string, lang: Locale): JournalPost | undefined {
  return posts[lang].find((post) => post.slug === slug);
}

export function getRelatedPosts(slug: string, lang: Locale, limit = 3): JournalPost[] {
  const current = getPostBySlug(slug, lang);
  if (!current) return [];
  return posts[lang].filter((post) => post.slug !== slug)
    .sort((a, b) => {
      const priority = Number(b.category === current.category) - Number(a.category === current.category);
      return priority || b.date.localeCompare(a.date);
    })
    .slice(0, limit);
}

export function getSortedPosts(lang: Locale): JournalPost[] {
  return [...posts[lang]].sort((a, b) => b.date.localeCompare(a.date));
}

export function formatJournalDate(date: string, lang: Locale): string {
  return new Date(date).toLocaleDateString(lang === "es" ? "es-MX" : "en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  });
}
