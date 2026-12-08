#!/usr/bin/env node
/**
 * Build the article PDFs for the docx-imported Growth series
 * (growth-series:import). Usage: tsx ./src/growthSeriesPdfBuild.ts [series ...]
 *
 * Article metadata and output paths come from the hub's local article overlay;
 * bodies come from the importer's lossless HTML fragments (study questions keep
 * their writing-line class). Local images are embedded as data URLs.
 */
import { existsSync, mkdirSync, readFileSync, statSync } from "node:fs";
import { resolve } from "node:path";
import puppeteer from "puppeteer";
import {
  prepareAttributesLocalHtml,
  renderArticlePdf,
  resolveChromiumPath,
} from "./articlesBuild";
import { SERIES } from "./growthSeriesConfig";

const ROOT = resolve(process.cwd(), "..");
const PUBLIC_DIR = resolve(ROOT, "artifacts/discipleship-hub/public");

interface LocalArticle {
  id: string;
  title: string;
  pdf: string;
  localSource: boolean;
}

async function main(): Promise<void> {
  const requested = process.argv.slice(2);
  const keys = requested.length ? requested : Object.keys(SERIES);
  const browser = await puppeteer.launch({
    headless: true,
    executablePath: resolveChromiumPath(),
    args: ["--no-sandbox", "--disable-setuid-sandbox", "--disable-dev-shm-usage"],
  });
  try {
    for (const key of keys) {
      const config = SERIES[key];
      if (!config) throw new Error(`Unknown series "${key}"`);
      const dataPath = resolve(ROOT, `artifacts/discipleship-hub/src/data/local/articles/${config.subId}.json`);
      const fragmentsDir = resolve(process.cwd(), `data/local-articles/${config.subId}`);
      const articles = JSON.parse(readFileSync(dataPath, "utf8")) as LocalArticle[];
      if (articles.length !== config.articles.length) {
        throw new Error(`${config.subId}: expected ${config.articles.length} articles; found ${articles.length}`);
      }
      for (const [index, article] of articles.entries()) {
        if (!article.localSource) throw new Error(`${article.id} is not marked as local source`);
        if (article.pdf !== `/articles/${config.subId}/${article.id}.pdf`) {
          throw new Error(`${article.id} has unexpected PDF path: ${article.pdf}`);
        }
        const fragmentPath = resolve(fragmentsDir, `${article.id}.html`);
        if (!existsSync(fragmentPath)) throw new Error(`Missing article fragment: ${fragmentPath}`);
        const bodyHtml = prepareAttributesLocalHtml(readFileSync(fragmentPath, "utf8"));
        const outPath = resolve(PUBLIC_DIR, article.pdf.replace(/^\/+/, ""));
        mkdirSync(resolve(outPath, ".."), { recursive: true });

        await renderArticlePdf(browser, {
          title: article.title,
          bodyHtml,
          sourceUrl: `equip.jesusonline.com/categories/growth/${config.subId}/${article.id}`,
          outPath,
          disableLigatures: true,
        });
        const kb = Math.round(statSync(outPath).size / 1024);
        console.log(`[${config.subId} ${index + 1}/${articles.length}] ${article.id} (${kb} KB)`);
      }
    }
  } finally {
    await browser.close();
  }
}

main().catch(error => {
  console.error("FATAL:", error);
  process.exit(1);
});
