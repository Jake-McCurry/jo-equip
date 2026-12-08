/**
 * Import the Faith series (11 ministry-supplied docx manuscripts, v.110326)
 * into the hub's local article overlay plus lossless HTML fragments for the
 * PDF build (faith:pdf).
 *
 * Source text is kept literal. Only presentational normalization is applied:
 *   - the numbered H1 becomes the page title;
 *   - body paragraphs the manuscripts styled as Heading 2 become paragraphs;
 *   - "Walk by Faith" is a section heading in every article;
 *   - "Key Passage" labels are bolded consistently;
 *   - "• " bullet paragraphs become a list;
 *   - the Faith Cycle diagram becomes a figure.
 */
import fs from "node:fs/promises";
import path from "node:path";
import mammoth from "mammoth";

type Block =
  | { type: "p"; html: string }
  | { type: "h2" | "h3"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "figure"; src: string; alt: string };

interface Article {
  id: string;
  subId: "faith";
  channelId: "growth";
  title: string;
  description: string;
  pdf: string;
  localSource: true;
  contentDate: string;
  blocks: Block[];
}

interface Node {
  tag: "p" | "h1" | "h2" | "h3" | "h4" | "ul" | "ol";
  inner: string;
  text: string;
}

const workspace = path.resolve(import.meta.dirname, "../..");
const sourceDir = path.join(workspace, "attached_assets/faith-series-v110326");
const jsonOutput = path.join(
  workspace,
  "artifacts/discipleship-hub/src/data/local/articles/faith.json",
);
const htmlOutput = path.join(workspace, "scripts/data/local-articles/faith");
const imageOutput = path.join(workspace, "artifacts/discipleship-hub/public/images/articles/faith");
const imagePublicPath = "/images/articles/faith/the-faith-cycle.png";
const imageAlt =
  "The Faith Cycle (2 Cor 5:7, Heb 10:35–39): The Object, faith in God’s character; The Belief, confidence in God’s Word; The Action, perseverance in God’s will; The Result, fulfillment of God’s promises";
const contentDate = "2026-11-03";

/* Manuscript number → site article id. Order is the series order. */
const articleIds = [
  "introduction",
  "what-is-faith",
  "the-honest-cry-of-faith",
  "stepping-out-on-his-word",
  "faith-rests-on-who-god-is",
  "holding-to-his-promises-by-faith",
  "daily-dependence-for-the-next-step",
  "the-holy-spirits-role-in-faith",
  "the-adversarys-opposition-to-faith",
  "faiths-supernatural-resources",
  "growing-in-faith",
] as const;

/* Longest genuine section heading is ~52 characters; anything longer that the
   manuscript styled as a heading is a body paragraph. */
const MAX_HEADING_LENGTH = 70;

