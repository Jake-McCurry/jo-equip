import { TopicSearchResults } from "./TopicSearchResults";
import { FullBibleResults } from "./FullBibleResults";
import { TopicHeading } from "./TopicHeading";
import { TopicCrossReferences } from "./TopicCrossReferences";
import { DevotionalTopicGroups } from "./DevotionalTopicGroups";
import { useEffect, useMemo, useRef, useState } from "react";
import { AlertCircle, ChevronsLeft, Bookmark, Check, ChevronDown, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import { fetchNetPassages, netCache, netNotes } from "./bible-api";
import { formatSourcePassage } from "./passage-format";
import { scriptureReaderPath } from "./scripture-link";
import { isDevotionalTopic } from "./devotional-topics";
import { pushTopicHash, subscribeToTopicHistory, topicIdFromHash } from "./topic-history.mjs";

type Passage = { reference: string; text: string };

type RelatedTopic = { sourceLabel: string; targetIds: string[] };
type TopicIndex = { id: string; title: string; letter: string; sourcePages: number[]; recordType: string; passageCount: number; payload: string };
type Topic = TopicIndex & { passages: Passage[]; definition: string; additionalScripture: AdditionalScriptureSection[]; seeAlso: RelatedTopic[]; sourceMarkers: string[] };
type Index = { counts: { topicCount: number; passageCount: number }; letterDistribution: Record<string, number>; topics: TopicIndex[] };
const alphabet = Array.from({ length: 26 }, (_, i) => String.fromCharCode(65 + i));
const ntBooks = ["Matthew", "Mark", "Luke", "John", "Acts", "Romans", "1 Corinthians", "2 Corinthians", "Galatians", "Ephesians", "Philippians", "Colossians", "1 Thessalonians", "2 Thessalonians", "1 Timothy", "2 Timothy", "Titus", "Philemon", "Hebrews", "James", "1 Peter", "2 Peter", "1 John", "2 John", "3 John", "Jude", "Revelation"];
const books = ["All books", "Genesis", "Exodus", "Leviticus", "Numbers", "Deuteronomy", "Joshua", "Judges", "Ruth", "1 Samuel", "2 Samuel", "1 Kings", "2 Kings", "1 Chronicles", "2 Chronicles", "Ezra", "Nehemiah", "Esther", "Job", "Psalms", "Proverbs", "Ecclesiastes", "Song of Solomon", "Isaiah", "Jeremiah", "Lamentations", "Ezekiel", "Daniel", "Hosea", "Joel", "Amos", "Obadiah", "Jonah", "Micah", "Nahum", "Habakkuk", "Zephaniah", "Haggai", "Zechariah", "Malachi", ...ntBooks];
const base = (path: string) => `${import.meta.env.BASE_URL.replace(/\/$/, "")}${path}`;
const bookFor = (ref: string) => {
  try { return new URLSearchParams(scriptureReaderPath(ref, "KJV").split("?")[1]).get("book") ?? ""; }
  catch { return ""; }
};
const testamentFor = (ref: string) => ntBooks.includes(bookFor(ref)) ? "New Testament" : "Old Testament";
const normalized = (value: string) => value.trim().toLocaleLowerCase();

export function ConcordancePrototype() {
  const [index, setIndex] = useState<Index | null>(null);
  const [indexError, setIndexError] = useState("");
  const [payloads, setPayloads] = useState<Record<string, Topic[]>>({});
  const [payloadError, setPayloadError] = useState<Record<string, string>>({});
  const loading = useRef(new Map<string, Promise<Topic[]>>());
  const [selectedId, setSelectedId] = useState("abiding");
  const [view, setView] = useState<"start" | "topic">("start");
  const [query, setQuery] = useState(""); const [testament, setTestament] = useState("All Testaments"); const [book, setBook] = useState("All books");
  const [filterOpen, setFilterOpen] = useState(false);
  const [study, setStudy] = useState<string[]>([]); const [studyLoaded, setStudyLoaded] = useState(false); const [copied, setCopied] = useState("");
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const savedList = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!savedNotice) return;
    const timer = window.setTimeout(() => setSavedNotice(null), 8000);
    return () => window.clearTimeout(timer);
  }, [savedNotice]);
  const viewSaved = () => {
    setSavedNotice(null);
    savedList.current?.focus({ preventScroll: true });
    savedList.current?.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
    });
  };
  const [translation, setTranslation] = useState<"NET" | "KJV">("NET"); const [translationLoaded, setTranslationLoaded] = useState(false);
  const scriptureHref = (reference: string) => base(scriptureReaderPath(reference, translation));
  const [netLoading, setNetLoading] = useState(false); const [netError, setNetError] = useState(false); const [, setNetTick] = useState(0);
  const [netRetry, setNetRetry] = useState(0);
  const [expandedLetter, setExpandedLetter] = useState("A");
  const topicResults = useRef<HTMLDivElement>(null);
  const browseLetter = (letter: string) => {
    setQuery("");
    if (!query.trim() && expandedLetter === letter) {
      setExpandedLetter("");
      return;
    }
    setExpandedLetter(letter);
    loadLetter(letter).catch(() => undefined);
    requestAnimationFrame(() => {
      const alphabetGrid = topicResults.current?.closest("nav")?.querySelector<HTMLElement>(".grid");
      const scrollArea = alphabetGrid?.closest<HTMLElement>(".kg-scroll");
      if (!alphabetGrid || !scrollArea) return;
      const areaTop = scrollArea.getBoundingClientRect().top;
      const headerHeight = document.querySelector(".equip-header")?.getBoundingClientRect().height ?? 0;
      // Align the alphabet within its own scrolling panel, then bring that
      // panel beneath the sticky header without hiding the first letter row.
      scrollArea.scrollTo({
        top: scrollArea.scrollTop + alphabetGrid.getBoundingClientRect().top - areaTop,
        behavior: "smooth",
      });
      window.scrollTo({
        top: window.scrollY + areaTop - headerHeight - 8,
        behavior: "smooth",
      });
    });
  };
  const [topicScope, setTopicScope] = useState<"all" | "devotional">("all");
  useEffect(() => {
    document.documentElement.dataset.knowingGodView = view;
    return () => { delete document.documentElement.dataset.knowingGodView; };
  }, [view]);

  const loadLetter = (letter: string) => {
    if (payloads[letter]) return Promise.resolve(payloads[letter]);
    const active = loading.current.get(letter); if (active) return active;
    const request = fetch(base(`/knowing-god/data/topics-${letter.toLowerCase()}.json`)).then(async res => {
      if (!res.ok) throw new Error(`Unable to load ${letter} topics (${res.status}).`);
      return (await res.json() as { topics: Topic[] }).topics.map(topic => ({
        ...topic,
        passages: topic.passages.map(passage => ({
          ...passage,
          text: formatSourcePassage(passage.reference, passage.text),
        })),
      }));
    }).then(topics => { setPayloads(previous => ({ ...previous, [letter]: topics })); setPayloadError(previous => ({ ...previous, [letter]: "" })); return topics; })
      .catch(error => { const message = error instanceof Error ? error.message : `Unable to load ${letter} topics.`; setPayloadError(previous => ({ ...previous, [letter]: message })); throw error; })
      .finally(() => loading.current.delete(letter));
    loading.current.set(letter, request); return request;
  };
  const applyTopic = (item: TopicIndex) => {
    if (topicScope === "devotional" && !isDevotionalTopic(item)) setTopicScope("all");
    setSelectedId(item.id); setExpandedLetter(item.letter); setView("topic");
    loadLetter(item.letter).catch(() => undefined);
  };
  const openTopic = (item: TopicIndex) => {
    setQuery("");
    requestAnimationFrame(() => {
      document.querySelector<HTMLElement>(".kg-reading")?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    if (selectedId === item.id && view === "topic") {
     
      return;
    }
    applyTopic(item);
    pushTopicHash(window, item.id);
  };
  const openStart = () => {
    setQuery("");
    setView("start");
   
    if (window.location.hash) {
      window.history.pushState(null, "", window.location.pathname + window.location.search);
    }
  };

  useEffect(() => {
    fetch(base("/knowing-god/data/index.json")).then(async res => {
      if (!res.ok) throw new Error(`Unable to load topical index (${res.status}).`);
      return res.json() as Promise<Index>;
    }).then(data => {
      setIndex(data);
      const hashId = topicIdFromHash(window.location.hash);
      const initial = data.topics.find(topic => topic.id === hashId) || data.topics.find(topic => topic.id === "abiding") || data.topics[0];
      if (initial) {
        setSelectedId(initial.id);
        setExpandedLetter(initial.letter);
        if (initial.id === hashId) {
          setView("topic");
          loadLetter(initial.letter).catch(() => undefined);
        }
      }
    }).catch(error => setIndexError(error instanceof Error ? error.message : "Unable to load the topical index."));
    try { setStudy(JSON.parse(localStorage.getItem("knowing-god-study") || "[]")); } catch { setStudy([]); } finally { setStudyLoaded(true); }
    const stored = localStorage.getItem("knowing-god-translation"); if (stored === "NET" || stored === "KJV") setTranslation(stored); setTranslationLoaded(true);
  }, []);
  useEffect(() => {
    if (!index) return;
    const restoreTopicFromHash = () => {
      setQuery("");
      const hashId = topicIdFromHash(window.location.hash);
      const target = hashId ? index.topics.find(topic => topic.id === hashId) : undefined;
      if (target) applyTopic(target);
      else { setView("start"); }
    };
    return subscribeToTopicHistory(window, restoreTopicFromHash);
  }, [index, payloads, topicScope]);
  useEffect(() => { if (studyLoaded) localStorage.setItem("knowing-god-study", JSON.stringify(study)); }, [study, studyLoaded]);

  // Cross-reference entries remain browsable but are not counted as topics.
  const topicCount = index?.topics.filter(topic => topic.recordType === "topic").length ?? 649;
  const selectedIndex = index?.topics.find(topic => topic.id === selectedId);
  const selected = selectedIndex ? payloads[selectedIndex.letter]?.find(topic => topic.id === selectedId) : undefined;
  // Hash-based topics share a document. Do not duplicate GA4's page_view.
  const viewedTopic = view === "topic" ? selected : undefined;
  const lastTrackedTopic = useRef<string | undefined>(undefined);
  useEffect(() => {
    if (!import.meta.env.PROD) return;
    if (!viewedTopic) { lastTrackedTopic.current = undefined; return; }
    if (lastTrackedTopic.current === viewedTopic.id) return;
    const layer = (window as Window & { dataLayer?: unknown[] }).dataLayer;
    if (!layer) return;
    // Google's gtag command queue uses the arguments object, not an array.
    function gtag(..._args: unknown[]) { layer?.push(arguments); }
    gtag("event", "knowing_god_topic_view", {
      topic_id: viewedTopic.id,
      topic_title: viewedTopic.title,
    });
    lastTrackedTopic.current = viewedTopic.id;
  }, [viewedTopic]);
  const scopedTopics = useMemo(
    () => index?.topics.filter(item => topicScope === "all" || isDevotionalTopic(item)) || [],
    [index, topicScope],
  );
  const changeTopicScope = (scope: "all" | "devotional") => {
    setTopicScope(scope);
    if (scope === "devotional" && index) {
      const next = selectedIndex && isDevotionalTopic(selectedIndex)
        ? selectedIndex
        : index.topics.find(isDevotionalTopic);
      if (next) {
        setExpandedLetter(next.letter);
        if (next.id !== selectedId) {
          setSelectedId(next.id);
          loadLetter(next.letter).catch(() => undefined);
          if (view === "topic") pushTopicHash(window, next.id);
        }
      }
    }
  };
  const filtered = useMemo(() => {
    if (!index) return [];
    const q = normalized(query);
    if (!q) return scopedTopics;
    const ranked = scopedTopics.map(item => {
      const title = normalized(item.title);
      if (title === q) return { item, rank: 0 };
      if (title.startsWith(q)) return { item, rank: 1 };
      if (title.includes(q)) return { item, rank: 2 };
      const loaded = payloads[item.letter]?.find(topic => topic.id === item.id);
      const contentMatch = loaded && (normalized(loaded.definition).includes(q) ||
        loaded.passages.some(p => normalized(`${p.reference} ${p.text}`).includes(q)));
      return { item, rank: contentMatch ? 3 : 4 };
    });
    return ranked.filter(result => result.rank < 4)
      .sort((a, b) => a.rank - b.rank || a.item.title.localeCompare(b.item.title))
      .map(result => result.item);
  }, [index, scopedTopics, payloads, query]);
  // Searching temporarily replaces the reading pane without losing the open study.
  const visiblePassages = selected?.passages.filter(p => (testament === "All Testaments" || testamentFor(p.reference) === testament) && (book === "All books" || bookFor(p.reference) === book)) || [];
  const changeTestament = (value: string) => {
    setTestament(value);
    if (book !== "All books" && value !== "All Testaments" && (ntBooks.includes(book) ? "New Testament" : "Old Testament") !== value) setBook("All books");
  };
  useEffect(() => {
    if (view !== "topic" || !translationLoaded || translation !== "NET" || !selected) return;
    const controller = new AbortController();
    let current = true; const missing = visiblePassages.map(p => p.reference).filter(ref => !netCache.has(ref));
    if (!missing.length) { setNetLoading(false); setNetError(false); return; }
    setNetLoading(true); setNetError(false); fetchNetPassages(missing, 3, controller.signal).then(ok => { if (current) { setNetLoading(false); setNetError(!ok); setNetTick(x => x + 1); } });
    return () => { current = false; controller.abort(); };
  }, [view, selectedId, selected, translation, translationLoaded, testament, book, visiblePassages.length, netRetry]);
  const copy = async (what: "topic" | "passages") => {
    if (!selected) return;
    const text = what === "topic" ? `${selected.title}\n${selected.passages.map(p => p.reference).join("; ")}` : visiblePassages.map(p => {
      const useNet = translation === "NET" && netCache.has(p.reference);
      const note = useNet ? netNotes.get(p.reference) : undefined;
      return `${p.reference} (${useNet ? "NET" : "KJV"})\n${useNet ? netCache.get(p.reference) : p.text}${note ? `\nTranslation note: ${note}` : ""}`;
    }).join("\n\n");
    await navigator.clipboard?.writeText(text); setCopied(what); window.setTimeout(() => setCopied(""), 1600);
  };
  const toggleStudy = (id: string) => {
    const removing = study.includes(id);
    setStudy(list => list.includes(id) ? list.filter(value => value !== id) : [...list, id]);
    setSavedNotice(removing ? null : id);
  };
  const topicById = (id: string) => index?.topics.find(t => t.id === id);
  const followCrossReference = (id: string) => {
    // A source "See…" link should not inherit filters from the previous topic.
    setQuery("");
    setTestament("All Testaments");
    setBook("All books");
    if (id === "*") { setTopicScope("all"); openStart(); return; }
    const target = topicById(id);
    if (target) openTopic(target);
  };
  const devotionalCount = index?.topics.filter(topic => topic.recordType === "topic" && isDevotionalTopic(topic)).length ?? 502;
  const viewSearchResults = (event: React.MouseEvent<HTMLAnchorElement>) => {
    event.preventDefault();
    const results = document.getElementById("kg-search-results");
    results?.focus({ preventScroll: true });
    results?.scrollIntoView({ block: "start", behavior: "instant" });
  };
  const searchField = <div className="w-full">
    <div className="relative mb-3">
      <Search aria-hidden="true" size={16} className="pointer-events-none absolute left-3 top-3.5"/>
      <label className="sr-only" htmlFor="topic-search">Search topic titles and Scripture</label>
      <input id="topic-search" aria-controls={query.trim() ? "kg-search-results" : undefined} value={query}
        onChange={e => setQuery(e.target.value)} onKeyDown={e => { if (e.key === "Escape") setQuery(""); }}
        placeholder="Search topics and Scripture"
        className="kg-focus min-h-11 w-full border border-[var(--color-border-control,#5B9BC4)] bg-[var(--color-surface,#FFFDFB)] py-2.5 pl-9 pr-10 text-base"/>
      <button type="button" onClick={() => setQuery("")} aria-label="Clear topic search"
        className="kg-focus absolute right-0 top-0 flex min-h-11 w-10 items-center justify-center"><X size={16}/></button>
    </div>
    {query.trim() && <a href="#kg-search-results" onClick={viewSearchResults}
      className="kg-focus inline-flex min-h-11 items-center text-sm font-semibold underline md:hidden">View search results</a>}
  </div>;
  const isFiltering = Boolean(query.trim());
  useEffect(() => {
    if (!isFiltering || !window.matchMedia("(min-width: 768px)").matches) return;
    // Reveal results when searching from a topic scrolled far down, without
    // moving keyboard focus out of the search field or jumping on each key.
    const frame = requestAnimationFrame(() => {
      document.getElementById("kg-search-results")?.scrollIntoView({ block: "start", behavior: "instant" });
    });
    return () => cancelAnimationFrame(frame);
  }, [isFiltering]);

  return <div className="flex flex-col min-h-[100dvh] text-[var(--color-text,#003A66)]" style={{ background: "var(--color-surface, #FFFDFB)", fontFamily: "var(--font-sans, 'Source Sans 3', system-ui, sans-serif)" }}>
    <style>{`.kg-sans{font-family:var(--font-sans, 'Source Sans 3', system-ui, sans-serif)}.kg-focus:focus-visible{outline:3px solid var(--color-focus,#0095FF);outline-offset:2px}.kg-scroll::-webkit-scrollbar{width:6px}.kg-scroll::-webkit-scrollbar-thumb{background:var(--color-border-control,#5B9BC4);border-radius:8px}@media print{.kg-no-print{display:none!important}.kg-reading{max-width:none!important}.kg-shell{display:block!important}}`}</style>
    <div className="kg-warm-theme flex-1 flex flex-col bg-[var(--color-surface,#FFFDFB)]">

      <main data-searching={isFiltering} className={`kg-shell flex-1 mx-auto w-full grid grid-cols-1 md:grid-cols-[240px_minmax(0,1fr)] lg:grid-cols-[minmax(230px,20%)_minmax(0,1fr)_minmax(210px,18%)]`}>
      {view === "start" && <header className="kg-no-print min-w-0 px-5 pt-4 pb-3 text-center md:text-left md:col-start-2 md:row-start-1 md:px-10 md:py-8 lg:px-14"><h1 className="kg-cover-title whitespace-nowrap text-[clamp(1rem,4.5vw,2.4rem)] text-[var(--color-hero,#006BB3)] md:whitespace-normal md:text-[clamp(1.5rem,2.6vw,2.4rem)]" style={{fontFamily:"var(--font-display, 'Playfair Display', serif)",fontVariant:"small-caps",lineHeight:1.15,letterSpacing:".02em"}}>Knowing God Topical Bible</h1><p className="kg-sans mx-auto mt-1 max-w-[1100px] text-balance md:mx-0 text-base leading-snug text-[var(--color-text,#003A66)] md:text-lg">{topicCount} topics and {index ? index.counts.passageCount.toLocaleString() : "thousands of"} curated passages on the Nature and Character of the Almighty</p><div className="md:mt-1 md:flex md:flex-wrap md:items-center md:gap-x-5"><p className="kg-sans mt-0.5 text-sm text-[var(--color-text,#003A66)]"><a href="https://www.zmission.org/our-story.html" target="_blank" rel="noopener noreferrer" className="kg-focus underline underline-offset-4 decoration-[var(--color-action-warm,#C45100)] hover:text-[var(--color-action-warm,#C45100)]">© 2026 by Zinzendorf Mission</a></p><a href={base("/knowing-god/introduction")} className="kg-focus kg-sans mt-2 inline-flex min-h-11 items-center gap-1 text-base font-semibold text-[var(--color-hero,#006BB3)] underline-offset-4 hover:underline">See Introductory Articles <ChevronRight size={16} aria-hidden="true"/></a></div><p className="kg-sans mt-4 hidden border-t border-[var(--color-border-soft,#CCEBFF)] pt-4 text-base text-[var(--color-text-muted,#2E5A7A)] md:block">Choose a topic from the index to begin.</p></header>}
      <aside className={`${view === "start" ? "block" : "hidden"} kg-no-print bg-[var(--color-surface-soft,#E6F5FF)] md:block md:border-r md:border-[var(--color-border-soft,#CCEBFF)] ${view === "start" ? "md:col-start-1 md:row-start-1 md:row-span-2 lg:row-span-1" : "border-r"}`}><div className={view === "start" ? "px-5 py-4 md:sticky md:top-[95px] md:max-h-[calc(100dvh-95px)] md:overflow-y-auto kg-scroll md:p-5" : "sticky top-[95px] max-h-[calc(100dvh-95px)] overflow-y-auto kg-scroll p-5"}>
        {view === "start" ? null : <>
        <a href={base("/knowing-god")} onClick={event => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); openStart(); }} className="kg-focus kg-sans mb-4 flex min-h-11 items-center text-base text-[var(--color-hero,#006BB3)] underline underline-offset-2 hover:text-[var(--color-structure,#003A66)]">Return to Knowing God Intro</a></>}
        <p className="kg-sans mb-1 text-xs font-bold uppercase tracking-[.2em] text-[var(--color-action-warm,#C45100)]">Translation</p><div className="mb-4 flex rounded border border-[var(--color-border-control,#5B9BC4)] bg-[var(--color-surface,#FFFDFB)] p-1">{(["NET", "KJV"] as const).map(value => <button key={value} onClick={() => { setTranslation(value); localStorage.setItem("knowing-god-translation", value); }} aria-pressed={translation === value} className={`kg-focus kg-sans flex-1 min-h-11 whitespace-nowrap rounded px-2 py-1.5 text-sm font-bold ${translation === value ? "bg-[var(--color-selected-warm,#FFEADB)] text-[var(--color-text,#003A66)] shadow-[inset_0_0_0_1px_var(--color-action-warm,#C45100)]" : "text-[var(--color-text-muted,#2E5A7A)]"}`}>{value} Bible</button>)}</div>
        <fieldset className="mb-4 min-w-0"><legend className="kg-sans mb-1 text-xs font-bold uppercase tracking-[.2em] text-[var(--color-action-warm,#C45100)]">Topic selection</legend><div className="flex flex-col gap-1 rounded border border-[var(--color-border-control,#5B9BC4)] bg-[var(--color-surface,#FFFDFB)] p-1">{([{ value: "all", label: "All topics" }, { value: "devotional", label: "Devotional Topics" }] as const).map(option => <button type="button" key={option.value} disabled={!index} aria-pressed={topicScope === option.value} onClick={() => changeTopicScope(option.value)} className={`kg-focus kg-sans min-h-11 min-w-0 rounded px-2 py-2 text-left text-sm font-bold disabled:opacity-50 flex items-center justify-between gap-1 ${topicScope === option.value ? "bg-[var(--color-selected-warm,#FFEADB)] text-[var(--color-text,#003A66)] shadow-[inset_0_0_0_1px_var(--color-action-warm,#C45100)]" : "text-[var(--color-text-muted,#2E5A7A)]"}`}><span className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-0.5"><span>{option.label}</span><span className="text-xs font-normal text-[var(--color-text-muted,#2E5A7A)]">{option.value === "all" ? topicCount : devotionalCount}</span></span> {topicScope === option.value && <Check className="shrink-0" size={14}/>}</button>)}</div></fieldset>
        <div className="mb-3 flex items-end justify-between border-t border-[var(--color-border-soft,#CCEBFF)] pt-4"><div><p className="kg-sans text-xs font-bold uppercase tracking-[.2em] text-[var(--color-action-warm,#C45100)]">The index</p><h2 className="mt-1 text-2xl md:text-lg text-[var(--color-hero,#006BB3)]">Topics</h2></div><span className="kg-sans whitespace-nowrap text-xs text-[var(--color-text-muted,#2E5A7A)]">{filtered.filter(topic => topic.recordType === "topic").length} shown</span></div>

        <button onClick={() => setFilterOpen(v => !v)} className="kg-focus kg-sans mb-3 flex min-h-11 w-full items-center justify-between border-y border-[var(--color-border-soft,#CCEBFF)] py-2 text-left text-xs font-semibold uppercase tracking-widest text-[var(--color-text,#003A66)]"><span className="flex gap-2"><SlidersHorizontal size={14}/>Passage filters</span><ChevronDown size={14}/></button>
        {filterOpen && <div className="kg-sans mb-4 space-y-3 border-b border-[var(--color-border-soft,#CCEBFF)] pb-4"><p className="text-xs text-[var(--color-text-muted,#2E5A7A)]">Filters apply to curated Scripture, full-Bible results and passages in the open topic. Topic-title matches are unchanged.</p><label className="block text-sm font-semibold">Testament<select value={testament} onChange={e => changeTestament(e.target.value)} className="mt-1 w-full border border-[var(--color-border-control,#5B9BC4)] bg-[var(--color-surface,#FFFDFB)] p-2 text-base"><option>All Testaments</option><option>Old Testament</option><option>New Testament</option></select></label><label className="block text-sm font-semibold">Bible book<select value={book} onChange={e => setBook(e.target.value)} className="mt-1 w-full border border-[var(--color-border-control,#5B9BC4)] bg-[var(--color-surface,#FFFDFB)] p-2 text-base">{books.filter(value => value === "All books" || testament === "All Testaments" || (ntBooks.includes(value) ? "New Testament" : "Old Testament") === testament).map(value => <option key={value}>{value}</option>)}</select></label></div>}
        {(testament !== "All Testaments" || book !== "All books") && <div className="kg-sans mb-3 text-sm"><p>Active filters: {[testament, book].filter(v => v !== "All Testaments" && v !== "All books").join(" · ")}</p><button className="kg-focus min-h-11 underline" onClick={() => { setTestament("All Testaments"); setBook("All books"); }}>Clear passage filters</button></div>}
        {indexError && <div role="alert" className="kg-sans py-6 text-base text-[var(--color-action-warm,#C45100)]">{indexError}</div>}{!index && !indexError && <div role="status" className="kg-sans py-6 text-base text-[var(--color-text-muted,#2E5A7A)]">Loading complete topical index…</div>}
        {index && topicScope === "devotional" && <nav aria-label="Devotional topics by group">{searchField}{!isFiltering && <DevotionalTopicGroups topics={scopedTopics} filtered={isFiltering ? filtered : null} query={query} selectedId={selectedId} onOpen={openTopic}/>}</nav>}
        {index && topicScope === "all" && <nav aria-label="Topical Bible topics"><div className="mb-3 grid grid-cols-9 gap-1 md:gap-1.5">{alphabet.map(letter => <button key={letter} disabled={!scopedTopics.some(topic => topic.letter === letter)} onClick={() => browseLetter(letter)} aria-label={`Browse ${letter} topics`} aria-expanded={!isFiltering && expandedLetter === letter} aria-controls="topic-letter-results" className={`kg-focus kg-sans h-9 min-w-0 rounded text-sm font-bold ${!scopedTopics.some(topic => topic.letter === letter) ? "cursor-not-allowed text-[var(--color-border-control,#5B9BC4)] border border-transparent" : !isFiltering && expandedLetter === letter ? "bg-[var(--color-selected-warm,#FFEADB)] text-[var(--color-text,#003A66)] shadow-[inset_0_0_0_1px_var(--color-action-warm,#C45100)]" : "border border-[var(--color-border-control,#5B9BC4)] bg-[var(--color-surface,#FFFDFB)] text-[var(--color-text,#003A66)]"}`}>{letter}</button>)}</div>{searchField}
          {!isFiltering && filtered.length === 0 && <p className="kg-sans py-6 text-center text-sm text-[var(--color-text-muted,#2E5A7A)]">No topics match that search.</p>}
          <div id="topic-letter-results" ref={topicResults} data-topic-results >
            {(!isFiltering ? filtered.filter(item => item.letter === expandedLetter) : []).map(item => <button key={item.id} aria-pressed={selectedId === item.id} onClick={() => openTopic(item)} className={`kg-focus flex min-h-11 w-full items-center justify-between border-l-4 px-3 py-2 text-left text-base ${selectedId === item.id ? "border-[var(--color-action-warm,#C45100)] bg-[var(--color-selected-warm,#FFEADB)] text-[var(--color-text,#003A66)]" : "border-transparent text-[var(--color-text,#003A66)] hover:bg-[var(--color-surface-soft,#E6F5FF)]"}`}><span>{item.title}</span><span className="kg-sans text-xs text-[var(--color-text-muted,#2E5A7A)]">{item.passageCount}</span></button>)}
          </div>
        </nav>}</div></aside>
      {isFiltering && <section id="kg-search-results" aria-labelledby="kg-search-title" tabIndex={-1} className="kg-reading kg-focus min-w-0 scroll-mt-28 px-5 py-4 md:col-start-2 md:row-start-1 md:px-10 md:py-6 lg:px-14">
        <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-[var(--color-border-soft,#CCEBFF)] pb-4">
          <div><h1 id="kg-search-title" className="text-2xl text-[var(--color-hero,#006BB3)]">Search results</h1><p className="kg-sans mt-2 break-words text-base">Results for “{query.trim()}”</p></div>
          <button type="button" onClick={() => setQuery("")} className="kg-focus min-h-11 text-sm font-semibold underline">Clear search</button>
        </div>
        <TopicSearchResults key={`${translation}:${topicScope}`} topics={scopedTopics} query={query} testament={testament} book={book} translation={translation} payloads={payloads} loadLetter={loadLetter} onOpen={openTopic} scriptureHref={scriptureHref}/>
        <FullBibleResults query={query} translation={translation} testament={testament} book={book} scriptureHref={scriptureHref}/>
      </section>}
      {view === "start" || isFiltering ? null :
      <section className="kg-reading min-w-0 max-w-[920px] px-5 py-4 md:px-10 md:py-6 lg:px-14">{!selectedIndex ? <div role="status" className="kg-sans py-16 text-center text-base text-[var(--color-text-muted,#2E5A7A)]">Loading selected topic…</div> : !selected ? <div className="kg-sans py-16 text-center text-base text-[var(--color-text-muted,#2E5A7A)]">{payloadError[selectedIndex.letter] ? <div role="alert" className="text-[var(--color-action-warm,#C45100)]">{payloadError[selectedIndex.letter]} <button className="underline" onClick={() => loadLetter(selectedIndex.letter).catch(() => undefined)}>Try again</button></div> : <div role="status">Loading {selectedIndex.letter} topics…</div>}</div> : <><div className="kg-no-print mb-2 flex items-center gap-2 kg-sans text-sm text-[var(--color-text-muted,#2E5A7A)]"><a href={base("/knowing-god")} onClick={event => { if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return; event.preventDefault(); openStart(); }} aria-label="Back to Knowing God topic index" className="kg-focus inline-flex min-h-11 items-center gap-1 hover:underline"><ChevronsLeft size={18} aria-hidden="true"/>Topic study</a> <ChevronRight size={14}/>{selected.title}</div><TopicHeading title={selected.title} definition={selected.definition} resultCount={visiblePassages.length} saved={study.includes(selected.id)} copied={copied} onSave={() => toggleStudy(selected.id)} onCopy={copy} />
        {selected.passages.length > 0 && translation === "NET" && netError && <div role="alert" className="kg-no-print mb-4 flex flex-wrap items-center gap-2 text-base text-[var(--color-action-warm,#C45100)]"><AlertCircle size={18}/>Some NET passages could not be loaded from this site. Those passages are labeled KJV below. <button type="button" className="kg-focus underline font-bold" onClick={() => setNetRetry(value => value + 1)}>Try again</button></div>}
        {selected.passages.length > 0 ? <>{netLoading && translation === "NET" ? <div role="status" className="kg-sans py-10 text-center text-base text-[var(--color-text-muted,#2E5A7A)]">Loading NET Bible text…</div> : <div>{visiblePassages.map((p, i) => {
          const net = netCache.get(p.reference);
          return <article key={`${p.reference}-${i}`} className="border-b border-[var(--color-border-soft,#CCEBFF)] py-5">
            <p className="kg-sans text-base font-bold text-[var(--color-hero,#006BB3)]">
              <a href={scriptureHref(p.reference)} target="_blank" rel="noopener noreferrer" className="kg-focus underline underline-offset-4" title="Open this chapter in the Bible reader (new tab)">{p.reference}</a> <span className="text-xs text-[var(--color-text-muted,#2E5A7A)] font-normal ml-2">
                {translation === "KJV" ? "KJV" : netCache.has(p.reference) ? "NET" : "Fallback KJV"}
              </span>
            </p>
            <p className="mt-2 whitespace-pre-line text-lg leading-[1.75] text-[var(--color-text,#003A66)]">{translation === "NET" ? net ?? formatSourcePassage(p.reference, p.text) : formatSourcePassage(p.reference, p.text)}</p>
            {translation === "NET" && netCache.has(p.reference) && netNotes.has(p.reference) && <p className="kg-sans mt-3 border-l-2 border-[var(--color-border-soft,#CCEBFF)] pl-3 text-sm leading-relaxed text-[var(--color-text-muted,#2E5A7A)]"><strong>Translation note:</strong> {netNotes.get(p.reference)}</p>}
          </article>;
        })}</div>}{visiblePassages.length === 0 && <div className="border border-dashed border-[var(--color-border-control,#5B9BC4)] py-10 text-center text-base text-[var(--color-text-muted,#2E5A7A)]">No passages match the current filters.</div>}</> : <TopicCrossReferences onNavigate={followCrossReference} related={selected.seeAlso} topics={index?.topics || []} />}{selected.additionalScripture.length > 0 && <div className="mt-10 border-t border-[var(--color-border-soft,#CCEBFF)] pt-6"><p className="kg-sans text-xs font-bold uppercase text-[var(--color-text-muted,#2E5A7A)]">Additional Scripture</p>{selected.additionalScripture.map((section, sectionIndex) => <p className="mt-2 text-base text-[var(--color-text,#003A66)]" key={`${selected.id}-additional-${sectionIndex}`}>{section.links.map((reference, index, all) => { const unchanged = reference.queries.length === 1 && normalized(reference.sourceLabel.replace(/\.$/, "")) === normalized(reference.queries[0]); return <span key={`${reference.sourceLabel}-${index}`}>{unchanged ? <a className="kg-focus text-[var(--color-hero,#006BB3)] underline hover:text-[var(--color-structure,#003A66)]" href={scriptureHref(reference.queries[0])} target="_blank" rel="noopener noreferrer">{reference.sourceLabel}</a> : <span>{reference.sourceLabel} <span className="kg-sans text-xs text-[var(--color-text-muted,#2E5A7A)]">({reference.queries.map((query, queryIndex) => <span key={query}><a className="kg-focus text-[var(--color-hero,#006BB3)] underline hover:text-[var(--color-structure,#003A66)]" href={scriptureHref(query)} target="_blank" rel="noopener noreferrer">{query}</a>{queryIndex < reference.queries.length - 1 ? ", " : ""}</span>)})</span></span>}{index < all.length - 1 ? "; " : ""}</span>; })}</p>)}</div>}</>}</section>}
      <aside className={`kg-no-print bg-[var(--color-surface-soft,#E6F5FF)] p-5 md:p-6 ${view === "start" ? "md:col-start-2 md:border-t lg:col-start-3 lg:row-start-1 lg:border-t-0 md:border-l md:border-[var(--color-border-soft,#CCEBFF)] lg:min-h-[calc(100dvh-95px)]" : "border-l border-[var(--color-border-soft,#CCEBFF)] md:col-span-2 lg:col-span-1 lg:min-h-[calc(100dvh-95px)]"}`}><div className="mb-8"><div className="mb-3 flex items-center gap-2 text-[var(--color-action-warm,#C45100)]"><Bookmark size={18}/><h3 id="knowing-god-saved-studies" ref={savedList} tabIndex={-1} className="kg-focus kg-sans scroll-mt-28 text-sm font-bold uppercase">My study list</h3></div>{study.length ? study.map(id => { const item = topicById(id); return item ? <div className="flex items-center border-b border-[var(--color-border-soft,#CCEBFF)]" key={id}><button className="kg-focus flex-1 py-3 text-left text-base font-semibold text-[var(--color-text,#003A66)] hover:text-[var(--color-hero,#006BB3)]" onClick={() => openTopic(item)}>{item.title}</button><button className="kg-focus text-[var(--color-text-muted,#2E5A7A)] hover:text-[var(--color-action-warm,#C45100)]" onClick={() => toggleStudy(id)} aria-label={`Remove ${item.title} from study list`}><X size={18}/></button></div> : null; }) : <p className="kg-sans text-base text-[var(--color-text-muted,#2E5A7A)]">Save topics here as you trace a theme through Scripture.</p>}</div>{view === "topic" && selected && (
        <div className="border-t border-[var(--color-border-soft,#CCEBFF)] pt-6">
          <p className="kg-sans text-xs font-bold uppercase text-[var(--color-text-muted,#2E5A7A)]">See also</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {[...new Set(selected.seeAlso.flatMap(related => related.targetIds))].map(id => {
              const target = id === "*" ? undefined : topicById(id);
              if (id !== "*" && !target) return null;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => id === "*" ? openStart() : target && openTopic(target)}
                  className="kg-focus min-h-11 max-w-full rounded border border-[var(--color-border-control,#5B9BC4)] bg-[var(--color-surface,#FFFDFB)] px-3 py-2 kg-sans text-sm font-semibold text-left text-[var(--color-text,#003A66)] hover:bg-[var(--color-surface-soft,#E6F5FF)]"
                >
                  {id === "*" ? "Browse all topics" : target?.title}
                </button>
              );
            })}
          </div>
        </div>
      )}<div className="mt-6 border-t border-[var(--color-border-soft,#CCEBFF)] pt-5"><p className="kg-sans text-xs font-bold uppercase text-[var(--color-text-muted,#2E5A7A)]">About Knowing God</p><p className="mt-2 text-base text-[var(--color-text-muted,#2E5A7A)]">This digital topical Bible includes the complete generated corpus: {topicCount} topics and {(index?.counts.passageCount ?? 13506).toLocaleString()} passages.</p></div></aside>
      </main>
      <p className="kg-sans border-t border-[var(--color-border-soft,#CCEBFF)] px-5 py-5 text-sm leading-relaxed text-[var(--color-text-muted,#2E5A7A)]">
        Scripture quoted by permission. Quotations designated NET are from the NET Bible® copyright ©1996, 2019 by Biblical Studies Press, L.L.C. <a href="https://netbible.com" target="_blank" rel="noopener noreferrer" className="kg-focus underline">netbible.com</a>. All rights reserved.
      </p>
    </div>{savedNotice && <div className="kg-no-print kg-sans fixed bottom-5 left-1/2 z-50 flex w-[calc(100%-2rem)] max-w-md -translate-x-1/2 items-center gap-2 rounded bg-[var(--color-structure,#003A66)] px-3 py-2 text-sm text-white shadow-lg"><span role="status" className="flex flex-1 items-center gap-2"><Check size={16} aria-hidden="true" className="shrink-0"/>Saved to My study list</span><button type="button" onClick={viewSaved} className="kg-focus min-h-11 whitespace-nowrap px-2 text-sm font-bold underline underline-offset-4">View saved</button><button type="button" onClick={() => setSavedNotice(null)} aria-label="Dismiss saved confirmation" className="kg-focus flex min-h-11 min-w-8 items-center justify-center"><X size={16}/></button></div>}{!savedNotice && copied && <div role="status" className="kg-sans fixed bottom-5 left-1/2 z-50 flex items-center gap-2 -translate-x-1/2 rounded bg-[var(--color-structure,#003A66)] px-4 py-3 text-base font-bold text-white shadow-lg"><Check size={18}/> {copied === "topic" ? "Topic references copied" : "Passages copied"}</div>}
  </div>;
}

type AdditionalScriptureSection = { sourceValue: string; links: { sourceLabel: string; queries: string[] }[] };
