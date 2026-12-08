/**
 * Series definitions for growthSeriesImport.ts / growthSeriesPdfBuild.ts.
 *
 * Each docx is copied verbatim into attached_assets/<sourceDir>/NN.docx.
 * Image keys are "<NN>-<n>": the n-th image (1-based) in docx NN.
 *
 * The Prayer manuscripts embed six small two/three-column tables as pictures.
 * Those are transcribed (`table`) so they stay readable on phones; every other
 * picture is published as an optimized image with descriptive alt text.
 */

export interface ImageSpec {
  name: string;
  alt: string;
  /** JPEG (photos, watercolors) instead of PNG (flat graphics). */
  photo: boolean;
}

export interface TableSpec {
  /** Rows of cells; the first cell of each row is a bold label. */
  table: string[][];
}

export interface SeriesConfig {
  subId: string;
  sourceDir: string;
  contentDate: string;
  articles: { file: string; id: string; title: string }[];
  images: Record<string, ImageSpec | TableSpec>;
}

const heart: SeriesConfig = {
  subId: "a-heart-after-god",
  sourceDir: "attached_assets/heart-after-god-v091326f",
  contentDate: "2026-09-13",
  articles: [
    { file: "00.docx", id: "the-restless-heart", title: "The Restless Heart" },
    { file: "01.docx", id: "the-heart-reflects-the-person", title: "The Heart Reflects the Person" },
    { file: "02.docx", id: "god-looks-at-the-heart", title: "God Looks at the Heart" },
    { file: "03.docx", id: "understanding-the-inner-life-of-the-heart", title: "Understanding the Inner Life of the Heart" },
    { file: "04.docx", id: "the-need-for-a-new-heart", title: "The Need for a New Heart" },
    { file: "05.docx", id: "adoption-and-fellowship-the-journey-begins", title: "Adoption and Fellowship — The Journey Begins" },
    { file: "06.docx", id: "relationship-wholeheartedness-and-passion", title: "Relationship, Wholeheartedness, and Passion" },
    { file: "07.docx", id: "the-holy-spirit-and-the-transformation-of-the-heart", title: "The Holy Spirit and the Transformation of the Heart" },
    { file: "08.docx", id: "a-heart-that-remains", title: "A Heart That Remains" },
  ],
  images: {
    "00-1": {
      name: "body-soul-heart-spirit",
      photo: true,
      alt: "Nested diagram: Body (our physical being) contains Soul (our personality: mind, will, emotions), which contains Heart (our inner person: thoughts, understanding, beliefs and values, desires, volition), which contains Spirit (our connection with God: conscience)",
    },
    "01-1": {
      name: "still-pool",
      photo: true,
      alt: "A stone dropped into a still forest pool sends ripples across the reflection",
    },
    "01-2": {
      name: "body-soul-heart-spirit-watercolor",
      photo: true,
      alt: "Watercolor diagram: Body (our physical being) surrounds Soul (our personality: mind, will, emotions), which surrounds a heart shape, Heart (our inner person: thoughts, understanding, beliefs and values, desires, volition), with Spirit (our connection with God: conscience) at its center",
    },
    "02-1": {
      name: "house-cracked-foundation",
      photo: true,
      alt: "A neat white cottage with a garden whose stone foundation is visibly cracked",
    },
    "03-1": {
      name: "ships-instruments",
      photo: true,
      alt: "A ship’s wheel, gauges, compass and chart in a wheelhouse at sunset",
    },
    "03-2": {
      name: "identity-in-the-heart",
      photo: true,
      alt: "Heart-shaped diagram with Identity at the center, old self (Colossians 3:9) and new self (Colossians 3:10), surrounded by thoughts, values, emotions, desires, attitude and conscience (human spirit)",
    },
    "03-3": {
      name: "the-interaction-pattern",
      photo: true,
      alt: "The Interaction Pattern: thoughts form beliefs; beliefs shape values; values and emotions together generate desires; desires influence the will; choices collectively form our attitude; attitude shapes lifestyle. Conscience (human spirit) influences and evaluates each element",
    },
    "04-1": {
      name: "stethoscope-and-seedling",
      photo: true,
      alt: "A stethoscope in a tray beside a young plant in a pot, lit by sunlight near a cross",
    },
    "05-1": {
      name: "family-table",
      photo: true,
      alt: "A lamplit wooden table set with bread and a pitcher, chairs drawn up for a family meal",
    },
    "06-1": {
      name: "hearth-fire",
      photo: true,
      alt: "A fire burning in a stone hearth beneath a wooden cross, with kindling stacked beside it",
    },
    "07-1": {
      name: "sailboat",
      photo: true,
      alt: "A sailboat with full sails on calm water at sunrise, framed by a grapevine",
    },
    "08-1": {
      name: "vine-and-branches",
      photo: true,
      alt: "An old grapevine heavy with clusters of grapes above a sunlit vineyard",
    },
  },
};