function decodeText(value: string): string {
  return value
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function trimHtml(value: string): string {
  return value
    .replace(/\s+/g, " ")
    .replace(/<br\s*\/?>/gi, "<br>")
    .replace(/>\s+</g, "><")
    .trim();
}

function parseTopLevel(html: string): Node[] {
  const nodes: Node[] = [];
  const expression = /<(p|h1|h2|h3|h4|ul|ol)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
  let match: RegExpExecArray | null;
  while ((match = expression.exec(html))) {
    nodes.push({
      tag: match[1].toLowerCase() as Node["tag"],
      inner: match[2].trim(),
      text: decodeText(match[2]),
    });
  }
  return nodes;
}

function toBlocks(nodes: Node[]): Block[] {
  const blocks: Block[] = [];
  let bullets: string[] | null = null;
  const flush = () => {
    if (bullets) blocks.push({ type: "ul", items: bullets });
    bullets = null;
  };

  for (const node of nodes) {
    if (!node.text && !node.inner.includes("<img")) continue;
    if (node.inner.includes('src="FAITH_CYCLE"')) {
      flush();
      blocks.push({ type: "figure", src: imagePublicPath, alt: imageAlt });
      continue;
    }
    if (node.tag === "p" && node.text.startsWith("• ")) {
      bullets ??= [];
      bullets.push(trimHtml(node.inner).replace(/^•\s*/, ""));
      continue;
    }
    flush();

    if (node.text === "Walk by Faith") {
      blocks.push({ type: "h2", text: node.text });
      continue;
    }
    if (node.tag === "p" && /^Key Passage\s*\|/.test(node.text)) {
      const reference = node.text.replace(/^Key Passage\s*\|\s*/, "");
      blocks.push({ type: "p", html: `<strong>Key Passage</strong> | ${reference}` });
      continue;
    }
    if (node.tag === "ul" || node.tag === "ol") {
      const items = [...node.inner.matchAll(/<li(?:\s[^>]*)?>([\s\S]*?)<\/li>/gi)].map(item =>
        trimHtml(item[1]),
      );
      blocks.push({ type: node.tag, items });
      continue;
    }
    if (
      (node.tag === "h2" || node.tag === "h3" || node.tag === "h4") &&
      node.text.length <= MAX_HEADING_LENGTH
    ) {
      blocks.push({ type: node.tag === "h2" ? "h2" : "h3", text: node.text });
      continue;
    }
    blocks.push({ type: "p", html: trimHtml(node.inner) });
  }
  flush();
  return blocks;
}

function descriptionFor(blocks: Block[]): string {
  /* First substantial body paragraph after the key-passage quotation. */
  const paragraph = blocks.find(
    block =>
      block.type === "p" &&
      !block.html.startsWith("<em>") &&
      !block.html.startsWith("<strong>Key Passage") &&
      decodeText(block.html).length > 60,
  ) as Extract<Block, { type: "p" }> | undefined;
  const text = paragraph ? decodeText(paragraph.html) : "";
  return text.length <= 180 ? text : `${text.slice(0, 177).trimEnd()}…`;
}

function blocksToHtml(blocks: Block[]): string {
  return `${blocks
    .map(block => {
      switch (block.type) {
        case "p":
          return `<p>${block.html}</p>`;
        case "h2":
        case "h3":
          return `<${block.type}>${block.text}</${block.type}>`;
        case "ul":
        case "ol":
          return `<${block.type}>${block.items.map(item => `<li>${item}</li>`).join("")}</${block.type}>`;
        case "figure":
          return `<figure><img src="${block.src}" alt="${block.alt}"></figure>`;
      }
    })
    .join("\n")}\n`;
}

async function main(): Promise<void> {
  const articles: Article[] = [];
  let diagram: Buffer | undefined;

  for (const [number, id] of articleIds.entries()) {
    const source = path.join(sourceDir, `${String(number).padStart(2, "0")}.docx`);
    const images: Buffer[] = [];
    const result = await mammoth.convertToHtml(
      { path: source },
      {
        convertImage: mammoth.images.imgElement(async image => {
          images.push(Buffer.from(await image.read("base64"), "base64"));
          return { src: "FAITH_CYCLE" };
        }),
      },
    );
    if (result.messages.some(message => message.type === "error")) {
      throw new Error(result.messages.map(message => message.message).join("\n"));
    }
    const expectedImages = number === 1 || number === 10 ? 1 : 0;
    if (images.length !== expectedImages) {
      throw new Error(`${id}: expected ${expectedImages} image(s), found ${images.length}`);
    }
    if (images[0]) {
      if (diagram && !diagram.equals(images[0])) {
        throw new Error("The two Faith Cycle diagrams differ; both cannot share one image");
      }
      diagram = images[0];
    }

    const nodes = parseTopLevel(result.value);
    const heading = nodes[0];
    if (heading?.tag !== "h1") throw new Error(`${id}: first node is not the title`);
    const title = heading.text.replace(/^\d+\.\s*/, "");
    if (number > 0 && !heading.text.startsWith(`${number}. `)) {
      throw new Error(`${id}: title "${heading.text}" does not carry number ${number}`);
    }

    const blocks = toBlocks(nodes.slice(1));
    const headings = blocks.flatMap(block => (block.type === "h2" ? [block.text] : []));
    if (number > 0) {
      for (const required of ["Main Takeaway", "Walk by Faith"]) {
        if (!headings.includes(required)) throw new Error(`${id}: missing "${required}" heading`);
      }
    }
    const last = blocks.at(-1);
    if (last?.type !== "p" || !/^<em>Key passages?:/.test(last.html)) {
      throw new Error(`${id}: does not end with its key-passage list`);
    }

    articles.push({
      id,
      subId: "faith",
      channelId: "growth",
      title,
      description: descriptionFor(blocks),
      pdf: `/articles/faith/${id}.pdf`,
      localSource: true,
      contentDate,
      blocks,
    });
  }

  if (!diagram) throw new Error("Faith Cycle diagram not found");

  await fs.mkdir(path.dirname(jsonOutput), { recursive: true });
  await fs.mkdir(htmlOutput, { recursive: true });
  await fs.mkdir(imageOutput, { recursive: true });
  await fs.writeFile(jsonOutput, `${JSON.stringify(articles, null, 2)}\n`);
  await fs.writeFile(path.join(workspace, "artifacts/discipleship-hub/public", imagePublicPath), diagram);
  await Promise.all(
    articles.map(article =>
      fs.writeFile(path.join(htmlOutput, `${article.id}.html`), blocksToHtml(article.blocks)),
    ),
  );
  console.log(`Imported ${articles.length} Faith articles.`);
}

await main();
