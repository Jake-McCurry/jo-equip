export interface BookDownload {
  label: string;
  format: string;
  details: string;
  size: string;
  pdf: string;
}

export interface BookEdition {
  coverId: string;
  language: string;
  languageCode: string;
  /** Label shown above the edition title, written in the edition's language. */
  editionLabel: string;
  /** Short note about the downloads, written in the edition's language. */
  summary: string;
  /** Cover image alt-text suffix in the edition's language, e.g. "portada del libro". */
  coverAltSuffix: string;
  title: string;
  cover: string;
  downloads: BookDownload[];
}

export interface Book {
  id: string;
  title: string;
  subtitle?: string;
  author?: string;
  description?: string;
  cover: string;
  pdf: string;
  editions?: BookEdition[];
  /** Keep the book available at its direct URL without showing it in the library. */
  unlisted?: boolean;
}

/* The catalog retains every book so direct URLs and retired download pages keep working. */
const bookCatalog: Book[] = [
  {
    id: "waiting-on-god",
    title: "Waiting on God by Andrew Murray",
    subtitle: "A 31-Day Adventure into the Heart of God—4th Edition",
    author: "Andrew Murray",
    description: "A 31-day devotional journey of Scripture, reflection, and learning to wait on God with patience, trust, and hope.",
    cover: "/books/covers/waiting-on-god.jpg",
    pdf: "/books/waiting-on-god.pdf",
  },
  {
    id: "knowing-god",
    title: "Knowing God",
    cover: "/books/covers/knowing-god.jpg",
    pdf: "/books/knowing-god.pdf",
  },
  {
    id: "adventure-of-living-with-jesus",
    title: "The Adventure of Living with Jesus",
    cover: "/books/covers/adventure-of-living-with-jesus.jpg",
    pdf: "/books/adventure-of-living-with-jesus.pdf",
  },
  {
    id: "a-heart-after-god",
    title: "A Heart After God",
    subtitle: "Seven Reflections on the Inner Life",
    description:
      "Seven reflections on the inner life, including the importance of guarding your heart, living from your new identity in Christ, and depending on the Holy Spirit.",
    cover: "/books/covers/a-heart-after-god.jpg",
    pdf: "/books/a-heart-after-god.pdf",
  },
  {
    id: "who-is-the-real-jesus",
    title: "Who Is the Real Jesus?",
    cover: "/books/covers/who-is-the-real-jesus.jpg",
    pdf: "/books/who-is-the-real-jesus.pdf",
  },
  {
    id: "has-science-discovered-god",
    title: "Has Science Discovered God?",
    cover: "/books/covers/has-science-discovered-god.jpg",
    pdf: "/books/has-science-discovered-god.pdf",
  },
  {
    id: "beholding-the-majesty-of-god",
    title: "Beholding the Majesty of God",
    subtitle: "Exploring His Divine Attributes",
    cover: "/books/covers/beholding-the-majesty-of-god.jpg",
    pdf: "/books/beholding-the-majesty-of-god.pdf",
  },
  {
    id: "your-new-identity-in-christ",
    title: "Your New Identity in Christ",
    cover: "/books/covers/your-new-identity-in-christ.jpg",
    pdf: "/books/your-new-identity-in-christ.pdf",
  },
  {
    id: "walking-in-the-spirit",
    title: "Walking in the Spirit",
    cover: "/books/covers/walking-in-the-spirit.jpg",
    pdf: "/books/walking-in-the-spirit.pdf",
  },
  {
    id: "imparted-glory",
    title: "Imparted Glory",
    subtitle: "Redeemed Identity on Display",
    author: "Mary and Friends",
    description: "A ten-chapter study of the glory Jesus has given His followers and how our redeemed identity as God's beloved children is meant to be displayed in everyday life.",
    cover: "/books/covers/imparted-glory.jpg",
    pdf: "/books/imparted-glory.pdf",
  },
  {
    id: "the-abiding-room",
    title: "The Abiding Room",
    author: "Kevin Seacat",
    cover: "/books/covers/the-abiding-room.jpg",
    pdf: "/books/the-abiding-room.pdf",
  },
  {
    id: "extraordinary-evangelism",
    title: "Extraordinary Evangelism",
    author: "Dave R. Chapman",
    cover: "/books/covers/extraordinary-evangelism.jpg",
    pdf: "/books/extraordinary-evangelism.pdf",
  },
  {
    id: "extraordinary-evangelism-student-guide",
    title: "Extraordinary Evangelism: A Student Guide",
    author: "Dave R. Chapman",
    cover: "/books/covers/extraordinary-evangelism-student-guide.jpg",
    pdf: "/books/extraordinary-evangelism-student-guide.pdf",
    editions: [
      {
        coverId: "extraordinary-evangelism-student-guide-es",
        language: "Spanish",
        languageCode: "es",
        editionLabel: "Edición en español",
        summary: "Cada tamaño incluye un PDF interior de 45 páginas y el PDF correspondiente de la cubierta completa para impresión.",
        coverAltSuffix: "portada del libro",
        title: "Equipándote para alcanzar a otros con el evangelio de Jesucristo — Guía del estudiante",
        cover: "/books/covers/extraordinary-evangelism-student-guide-es.jpg",
        downloads: [
          {
            label: "Interior PDF",
            format: "U.S. Letter (8.5 × 11 in)",
            details: "45 pages",
            size: "1.8 MB",
            pdf: "/books/extraordinary-evangelism-student-guide-es-us-letter-interior.pdf",
          },
          {
            label: "Print cover spread PDF",
            format: "U.S. Letter (8.5 × 11 in)",
            details: "1 page",
            size: "1.4 MB",
            pdf: "/books/extraordinary-evangelism-student-guide-es-us-letter-cover.pdf",
          },
          {
            label: "Interior PDF",
            format: "A4",
            details: "45 pages",
            size: "1.9 MB",
            pdf: "/books/extraordinary-evangelism-student-guide-es-a4-interior.pdf",
          },
          {
            label: "Print cover spread PDF",
            format: "A4",
            details: "1 page",
            size: "2.0 MB",
            pdf: "/books/extraordinary-evangelism-student-guide-es-a4-cover.pdf",
          },
        ],
      },
      {
        coverId: "extraordinary-evangelism-student-guide-fr",
        language: "French",
        languageCode: "fr",
        editionLabel: "Édition française",
        summary: "Un seul PDF de 53 pages, de la couverture à la quatrième de couverture.",
        coverAltSuffix: "couverture du livre",
        title: "Une Évangélisation Extraordinaire : vous donner les moyens de parler de Christ à vos amis — Guide du participant",
        cover: "/books/covers/extraordinary-evangelism-student-guide-fr.jpg",
        downloads: [
          {
            label: "Complete PDF",
            format: "Letter size with cover",
            details: "53 pages",
            size: "1.8 MB",
            pdf: "/books/extraordinary-evangelism-student-guide-fr.pdf",
          },
        ],
      },
    ],
  },
  {
    id: "soul-prescription",
    title: "Soul Prescription",
    author: "Bill Bright and Henry Brandt",
    cover: "/books/covers/soul-prescription.jpg",
    pdf: "/books/soul-prescription.pdf",
  },
  /* Condensed edition of Soul Prescription — same interior ("5 Steps to True
     Healing and Freedom") but published under the "5 Steps to Break
     Destructive Behavior" cover, per the JO EQUIP BOOKS reference. */
  {
    id: "5-steps-to-break-destructive-behavior",
    title: "5 Steps to Break Destructive Behavior",
    author: "Bill Bright and Henry Brandt",
    cover: "/books/covers/5-steps-to-break-destructive-behavior.jpg",
    pdf: "/books/5-steps-to-break-destructive-behavior.pdf",
  },
  {
    id: "from-coping-to-cure",
    title: "From Coping to Cure",
    author: "Dr. Henry Brandt",
    cover: "/books/covers/from-coping-to-cure.jpg",
    pdf: "/books/from-coping-to-cure.pdf",
  },
  {
    id: "struggle-for-inner-peace",
    title: "The Struggle for Inner Peace",
    author: "Dr. Henry Brandt with Phil Landrum",
    cover: "/books/covers/struggle-for-inner-peace.jpg",
    pdf: "/books/struggle-for-inner-peace.pdf",
  },
  {
    id: "i-want-happiness-now",
    title: "I Want Happiness NOW!",
    author: "Dr. Henry Brandt with Phil Landrum",
    cover: "/books/covers/i-want-happiness-now.jpg",
    pdf: "/books/i-want-happiness-now.pdf",
  },
  {
    id: "timeless-love-transforming-love",
    title: "Timeless Love, Transforming Love",
    author: "Mary and Friends",
    cover: "/books/covers/timeless-love-transforming-love.jpg",
    pdf: "/books/timeless-love-transforming-love.pdf",
  },
  {
    id: "40-days-of-gods-love",
    title: "40 Days of God's Love",
    author: "Mary and Friends",
    cover: "/books/covers/40-days-of-gods-love.jpg",
    pdf: "/books/40-days-of-gods-love.pdf",
  },
  {
    id: "the-fathers-love",
    title: "The Father’s Love",
    subtitle: "Three Bible Study Lessons on the Parable of the Lost Son",
    author: "Mary and Friends",
    cover: "/books/covers/the-fathers-love.jpg",
    pdf: "/books/the-fathers-love.pdf",
  },
  {
    id: "jesus-life-of-love",
    title: "Jesus’ Life of Love",
    subtitle: "Ten Bible Study Lessons from the Gospels",
    author: "Mary and Friends",
    cover: "/books/covers/jesus-life-of-love.jpg",
    pdf: "/books/jesus-life-of-love.pdf",
  },
  {
    id: "the-power-of-love",
    title: "The Power of Love",
    subtitle: "Six Bible Study Lessons from Paul’s Letters",
    author: "Mary and Friends",
    cover: "/books/covers/the-power-of-love.jpg",
    pdf: "/books/the-power-of-love.pdf",
  },
  {
    id: "hearing-the-voice-of-god",
    title: "Hearing the Voice of God",
    author: "David Chadwick",
    cover: "/books/covers/hearing-the-voice-of-god.jpg",
    pdf: "/books/hearing-the-voice-of-god.pdf",
  },
  {
    id: "eight-great-ways-to-honor-your-husband",
    title: "Eight Great Ways to Honor Your Husband",
    author: "Marilynn Chadwick",
    cover: "/books/covers/eight-great-ways-to-honor-your-husband.jpg",
    pdf: "/books/eight-great-ways-to-honor-your-husband.pdf",
  },
  {
    id: "new-life-in-christ",
    title: "New Life in Christ",
    cover: "/books/covers/new-life-in-christ.jpg",
    pdf: "/books/new-life-in-christ.pdf",
  },
  {
    id: "eight-great-ways-to-honor-your-wife",
    title: "Eight Great Ways to Honor Your Wife",
    author: "David Chadwick",
    cover: "/books/covers/eight-great-ways-to-honor-your-wife.jpg",
    pdf: "/books/eight-great-ways-to-honor-your-wife.pdf",
  },
];

