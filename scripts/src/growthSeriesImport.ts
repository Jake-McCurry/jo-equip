/**
 * Import ministry-supplied docx series for the Growth channel into the hub's
 * local article overlay, plus lossless HTML fragments for the PDF build
 * (growth-series:pdf).
 *
 *   tsx ./src/growthSeriesImport.ts [heart|prayer|adventure ...]   (default: all)
 *
 * Source text is kept literal. Only presentational normalization is applied:
 *   - the (optionally numbered) H1 becomes the page title;
 *   - paragraphs the manuscripts styled as headings but that are body-length
 *     become paragraphs; Heading 4 labels become bold paragraphs;
 *   - "• " bullet paragraphs become lists;
 *   - one-column boxed tables are unboxed: a bold title line becomes a
 *     sub-heading, and the ruled answer lines under study questions are
 *     dropped on the web (the PDF draws writing lines instead);
 *   - images become figures (optimized copies under public/images/articles).
 */
import { execFileSync } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import mammoth from "mammoth";
import { SERIES, type SeriesConfig } from "./growthSeriesConfig";

type Block =
  | { type: "p"; html: string }
  | { type: "h2" | "h3"; text: string }
  | { type: "ul" | "ol"; items: string[] }
  | { type: "table"; headers: string[]; rows: string[][] }
  | { type: "figure"; src: string; alt: string };

/* Internal block: study questions carry a flag used only by the PDF. */
type WorkBlock = Block & { question?: true };

interface Node {
  tag: "p" | "h1" | "h2" | "h3" | "h4" | "ul" | "ol" | "table";
  inner: string;
  text: string;
}

const workspace = path.resolve(import.meta.dirname, "../..");
const hub = path.join(workspace, "artifacts/discipleship-hub");
const MAX_HEADING_LENGTH = 70;
const IMG = /<img src="IMG(\d+)"[^>]*\/?>/g;

export function decodeText(value: string): string {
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
  const expression = /<(table|p|h1|h2|h3|h4|ul|ol)(?:\s[^>]*)?>([\s\S]*?)<\/\1>/gi;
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

const isAnswerLine = (text: string) => /^_{5,}$/.test(text.replace(/\s+/g, ""));

function cellHtml(cell: string): string {
  return [...cell.matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/gi)]
    .map(p => trimHtml(p[1]))
    .filter(Boolean)
    .join("<br>");
}

function tableBlocks(inner: string, where: string): WorkBlock[] {
  const rows = [...inner.matchAll(/<tr(?:\s[^>]*)?>([\s\S]*?)<\/tr>/gi)].map(row =>
    [...row[1].matchAll(/<td(?:\s[^>]*)?>([\s\S]*?)<\/td>/gi)].map(cell => cell[1]),
  );
  const width = Math.max(...rows.map(row => row.length));

  if (width === 1) {
    if (rows.length !== 1) throw new Error(`${where}: multi-row one-column table`);
    const paragraphs = [...rows[0][0].matchAll(/<p(?:\s[^>]*)?>([\s\S]*?)<\/p>/gi)].map(p => ({
      html: trimHtml(p[1]),
      text: decodeText(p[1]),
    }));
    const hasAnswerLines = paragraphs.some(p => isAnswerLine(p.text));
    const content = paragraphs.filter(p => p.text && !isAnswerLine(p.text));
    if (hasAnswerLines) {
      return content.map((p, i) =>
        i === content.length - 1
          ? { type: "p", html: p.html, question: true }
          : { type: "p", html: p.html },
      );
    }
    return content.map((p, i): WorkBlock => {
      const title = /^<strong>([^<]+)<\/strong>$/.exec(p.html);
      return i === 0 && title && p.text.length <= MAX_HEADING_LENGTH
        ? { type: "h3", text: p.text }
        : { type: "p", html: p.html };
    });
  }

  const cells = rows
    .map(row => row.map(cellHtml))
    .filter(row => row.some(Boolean));
  if (cells.some(row => row.length !== width)) throw new Error(`${where}: ragged table`);
  const headers = cells[0].map(h => h.replace(/^<strong>([\s\S]*)<\/strong>$/, "$1"));
  return [{ type: "table", headers, rows: cells.slice(1) }];
}

