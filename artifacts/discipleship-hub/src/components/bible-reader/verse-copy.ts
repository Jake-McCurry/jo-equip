// Standalone (no imports) so it runs under `node --experimental-strip-types` in tests.

export type CopyVerse = { verse: number; text: string };

/** "16–17, 19" style verse list: consecutive verses merge into en-dash ranges, gaps are comma-separated. */
export function verseRanges(verses: number[]): string {
  const sorted = Array.from(new Set(verses)).sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const start = sorted[i];
    while (i + 1 < sorted.length && sorted[i + 1] === sorted[i] + 1) i++;
    parts.push(start === sorted[i] ? String(start) : `${start}–${sorted[i]}`);
  }
  return parts.join(", ");
}

/**
 * Clipboard text for whole verses, in verse order, with the citation and translation.
 * One verse:  "<text>\n—John 3:16 (NET)"
 * Several:    "16 <text> 17 <text>\n—John 3:16–17 (NET)"
 */
export function verseCopyText(book: string, chapter: number, translation: string, verses: CopyVerse[]): string {
  const unique = new Map<number, string>();
  for (const v of verses) if (v.text.trim() && !unique.has(v.verse)) unique.set(v.verse, v.text.trim());
  const list = Array.from(unique, ([verse, text]) => ({ verse, text })).sort((a, b) => a.verse - b.verse);
  if (list.length === 0) return "";
  const body = list.length === 1 ? list[0].text : list.map(v => `${v.verse} ${v.text}`).join(" ");
  return `${body}\n—${book} ${chapter}:${verseRanges(list.map(v => v.verse))} (${translation})`;
}

/** Clipboard API first; falls back to an off-screen readonly textarea + execCommand (iframes, restricted contexts). */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) { await navigator.clipboard.writeText(text); return true; }
  } catch { /* fall through to the legacy path */ }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed"; ta.style.top = "-1000px"; ta.style.left = "-1000px"; ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  } catch { return false; }
}