const s = (label: string, ...rest: string[]) => [label, ...rest];

const prayer: SeriesConfig = {
  subId: "prayer",
  sourceDir: "attached_assets/prayer-series-v100126",
  contentDate: "2026-10-01",
  articles: [
    { file: "01.docx", id: "what-is-prayer", title: "What Is Prayer?" },
    { file: "02.docx", id: "why-pray", title: "Why Pray?" },
    { file: "03.docx", id: "prayer-and-fasting", title: "Prayer and Fasting" },
    { file: "04.docx", id: "a-c-t-s-of-prayer", title: "A.C.T.S. of Prayer" },
    { file: "05.docx", id: "five-prayers-of-repentance", title: "Five Prayers of Repentance" },
    { file: "06.docx", id: "pray-without-ceasing", title: "Pray Without Ceasing" },
    { file: "07.docx", id: "prayers-in-the-bible", title: "Prayers in the Bible" },
    { file: "08.docx", id: "praying-gods-names", title: "Praying God’s Names" },
    { file: "09.docx", id: "my-prayer-list", title: "My Prayer List" },
  ],
  images: {
    "01-1": {
      table: [
        s("Worship", "Tell God who He is. Thank Him for what He has done."),
        s("Fellowship", "Be still. Read a short passage. Listen for His voice."),
        s("Petition", "Tell Him your needs with thanksgiving, not anxiety."),
        s("JOY", "Pray for others by name. Then bring yourself last."),
      ],
    },
    "02-1": {
      table: [
        s("He invites you", "God wants you to pray and remain devoted to Him."),
        s("He listens", "When you call, He hears."),
        s("He answers", "He responds — often before the words are finished."),
        s("He draws near", "Prayer is how intimacy with the Father grows."),
        s("He blesses", "Your Father loves to give good gifts."),
        s("He meets needs", "You may come to the throne of grace for help."),
        s("He protects", "Prayer keeps you alert when the flesh is weak."),
        s("He gives wisdom", "Ask, and He gives generously."),
        s("He shapes you", "Prayer conforms your will to His."),
        s("He builds His kingdom", "The work of God advances through prayer."),
        s("He makes His presence known", "We learn to live before His face."),
        s("He is worthy", "Praise and worship belong to Him."),
      ],
    },
    "03-1": {
      table: [
        s("Seek God", "Use hunger as a call to prayer, not as a way to earn favor."),
        s("Repent", "Fasting often accompanies grief over sin and a return to the Lord."),
        s("Ask for help", "God’s people have fasted in crisis, danger, and need."),
        s("Listen", "Set aside noise and appetite so you can hear His voice."),
        s("Serve His mission", "The early church fasted when they sent workers and sought direction."),
      ],
    },
    "04-1": {
      table: [
        s("Adoration", "Praise the Father for who He is."),
        s("Confession", "Agree with God about sin — and about who you are in Christ."),
        s("Thanksgiving", "Thank Him for forgiveness, guidance, provision, and protection."),
        s("Supplication", "Ask for help, and intercede for others."),
      ],
    },
    "07-1": {
      table: [
        s("Hannah", "1 Samuel 1–2", "Barrenness poured out, then praise poured back."),
        s("David", "Psalm 51", "Confession that repents and asks for a clean heart."),
        s("Solomon", "1 Kings 8", "A king dedicating a house of prayer for the nations."),
        s("Jehoshaphat", "2 Chronicles 20", "We do not know what to do, but our eyes are on You."),
        s("Jonah", "Jonah 2", "Prayer from the depths at the end of running away."),
        s("Daniel", "Daniel 9", "Confession for a people, standing on God’s mercy."),
      ],
    },
    "09-1": {
      table: [
        s("Praying for My Family and Friends", "The people closest to your daily life."),
        s("Praying for My Church and Special Ministries", "Pastors, workers, and the work of the gospel."),
        s("Praying for My Community, State, and Nation", "Leaders, schools, neighbors, and public life."),
        s("Praying for Believers Around the World", "The church in other places, including those under pressure."),
        s("Other Prayers of Intercession", "Names and needs that do not fit the groups above."),
        s("Help Me with My Needs, Lord", "Your own concerns, brought last — not forgotten."),
      ],
    },
  },
};

