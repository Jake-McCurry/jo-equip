import { useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties, KeyboardEvent, MouseEvent, ReactNode } from "react";
import { AlertCircle, BookA, Bookmark, BookmarkCheck, Check, ChevronRight, Copy, Languages, StickyNote } from "lucide-react";
import type { DictIndex } from "@/components/bible-dictionary/dictionary-data";
import { chapterMarks, segmentByMarks } from "./dictionary-marks";
import { getNextChapter } from "./catalog";
import { refLabel, translationLabel, washFor, type Location, type Passage } from "./reader-utils";
import type { VerseRecord } from "./study-storage";
import { scrollToPassage } from "./passage-scroll";
import { alignKjv, segmentKjv, type KjvTag } from "./strongs-align";
import { copyToClipboard, verseCopyText } from "./verse-copy";

/** True when the reader has drag-highlighted text; a tap that ends a highlight must not toggle anything. */
const hasTextSelection = () => !!window.getSelection()?.toString().trim();

/**
 * Tappable inline text. A <span role="button"> rather than a <button>, because browsers do not
 * let people drag-select text inside or across <button> elements.
 */
function Tap({ onActivate, className, children, ...aria }: {
  onActivate: () => void; className: string; children: ReactNode;
  "aria-label": string; "aria-pressed"?: boolean; "aria-current"?: "true"; style?: CSSProperties;
}) {
  const onClick = (e: MouseEvent) => { if (hasTextSelection()) return; e.stopPropagation(); onActivate(); };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault(); e.stopPropagation(); onActivate();
  };
  return <span role="button" tabIndex={0} onClick={onClick} onKeyDown={onKeyDown} className={`${className} cursor-pointer select-text`} {...aria}>{children}</span>;
}

type Props = {
  loc: Location;
  navigationId: number;
  passage: Passage | null;
  loading: boolean;
  error: string;
  onRetry: () => void;
  records: VerseRecord[];
  selected?: number;
  onSelect: (verse: number) => void;
  chapterSaved: boolean;
  onToggleChapter: () => void;
  onGo: (loc: Location) => void;
  /** KJV only: Strong's-tagged words for this chapter (null while loading). */
  strongs?: { on: boolean; tags: Record<string, KjvTag[]> | null; error: string; onToggle: () => void; onWord: (verse: number, num: string) => void; active?: string | null };
  /** Easton dictionary names marked in the text (NET and KJV); index is null while loading. */
  dictionary: { on: boolean; index: DictIndex | null; error: string; onToggle: () => void; onRetry: () => void; onEntry: (slug: string) => void; active?: string | null };
};

