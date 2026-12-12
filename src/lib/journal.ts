// Journal entries are rendered at build time. Dates are local calendar dates.
export type JournalSection =
  | { type: "paragraph"; text: string }
  | { type: "heading"; text: string };

export interface JournalPost {
  slug: string;
  title: string;
  dek: string;
  excerpt: string;
  category: "Heritage" | "Craft" | "Sisterhood" | "Mission" | "Rituals";
  author: string;
  authorRole: string;
  date: string; // YYYY-MM-DD
  cover: string;
  coverAlt: string;
  coverCaption: string;
  featured?: boolean;
  tags: string[];
  body: JournalSection[];
  relatedLink: { href: string; label: string };
}

export const JOURNAL_POSTS: JournalPost[] = [
  {
    slug: "language-of-lace",
    title: "The Language of Lace",
    dek: "What my grandmother taught me about preparing for prayer, in the time it took her to unfold a veil.",
    excerpt:
      "Luz Maria Hernández reflects on three generations of women in her family and the small ritual of putting on a lace veil before worship.",
    category: "Heritage",
    author: "Luz Maria Hernández",
    authorRole: "Founder",
    date: "2026-03-14",
    cover: "/images/traveler/guadalajara-portrait.webp",
    coverAlt: "A woman wearing an ivory lace veil in soft morning light",
    coverCaption: "Guadalajara design preview from the Traveler Collection",
    featured: true,
    tags: ["veil", "faith", "heritage", "tradition"],
    body: [
      {
        type: "paragraph",
        text: "There is a moment in our family, repeated across three generations now, that I have never been able to fully describe. My grandmother would lift her veil from its tissue before worship, hold it in both hands for a breath, and then settle it over her hair like a decision.",
      },
      {
        type: "paragraph",
        text: "That is what the veil has always been for the women in my family. A small, quiet decision to be reverent. To arrive differently. To soften the day’s noise at the doorway of the sanctuary.",
      },
      { type: "heading", text: "At the door of the sanctuary" },
      {
        type: "paragraph",
        text: "You can walk through the door with your mind still on the street outside. It takes a moment for the rest of you to catch up.",
      },
      {
        type: "paragraph",
        text: "I keep coming back to that pause while the veil was still in my grandmother’s hands. The small work of finding the edge of the lace gives you that moment. Reverence, when it is real, seeks a shape.",
      },
      { type: "heading", text: "What lace remembers" },
      {
        type: "paragraph",
        text: "Fabric holds memory better than people do. The veil my mother wore to her first baptism still carries the faintest trace of her mother’s rose oil. I wonder what someone will remember about mine.",
      },
      {
        type: "paragraph",
        text: "If you are curious about wearing a veil for the first time, begin with the part my grandmother taught me. Hold it in both hands for a breath. Give yourself that long to arrive.",
      },
    ],
    relatedLink: { href: "/story", label: "Read our family story" },
  },
  {
    slug: "bali-to-guadalajara",
    title: "Bali to Guadalajara",
    dek: "Follow a length of Bali lace from the first look at its pattern to the finished edge of a veil.",
    excerpt:
      "A closer look at the Bali lace selected for our veils, how we finish them in Guadalajara and the difference a scalloped edge makes.",
    category: "Craft",
    author: "Esteban Ruiz",
    authorRole: "Head of Atelier",
    date: "2026-02-22",
    cover: "/images/traveler/manila.webp",
    coverAlt: "A jasmine blossom worked into the scalloped edge of dusty rose lace",
    coverCaption: "Detail of the Manila design preview from the Traveler Collection",
    tags: ["craft", "Bali lace", "Guadalajara", "scalloped edge"],
    body: [
      {
        type: "paragraph",
        text: "Hold a length of lace flat and you see a repeating pattern. Lift one corner and let the rest fall over your hand. The flowers crowd together on one side of the fold and all but disappear on the other. That second view tells you a great deal about how a veil will wear.",
      },
      { type: "heading", text: "Choosing the lace" },
      {
        type: "paragraph",
        text: "Our veils begin with lace selected in Bali. The spaces between the stitches matter as much as the flowers. A field of open mesh lets light through. Where two folds overlap, the pattern grows darker and more intricate.",
      },
      {
        type: "paragraph",
        text: "To see the effect for yourself, try looking at a piece of lace against a window, then against a dark sleeve. A detail you hardly noticed in the light can become the first thing you see.",
      },
      { type: "heading", text: "Finishing in Guadalajara" },
      {
        type: "paragraph",
        text: "In Guadalajara, where we finish our veils, the eye travels to the border. On the Grace Veil, the scallops carry the pattern into a row of shallow curves. Each one casts a small shadow when the lace rests against the face.",
      },
      {
        type: "paragraph",
        text: "Compare that silhouette with the simple edge of the Luz Veil. Both use Bali lace. One draws your attention to each little curve, the other lets your eye follow a single line all the way to the shoulder.",
      },
    ],
    relatedLink: { href: "/shop", label: "Compare the veils" },
  },
  {
    slug: "one-hundred-years-of-light",
    title: "One Hundred Years of Light",
    dek: "A family reflection on a century of Sunday mornings and the veil designed to mark the occasion.",
    excerpt:
      "The centennial of La Luz del Mundo in 2026 inspired a commemorative veil and a family reflection on passing down a tradition of prayer.",
    category: "Heritage",
    author: "Luz Maria Hernández",
    authorRole: "Founder",
    date: "2026-01-12",
    cover: "/images/traveler/bogota-portrait.webp",
    coverAlt: "A woman wearing a periwinkle lace veil",
    coverCaption: "Bogotá design preview from the Traveler Collection",
    tags: ["centennial", "La Luz del Mundo", "heritage"],
    body: [
      {
        type: "paragraph",
        text: "The church my grandmother joined is a hundred years old this year. La Luz del Mundo began there in 1926. When I try to picture the whole century at once, I find myself thinking about a single Sunday morning.",
      },
      {
        type: "paragraph",
        text: "There is the rustle of tissue paper as a veil comes out of its box. Then come the hymns. By the time the lace is folded away again, someone younger has seen how it is done.",
      },
      { type: "heading", text: "What we hand on" },
      {
        type: "paragraph",
        text: "Our Centennial design marks the years from 1926 to 2026. It has me thinking about the work of keeping something for the next person. A veil folded away in a drawer will keep for a long time. What happens to the custom of wearing it?",
      },
      {
        type: "paragraph",
        text: "I think of the women who made a place for a child next to them, close enough to see the flowers in the lace. That is how a hundred years of Sundays can fit into one morning.",
      },
    ],
    relatedLink: { href: "/centennial", label: "See the Centennial design" },
  },
  {
    slug: "a-morning-in-nairobi",
    title: "A Morning in Nairobi",
    dek: "An imagined scene inspired by the acacia on our Nairobi veil.",
    excerpt:
      "A fictional vignette about making room for a newcomer, inspired by the acacia tree on the Nairobi design in our Traveler Collection.",
    category: "Sisterhood",
    author: "Sofia Hernández",
    authorRole: "Co-Founder",
    date: "2026-02-04",
    cover: "/images/traveler/nairobi.webp",
    coverAlt: "A little gold acacia tree at the edge of olive lace",
    coverCaption: "Detail of the Nairobi design preview from the Traveler Collection",
    tags: ["Nairobi", "Traveler Collection", "acacia", "sisterhood", "fiction"],
    body: [
      {
        type: "paragraph",
        text: "By the time she reaches the door, the first hymn has begun. From the back of the room she can see a row of shoulders, an open book and, just beyond it, a square of sunlight on an empty seat.",
      },
      {
        type: "paragraph",
        text: "She hesitates. A woman at the end of the row catches her eye and moves her bag to the floor. The next woman slides over a little. By the time the newcomer reaches them, the empty seat has traveled all the way to the aisle.",
      },
      {
        type: "paragraph",
        text: "Her neighbor tilts the book so they can both see. A fold of olive lace slips forward over the page. In the light she can make out a small tree at its edge, the branches spreading wide enough to shade half a line of music.",
      },
      { type: "heading", text: "The acacia in the lace" },
      {
        type: "paragraph",
        text: "The scene is imagined. The tree comes from the broad crowns of the acacias on the plains outside Nairobi. In our design a narrow trunk opens into fine branches, with little knots of gold across the canopy. Each time I look at it I picture one more person finding a place in the shade.",
      },
    ],
    relatedLink: { href: "/traveler/nairobi", label: "Explore the Nairobi veil" },
  },
];

export function getPostBySlug(slug: string): JournalPost | undefined {
  return JOURNAL_POSTS.find((p) => p.slug === slug);
}

export function getRelatedPosts(slug: string, limit = 3): JournalPost[] {
  const current = getPostBySlug(slug);
  if (!current) return [];
  // Same category first, then most recent, excluding self
  return JOURNAL_POSTS.filter((p) => p.slug !== slug)
    .sort((a, b) => {
      const aCat = a.category === current.category ? 0 : 1;
      const bCat = b.category === current.category ? 0 : 1;
      if (aCat !== bCat) return aCat - bCat;
      return b.date.localeCompare(a.date);
    })
    .slice(0, limit);
}

export function getSortedPosts(): JournalPost[] {
  return [...JOURNAL_POSTS].sort((a, b) => b.date.localeCompare(a.date));
}

export function formatJournalDate(date: string): string {
  return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}
