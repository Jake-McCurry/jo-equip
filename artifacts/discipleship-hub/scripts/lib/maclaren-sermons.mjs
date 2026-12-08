// Parses Alexander Maclaren's Expositions of Holy Scripture: The Book of Psalms
// I. to XLIX. and Psalms LI. to CXLV. from the Project Gutenberg transcription
// (eBook #7925, both volumes). Used by scripts/generate-sermons.mjs.
//
// splitMaclaren() and maclarenWords() must match split_sermons() and the word
// count in scripts/verify-maclaren-sermons.py: the generator refuses a sermon
// whose word count differs from the verified one.

const ENTRY = /^(.*?) \((.*)\)$/;

const HEADINGS = { 1: "VOLUME I:", 2: "VOLUME II:" };

/**
 * [{ title, ref, lines }] for one Psalms volume, in contents order; lines start after the title line.
 * A volume ends at the next volume's heading, or at the end of the eBook.
 */
export function splitMaclaren(text, volume = 1) {
  const lines = text.replace(/\r/g, "").split("\n");
  const head = lines.findIndex(l => l.startsWith(HEADINGS[volume]));
  if (head < 0) throw new Error(`Maclaren: no heading for volume ${volume}`);
  const start = lines.findIndex((l, i) => i >= head && l.trim() === "CONTENTS") + 1;
  const entries = [];
  let cur = [];
  for (const l of lines.slice(start)) {
    if (l.startsWith("    ") && entries.length) break;
    if (!l.trim()) {
      if (cur.length) {
        const m = ENTRY.exec(cur.join(" "));
        if (!m) break;
        entries.push({ title: m[1], ref: m[2] });
        cur = [];
      }
      continue;
    }
    cur.push(l.trim());
  }
  const stop = lines.findIndex((l, i) => i > start && (l.startsWith("VOLUME ") || l.startsWith("*** END OF")));
  const pos = [];
  let i = start + entries.length;
  for (const e of entries) {
    while (lines[i].trim() !== e.title) i++;
    pos.push(i++);
  }
  pos.push(stop);
  return entries.map((e, k) => ({ ...e, lines: lines.slice(pos[k] + 1, pos[k + 1]) }));
}

const clean = t => t.replace(/_/g, " ").replace(/(\w)-(?=\w)/g, "$1");
export const maclarenWords = lines => (clean(lines.join("\n")).match(/[A-Za-z]+/g) ?? []).length;

function romanNum(s) {
  const v = { i: 1, v: 5, x: 10, l: 50, c: 100 };
  let n = 0;
  for (let i = 0; i < s.length; i++) n += v[s[i]] < (v[s[i + 1]] ?? 0) ? -v[s[i]] : v[s[i]];
  return n;
}
const BOOK_NAMES = { psalm: "Psalms", psalms: "Psalms", rev: "Revelation" };
/**
 * The contents reference -> { refLine, revised }.
 * "Psalm i. 1, 2; cl. 6" -> "Psalms 1:1,2 and Psalms 150:6"; "Psalm xxxi. 2, 3, R.V." -> revised;
 * "Psalm lxviii. 19, A.V. and R.V." -> revised and both.
 */
export function contentsRef(ref) {
  // "Psalm lxviii. 19, A.V. and R.V.": Maclaren prints the verse in both versions.
  const both = /,\s*A\.V\. and R\.V\.$/.test(ref);
  const revised = both || /,\s*R\.V\.$/.test(ref);
  let book = null;
  const parts = ref.replace(/,\s*(?:A\.V\. and )?R\.V\.$/, "").split(/;\s*/).map(part => {
    const m = /^(?:([A-Za-z]+)\.? )?([ivxlc]+)[.,]? ([\d,\-\s]+)$/.exec(part.trim());
    if (!m) throw new Error(`Maclaren: reference "${ref}"`);
    if (m[1]) book = BOOK_NAMES[m[1].toLowerCase()] ?? m[1];
    if (!book) throw new Error(`Maclaren: reference "${ref}" has no book`);
    return `${book} ${romanNum(m[2])}:${m[3].replace(/\s+/g, "")}`;
  });
  return { refLine: parts.join(" and "), revised, both };
}

const plain = s => s.replace(/_/g, "").replace(/\s+/g, " ").trim();
/** The transcription's "--" for a dash. */
const dashes = t => t.replace(/\s*--\s*/g, "—");
const indent = l => /^ */.exec(l)[0].length;
// "--PSALM i. 1, 2.", "--PSALM. lxv. 3.", "--PSALMS cxi. 3; cxii. 3.", "--PSALM cxxxiv." (whole psalm), "--(A.V.)."
const ATTRIBUTION = /\s*(?:--)?\s*(?:(?:PSALMS?\.?|REV\.)\s+[ivxlc]+\.?(?:\s[\d,\-\s]+)?(?:;\s*[ivxlc]+\.?\s[\d,\-\s]+)*(?:\(R\.V\.\))?|\(A\.V\.\))\.?$/;
const VERSION_LABEL = /\((A|R)\.V\.\)\.?$/;

/** { quote, blocks }: the texts printed before the sermon, and the body (paragraphs and indented verse). */
export function parseMaclaren(title, lines) {
  const groups = [];
  let cur = [];
  for (const l of [...lines, ""]) {
    if (!l.trim()) { if (cur.length) groups.push(cur); cur = []; } else cur.push(l);
  }
  const texts = [];
  let k = 0;
  for (; k < groups.length && groups[k].every(l => indent(l) >= 2); k++) {
    const t = plain(groups[k].join(" "));
    if (!ATTRIBUTION.test(t)) throw new Error(`Maclaren "${title}": text without a reference`);
    const label = VERSION_LABEL.exec(t)?.[1];
    texts.push({ text: t.replace(ATTRIBUTION, "").trim(), version: label && (label === "A" ? "Authorised Version" : "Revised Version") });
  }
  if (!texts.length) throw new Error(`Maclaren "${title}": no text`);
  const unquote = t => t.replace(/^'(.*)'$/, "$1");
  // A verse printed in both versions names each one: "‘…’ (Authorised Version) ‘…’ (Revised Version)".
  const labelled = texts.length > 1 && texts.some(t => t.version === "Authorised Version");
  const quote = texts.length === 1 ? unquote(texts[0].text)
    : texts.map(t => (labelled && t.version ? `${t.text} (${t.version})` : t.text)).join(" ");
  // The transcription closes each volume with "END OF VOL. I." after its last sermon.
  const body = groups.slice(k).filter(g => !/^END OF VOL\. [IVX]+\.$/.test(plain(g.join(" "))));
  const blocks = body.map(g =>
    g.every(l => indent(l) >= 2) ? { q: g.map(l => dashes(plain(l))) } : { p: dashes(plain(g.join(" "))) });
  return { quote: dashes(quote), texts, blocks };
}
