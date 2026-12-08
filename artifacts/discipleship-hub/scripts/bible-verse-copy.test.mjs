import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { verseCopyText, verseRanges } from "../src/components/bible-reader/verse-copy.ts";

test("verse copy text: empty, single, contiguous and non-contiguous selections", () => {
  assert.equal(verseCopyText("John", 3, "NET", []), "");
  assert.equal(verseCopyText("John", 3, "NET", [{ verse: 16, text: "   " }]), "");
  assert.equal(verseCopyText("John", 3, "NET", [{ verse: 16, text: "For God so loved the world." }]),
    "For God so loved the world.\n—John 3:16 (NET)");
  assert.equal(verseCopyText("John", 3, "KJV", [{ verse: 17, text: "B" }, { verse: 16, text: "A" }]),
    "16 A 17 B\n—John 3:16–17 (KJV)");
  assert.equal(verseCopyText("John", 3, "NET", [{ verse: 18, text: "C" }, { verse: 16, text: "A" }]),
    "16 A 18 C\n—John 3:16, 18 (NET)");
  assert.equal(verseRanges([1, 2, 3, 5, 7, 8, 8]), "1–3, 5, 7–8");
});

test("reader verses are drag-selectable spans, not <button> elements", () => {
  const src = readFileSync(new URL("../src/components/bible-reader/PassageView.tsx", import.meta.url), "utf8");
  const scripture = src.slice(src.indexOf('className="br-scripture'), src.indexOf("{next && ("));
  assert.ok(!/<button\b/.test(scripture), "verse text must not render inside <button>");
  assert.match(src, /<span role="button" tabIndex=\{0\}/);
  assert.match(src, /select-text/);
  assert.match(src, /br-vnum select-none/);
  assert.match(src, /if \(hasTextSelection\(\)\) return;/);
  assert.match(src, /e\.key !== "Enter" && e\.key !== " "/);
});