const adventure: SeriesConfig = {
  subId: "adventure-living-jesus",
  sourceDir: "attached_assets/adventure-series-v091026e",
  contentDate: "2026-09-10",
  articles: [
    { file: "00.docx", id: "begin-the-adventure", title: "Begin the Adventure" },
    { file: "01.docx", id: "citizen-of-heaven", title: "Citizen of Heaven" },
    { file: "02.docx", id: "your-new-identity-in-christ", title: "Your New Identity in Christ" },
    { file: "03.docx", id: "the-holy-spirit-your-constant-companion", title: "The Holy Spirit — Your Constant Companion" },
    { file: "04.docx", id: "walking-by-faith-not-by-feelings", title: "Walking by Faith, Not by Feelings" },
    { file: "05.docx", id: "gods-word-your-road-map", title: "God’s Word — Your Road Map" },
    { file: "06.docx", id: "prayer-your-ongoing-conversation-with-god", title: "Prayer — Your Ongoing Conversation with God" },
    { file: "07.docx", id: "belonging-to-gods-family", title: "Belonging to God’s Family" },
    { file: "08.docx", id: "living-a-life-of-purpose", title: "Living a Life of Purpose" },
    { file: "09.docx", id: "continuing-with-jesus", title: "Continuing with Jesus" },
  ],
  images: {
    "00-1": {
      name: "the-path-ahead",
      photo: true,
      alt: "Line illustration of a winding path: an open gate, a butterfly, a heart, stepping stones, an open Bible, hands raised in prayer, a group of believers, and a compass beneath a tree",
    },
    "03-1": {
      name: "self-directed-christ-directed",
      photo: true,
      alt: "Two circles. Self-Directed: self on the throne, arrows pointing every direction. Christ-Directed: Christ on the throne and self yielded, arrows pointing inward and upward",
    },
    "03-2": {
      name: "restoring-fellowship-steps",
      photo: false,
      alt: "Three steps: 1. Choose to yield to God (Romans 12:2). 2. Confess your sins (1 John 1:9). 3. Trust God that He is in control (Romans 12:2)",
    },
    "03-3": {
      name: "spiritual-breathing",
      photo: false,
      alt: "Exhale: Confess your sins (1 John 1:9). Inhale: Ask the Holy Spirit to control you (Gal 5:16). Remember — Christ has freed you from the bondage of sin",
    },
    "03-4": {
      name: "fruit-of-the-spirit",
      photo: false,
      alt: "The fruit of the Spirit: love, joy, peace, patience, kindness, goodness, faithfulness, gentleness, self-control",
    },
    "05-1": {
      name: "two-taps-one-mind",
      photo: true,
      alt: "Two taps, labeled God’s viewpoint and world’s viewpoint, pour water into one basin labeled your mind, which flows out through a third tap below",
    },
    "05-2": {
      name: "five-ways-to-take-in-gods-word",
      photo: false,
      alt: "There are five basic ways for you to get fed on God’s Word: 1. Hear it taught. 2. Read it. 3. Study it. 4. Memorize key verses. 5. Meditation on its promises",
    },
    "08-1": {
      name: "people-around-you",
      photo: false,
      alt: "Line illustration of a believer with an open Bible at the center, connected to circles of family, friends, coworkers, neighbors and fellow believers",
    },
  },
};

export const SERIES: Record<string, SeriesConfig> = { heart, prayer, adventure };