function toBlocks(
  nodes: Node[],
  figure: (n: number) => Block,
  where: string,
): WorkBlock[] {
  const blocks: WorkBlock[] = [];
  let bullets: string[] | null = null;
  const flush = () => {
    if (bullets) blocks.push({ type: "ul", items: bullets });
    bullets = null;
  };

  for (const node of nodes) {
    const images = [...node.inner.matchAll(IMG)].map(m => Number(m[1]));
    if (images.length && node.tag !== "table") {
      flush();
      for (const n of images) blocks.push(figure(n));
      const rest = trimHtml(node.inner.replace(IMG, ""));
      if (!decodeText(rest)) continue;
      node.inner = rest;
    }
    if (!node.text) continue;
    if (node.tag === "p" && /^•\s/.test(node.text)) {
      bullets ??= [];
      bullets.push(trimHtml(node.inner).replace(/^•\s*/, ""));
      continue;
    }
    flush();

    if (node.tag === "table") {
      if (images.length) throw new Error(`${where}: image inside a table`);
      blocks.push(...tableBlocks(node.inner, where));
      continue;
    }
    if (node.tag === "ul" || node.tag === "ol") {
      if (/<(ul|ol)\b/.test(node.inner)) throw new Error(`${where}: nested list`);
      const items = [...node.inner.matchAll(/<li(?:\s[^>]*)?>([\s\S]*?)<\/li>/gi)].map(item =>
        trimHtml(item[1]),
      );
      blocks.push({ type: node.tag, items });
      continue;
    }
    if (node.tag === "h4") {
      blocks.push({ type: "p", html: `<strong>${trimHtml(node.inner)}</strong>` });
      continue;
    }
    if ((node.tag === "h2" || node.tag === "h3") && node.text.length <= MAX_HEADING_LENGTH) {
      blocks.push({ type: node.tag, text: node.text });
      continue;
    }
    if (node.tag === "h1") throw new Error(`${where}: second title`);
    blocks.push({ type: "p", html: trimHtml(node.inner) });
  }
  flush();
  return blocks;
}

function descriptionFor(blocks: WorkBlock[]): string {
  const paragraph = blocks.find(
    block =>
      block.type === "p" &&
      !block.html.startsWith("<em>") &&
      !block.html.startsWith("<strong>") &&
      decodeText(block.html).length > 60,
  ) as Extract<Block, { type: "p" }> | undefined;
  const text = paragraph ? decodeText(paragraph.html) : "";
  return text.length <= 180 ? text : `${text.slice(0, 177).trimEnd()}…`;
}

const escapeAttr = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

function blocksToHtml(blocks: WorkBlock[]): string {
  return `${blocks
    .map(block => {
      switch (block.type) {
        case "p":
          return block.question
            ? `<p class="joapp-question">${block.html}</p>`
            : `<p>${block.html}</p>`;
        case "h2":
        case "h3":
          return `<${block.type}>${block.text}</${block.type}>`;
        case "ul":
        case "ol":
          return `<${block.type}>${block.items.map(item => `<li>${item}</li>`).join("")}</${block.type}>`;
        case "table":
          return `<table>${block.headers.length ? `<thead><tr>${block.headers.map(h => `<th>${h}</th>`).join("")}</tr></thead>` : ""}<tbody>${block.rows
            .map(row => `<tr>${row.map(c => `<td>${c}</td>`).join("")}</tr>`)
            .join("")}</tbody></table>`;
        case "figure":
          return `<figure><img src="${block.src}" alt="${escapeAttr(block.alt)}"></figure>`;
      }
    })
    .join("\n")}\n`;
}

const stripFlags = (blocks: WorkBlock[]): Block[] =>
  blocks.map(block => {
    if (block.type !== "p" || !block.question) return block;
    return { type: "p", html: block.html };
  });

function writeImage(source: Buffer, destination: string, photo: boolean): void {
  /* ImageMagick: cap the width, strip metadata; photos/watercolors as JPEG. */
  const args = ["-", "-strip", "-resize", "1400x>"];
  if (photo) args.push("-background", "white", "-flatten", "-quality", "84", "-sampling-factor", "4:2:0");
  else args.push("-dither", "None", "-colors", "256", "-define", "png:compression-level=9");
  execFileSync("magick", [...args, destination], { input: source });
}