/* Display order for the public library. */
const listedBookIds = [
  "adventure-of-living-with-jesus",
  "a-heart-after-god",
  "your-new-identity-in-christ",
  "beholding-the-majesty-of-god",
  "walking-in-the-spirit",
  "imparted-glory",
  "who-is-the-real-jesus",
  "has-science-discovered-god",
  "extraordinary-evangelism",
  "extraordinary-evangelism-student-guide",
  "knowing-god",
  "soul-prescription",
  "5-steps-to-break-destructive-behavior",
  "new-life-in-christ",
  "hearing-the-voice-of-god",
  "the-abiding-room",
  "40-days-of-gods-love",
  "timeless-love-transforming-love",
  "the-fathers-love",
  "jesus-life-of-love",
  "the-power-of-love",
  "waiting-on-god",
  "eight-great-ways-to-honor-your-husband",
  "eight-great-ways-to-honor-your-wife",
  "from-coping-to-cure",
  "struggle-for-inner-peace",
  "i-want-happiness-now",
] as const;

const booksById = new Map(bookCatalog.map(book => [book.id, book]));

/* `books` includes unlisted catalog entries for direct/static routes. */
export const books: Book[] = [
  ...listedBookIds.map(id => booksById.get(id)!),
  ...bookCatalog.filter(book => book.unlisted),
];

/** Books shown on the public /books listing and its CollectionPage JSON-LD. */
export const listedBooks = books.filter(book => !book.unlisted);