export function PassageView({ loc, navigationId, passage, loading, error, onRetry, records, selected, onSelect, chapterSaved, onToggleChapter, onGo, strongs, dictionary }: Props) {
  const lastNavigation = useRef(-1);
  useEffect(() => scrollToPassage(loc, passage, loading, error, navigationId, lastNavigation),
    [passage, loading, error, loc.book, loc.chapter, loc.verse, loc.translation, navigationId]);

  const next = getNextChapter(loc.book, loc.chapter);
  const tagged = strongs?.on ? strongs.tags : null;
  const marks = useMemo(() => (dictionary.on && dictionary.index && passage ? chapterMarks(dictionary.index, `${loc.book} ${loc.chapter}`, passage.verses) : null),
    [dictionary.on, dictionary.index, passage, loc.book, loc.chapter]);
  // Drag-highlighting across verses offers a one-click copy of the whole verses touched.
  const scriptureRef = useRef<HTMLDivElement>(null);
  const [dragCopy, setDragCopy] = useState<{ text: string; label: string; top: number; left: number } | null>(null);
  const [dragCopied, setDragCopied] = useState(false);
  const [copyError, setCopyError] = useState("");
  useEffect(() => {
    let frame = 0;
    const update = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const root = scriptureRef.current, sel = window.getSelection();
        if (!root || !passage || !sel || sel.isCollapsed || sel.rangeCount === 0 || !sel.toString().trim()) { setDragCopy(null); return; }
        const range = sel.getRangeAt(0);
        if (!root.contains(range.commonAncestorContainer)) { setDragCopy(null); return; }
        const nums = Array.from(root.querySelectorAll<HTMLElement>("[data-verse]")).filter(el => range.intersectsNode(el)).map(el => Number(el.dataset.verse));
        const verses = passage.verses.filter(v => nums.includes(v.verse));
        const text = verseCopyText(loc.book, loc.chapter, translationLabel(loc.translation), verses);
        const rect = range.getBoundingClientRect();
        if (!text || (rect.width === 0 && rect.height === 0)) { setDragCopy(null); return; }
        const label = text.slice(text.lastIndexOf("\n—") + 2).replace(/ \(.*\)$/, "");
        const half = 110;
        const left = Math.min(window.innerWidth - half - 8, Math.max(half + 8, rect.left + rect.width / 2));
        const top = rect.bottom + 56 > window.innerHeight ? Math.max(8, rect.top - 56) : rect.bottom + 10;
        setDragCopy(prev => (prev && prev.text === text ? { ...prev, top, left } : { text, label, top, left }));
      });
    };
    document.addEventListener("selectionchange", update);
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { cancelAnimationFrame(frame); document.removeEventListener("selectionchange", update); window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [passage, loc.book, loc.chapter, loc.translation]);
  useEffect(() => { setDragCopied(false); setCopyError(""); }, [dragCopy?.text]);
  const copyDragged = async () => {
    if (!dragCopy) return;
    const ok = await copyToClipboard(dragCopy.text);
    if (ok) { setDragCopied(true); window.setTimeout(() => setDragCopied(false), 2000); }
    else setCopyError("Your browser blocked copying. Press Ctrl+C (⌘C on Mac) to copy the highlighted text.");
  };

  const vnum = (v: number, isSel: boolean, label: string) => (
    <Tap onActivate={() => onSelect(v)} aria-pressed={isSel} aria-label={`Select ${label}`} className="br-vnum-btn"><sup className="br-vnum select-none">{v}</sup></Tap>
  );

  return (
    <article aria-labelledby="br-title" className="br-card px-5 py-6 md:px-10 md:py-9">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--color-border-soft)] pb-5">
        <div>
          <p className="br-eyebrow">{translationLabel(loc.translation)} Bible</p>
          <h1 id="br-title" className="mt-1 text-4xl md:text-5xl text-[var(--color-hero)]">{loc.book} {loc.chapter}</h1>
        </div>
        <div className="flex flex-wrap items-center gap-x-5">
        <button type="button" onClick={dictionary.onToggle} aria-pressed={dictionary.on} className={`br-link inline-flex items-center gap-2 ${dictionary.on ? "!text-[var(--color-action-warm)]" : ""}`}>
          <BookA size={17} /> {dictionary.on ? "Hide names" : "Show names"}
        </button>
        {strongs && (
          <button type="button" onClick={strongs.onToggle} aria-pressed={strongs.on} className={`br-link inline-flex items-center gap-2 ${strongs.on ? "!text-[var(--color-action-warm)]" : ""}`}>
            <Languages size={17} /> {strongs.on ? "Hide Strong’s" : "Show Strong’s"}
          </button>
        )}
        <button type="button" onClick={onToggleChapter} aria-pressed={chapterSaved} className={`br-link inline-flex items-center gap-2 ${chapterSaved ? "!text-[var(--color-action-warm)]" : ""}`}>
          {chapterSaved ? <BookmarkCheck size={17} /> : <Bookmark size={17} />} {chapterSaved ? "Chapter saved" : "Save chapter"}
        </button>
        </div>
      </header>

      {loading && (
        <div role="status" aria-label="Loading chapter" className="mt-6 space-y-3">
          {Array.from({ length: 9 }, (_, i) => <div key={i} className="br-skel h-5" style={{ width: `${92 - (i * 7) % 30}%` }} />)}
        </div>
      )}
      {!loading && error && (
        <div role="alert" className="mt-6 rounded border border-[var(--warm-300)] bg-[var(--warm-50)] p-4 text-[var(--color-text)]">
          <p className="flex items-start gap-2 font-semibold"><AlertCircle size={18} className="mt-0.5 shrink-0 text-[var(--color-action-warm)]" />{error}</p>
          <button type="button" onClick={onRetry} className="br-btn-primary mt-3">Try again</button>
        </div>
      )}
      {!loading && !error && passage && (
        <>
          {/* One hint line whose wording follows the mode, so loading the dictionary does not move the text. */}
          {dictionary.on && dictionary.error ? (
            <p role="alert" className="mt-3 text-sm font-semibold text-[var(--color-action-warm)]">
              {dictionary.error}{" "}<button type="button" onClick={dictionary.onRetry} className="underline">Try again</button>
            </p>
          ) : (
            <p className="mt-3 text-sm text-[var(--color-text-muted)]" aria-live="polite">
              {tagged ? "Tap a word for its Strong’s entry, or a verse number to highlight, bookmark, note, or share the verse."
                : marks ? "Tap a marked name for its dictionary entry, or a verse number for the verse."
                : dictionary.on ? "Loading names from Easton’s Bible Dictionary…"
                : "Tap or click a verse to highlight, bookmark, note, or share it."}
            </p>
          )}
          {strongs?.on && strongs.error && <p role="alert" className="mt-2 text-sm font-semibold text-[var(--color-action-warm)]">{strongs.error}</p>}
          {strongs?.on && !strongs.tags && !strongs.error && <p role="status" className="mt-2 text-sm text-[var(--color-text-muted)]">Loading Strong’s numbers…</p>}
          <div ref={scriptureRef} className="br-scripture mt-5">
            {passage.verses.map(v => {
              const rec = records.find(r => r.verse === v.verse);
              const isSel = selected === v.verse;
              const label = `${refLabel(loc.book, loc.chapter, v.verse)}${rec?.bookmark ? ", bookmarked" : ""}${rec?.highlight ? `, ${rec.highlight} highlight` : ""}${rec?.note ? ", has note" : ""}`;
              if (tagged) {
                const segments = segmentKjv(v.text, alignKjv(v.text, tagged[String(v.verse)] ?? []));
                return (
                  <span key={v.verse} id={`v${v.verse}`} data-verse={v.verse} className={`br-verse scroll-mt-28 ${isSel ? "is-selected" : ""}`} style={rec?.highlight ? { backgroundColor: washFor(rec.highlight) } : undefined}>
                    {vnum(v.verse, isSel, label)}
                    {segments.map((seg, i) => seg.strongs
                      ? <Tap key={i} onActivate={() => strongs!.onWord(v.verse, seg.strongs!)} aria-label={`${seg.text}, Strong's ${seg.strongs}`}
                          className={`br-sword ${strongs!.active === seg.strongs ? "is-active" : ""}`}>{seg.text}</Tap>
                      : <span key={i}>{seg.text}</span>)}
                    {rec?.bookmark && <BookmarkCheck size={13} className="inline ml-1 -mt-0.5 text-[var(--color-action-warm)]" aria-hidden="true" />}
                    {rec?.note && <StickyNote size={13} className="inline ml-1 -mt-0.5 text-[var(--color-hero)]" aria-hidden="true" />}
                    {" "}
                  </span>
                );
              }
              if (marks) {
                const segments = segmentByMarks(v.text, marks[v.verse] ?? []);
                return (
                  <span key={v.verse} id={`v${v.verse}`} data-verse={v.verse} className={`br-verse br-verse-atomic scroll-mt-28 ${isSel ? "is-selected" : ""}`} style={rec?.highlight ? { backgroundColor: washFor(rec.highlight) } : undefined}>
                    {vnum(v.verse, isSel, label)}
                    {segments.map((seg, i) => seg.slug
                      ? <Tap key={i} onActivate={() => dictionary.onEntry(seg.slug!)} aria-label={`${seg.text}: dictionary entry “${seg.title}”`}
                          aria-current={dictionary.active === seg.slug ? "true" : undefined}
                          className={`br-dword ${dictionary.active === seg.slug ? "is-active" : ""}`}>{seg.text}</Tap>
                      : <span key={i}>{seg.text}</span>)}
                    {rec?.bookmark && <BookmarkCheck size={13} className="inline ml-1 -mt-0.5 text-[var(--color-action-warm)]" aria-hidden="true" />}
                    {rec?.note && <StickyNote size={13} className="inline ml-1 -mt-0.5 text-[var(--color-hero)]" aria-hidden="true" />}
                    {" "}
                  </span>
                );
              }
              return (
                <span key={v.verse} id={`v${v.verse}`} data-verse={v.verse} className="scroll-mt-28">
                  <Tap onActivate={() => onSelect(v.verse)} aria-pressed={isSel}
                    aria-label={label}
                    className={`br-verse br-verse-atomic ${isSel ? "is-selected" : ""}`} style={rec?.highlight ? { backgroundColor: washFor(rec.highlight) } : undefined}>
                    <sup className="br-vnum select-none">{v.verse}</sup>
                    {v.text}
                    {rec?.bookmark && <BookmarkCheck size={13} className="inline ml-1 -mt-0.5 text-[var(--color-action-warm)]" aria-hidden="true" />}
                    {rec?.note && <StickyNote size={13} className="inline ml-1 -mt-0.5 text-[var(--color-hero)]" aria-hidden="true" />}
                  </Tap>{" "}
                </span>
              );
            })}
          </div>
          {next && (
            <div className="mt-8 border-t border-[var(--color-border-soft)] pt-4 text-right">
              <button type="button" onClick={() => onGo({ ...next, translation: loc.translation })} className="br-link inline-flex items-center gap-1">Next: {refLabel(next.book, next.chapter)} <ChevronRight size={16} /></button>
            </div>
          )}
        </>
      )}
      {dragCopy && (
        <div className="br-dragcopy" style={{ top: dragCopy.top, left: dragCopy.left }}>
          <button type="button" onMouseDown={e => e.preventDefault()} onClick={copyDragged} className="br-dragcopy-btn" data-testid="button-copy-highlight">
            {dragCopied ? <Check size={16} aria-hidden="true" /> : <Copy size={16} aria-hidden="true" />}
            {dragCopied ? "Copied" : `Copy ${dragCopy.label}`}
          </button>
          <span role="status" className={copyError ? "br-dragcopy-err" : "sr-only"}>{copyError || (dragCopied ? `Copied ${dragCopy.label}` : "")}</span>
        </div>
      )}
    </article>
  );
}