async function importSeries(config: SeriesConfig): Promise<void> {
  const jsonOutput = path.join(hub, `src/data/local/articles/${config.subId}.json`);
  const htmlOutput = path.join(workspace, `scripts/data/local-articles/${config.subId}`);
  const imageDir = path.join(hub, `public/images/articles/${config.subId}`);
  await fs.rm(imageDir, { recursive: true, force: true });
  const hasPictures = Object.values(config.images).some(spec => !("table" in spec));
  if (hasPictures) await fs.mkdir(imageDir, { recursive: true });
  await fs.mkdir(htmlOutput, { recursive: true });

  const articles = [];
  const fragments: [string, string][] = [];
  const usedImages = new Set<string>();

  for (const [index, entry] of config.articles.entries()) {
    const source = path.join(workspace, config.sourceDir, entry.file);
    const where = `${config.subId}/${entry.id}`;
    const images: Buffer[] = [];
    const result = await mammoth.convertToHtml(
      { path: source },
      {
        convertImage: mammoth.images.imgElement(async image => {
          images.push(Buffer.from(await image.read("base64"), "base64"));
          return { src: `IMG${images.length}` };
        }),
      },
    );
    if (result.messages.some(message => message.type === "error")) {
      throw new Error(result.messages.map(message => message.message).join("\n"));
    }
    const nodes = parseTopLevel(result.value);
    const heading = nodes[0];
    if (heading?.tag !== "h1") throw new Error(`${where}: first node is not the title`);
    const title = heading.text.replace(/^\d+\.\s*/, "");
    if (title !== entry.title) {
      throw new Error(`${where}: title "${title}" does not match expected "${entry.title}"`);
    }

    const figure = (n: number): Block => {
      const key = `${entry.file.replace(/\.docx$/, "")}-${n}`;
      const spec = config.images[key];
      if (!spec) throw new Error(`${where}: no alt text configured for image ${key}`);
      const buffer = images[n - 1];
      if (!buffer) throw new Error(`${where}: missing image ${n}`);
      usedImages.add(key);
      if ("table" in spec) {
        const [first, ...rest] = spec.table.map(row =>
          row.map((cell, i) => (i === 0 ? `<strong>${cell}</strong>` : cell)),
        );
        /* Header-less: the source graphic has no header row. */
        return { type: "table", headers: [], rows: [first, ...rest] };
      }
      const file = `${spec.name}.${spec.photo ? "jpg" : "png"}`;
      writeImage(buffer, path.join(imageDir, file), spec.photo);
      return { type: "figure", src: `/images/articles/${config.subId}/${file}`, alt: spec.alt };
    };

    const blocks = toBlocks(nodes.slice(1), figure, where);
    const placed = Object.keys(config.images).filter(key => key.startsWith(`${entry.file.replace(/\.docx$/, "")}-`));
    if (images.length !== placed.length) {
      throw new Error(`${where}: ${images.length} images in docx, ${placed.length} configured`);
    }
    articles.push({
      id: entry.id,
      subId: config.subId,
      channelId: "growth",
      title,
      description: descriptionFor(blocks),
      pdf: `/articles/${config.subId}/${entry.id}.pdf`,
      localSource: true,
      contentDate: config.contentDate,
      blocks: stripFlags(blocks),
    });
    fragments.push([entry.id, blocksToHtml(blocks)]);
    console.log(`  [${index + 1}/${config.articles.length}] ${entry.id}: ${blocks.length} blocks, ${images.length} images`);
  }

  const unused = Object.keys(config.images).filter(key => !usedImages.has(key));
  if (unused.length) throw new Error(`${config.subId}: configured images not found: ${unused.join(", ")}`);

  await fs.writeFile(jsonOutput, `${JSON.stringify(articles, null, 2)}\n`);
  for (const file of await fs.readdir(htmlOutput)) await fs.rm(path.join(htmlOutput, file));
  await Promise.all(
    fragments.map(([id, html]) => fs.writeFile(path.join(htmlOutput, `${id}.html`), html)),
  );
  console.log(`Imported ${articles.length} ${config.subId} articles.`);
}

const requested = process.argv.slice(2);
const keys = requested.length ? requested : Object.keys(SERIES);
for (const key of keys) {
  const config = SERIES[key];
  if (!config) throw new Error(`Unknown series "${key}". Known: ${Object.keys(SERIES).join(", ")}`);
  console.log(`Importing ${key}…`);
  await importSeries(config);
}
