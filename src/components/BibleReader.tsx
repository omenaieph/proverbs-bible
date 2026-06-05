import { useState, useEffect, useRef } from "react";
import { BookOpen, ChevronLeft, ChevronRight, Bookmark, Search, Sparkles, BookOpenCheck, HelpCircle, Highlighter, Type, Settings, Copy, Check } from "lucide-react";
import { BIBLE_BOOKS, FALLBACK_CHAPTERS } from "../data/bible-meta";
import { Verse, ChapterData, StudyBookmark, VerseHighlight } from "../types";

interface BibleReaderProps {
  key?: string;
  onSelectVerse: (passage: string, text: string) => void;
  selectedPassage: string;
  bookmarks: StudyBookmark[];
  onToggleBookmark: (bookmark: Omit<StudyBookmark, "id" | "timestamp">) => void;
  highlights: VerseHighlight[];
  onToggleHighlight: (highlight: {
    book: string;
    chapter: number;
    verse: number;
    passagePreview: string;
    color: string;
    remove?: boolean;
  }) => void;
  initialBook?: string;
  initialChapter?: number;
}

const BIBLE_VERSIONS = [
  { code: "KJV", name: "King James Version" },
  { code: "NKJV", name: "New King James Version (NKJV)" },
  { code: "NIV", name: "New International Version (NIV)" },
  { code: "ASV", name: "American Standard Version" },
  { code: "WEB", name: "World English Bible" },
  { code: "BBE", name: "Bible in Basic English" }
];

const HIGHLIGHT_COLORS = [
  { name: "Yellow", code: "yellow", bg: "bg-amber-500/10 text-[#fef08a] border-l-2 border-amber-500/60 shadow-inner", dot: "bg-amber-400" },
  { name: "Green", code: "green", bg: "bg-emerald-500/10 text-[#a7f3d0] border-l-2 border-emerald-500/60 shadow-inner", dot: "bg-emerald-400" },
  { name: "Blue", code: "blue", bg: "bg-sky-500/10 text-[#bae6fd] border-l-2 border-sky-500/60 shadow-inner", dot: "bg-sky-400" },
  { name: "Pink", code: "pink", bg: "bg-rose-500/10 text-[#fecdd3] border-l-2 border-rose-500/60 shadow-inner", dot: "bg-rose-400" },
  { name: "Purple", code: "purple", bg: "bg-purple-500/15 text-[#edd8fc] border-l-2 border-purple-400/60 shadow-inner", dot: "bg-purple-400" },
];

const getThemeClasses = (theme: "onyx" | "midnight" | "sepia" | "meadow") => {
  switch (theme) {
    case "midnight":
      return {
        bg: "bg-[#050505]",
        cardBg: "bg-[#111] border-[#222]",
        text: "text-slate-300",
        activeText: "text-white",
        verseHover: "hover:bg-[#111]/40",
        activeVerseBg: "bg-[#151515]",
        border: "border-[#222]",
        subText: "text-slate-500"
      };
    case "sepia":
      return {
        bg: "bg-[#14100b]",
        cardBg: "bg-[#1e1711] border-[#2e2217]",
        text: "text-[#ebdcb9]",
        activeText: "text-[#fffaeb]",
        verseHover: "hover:bg-[#201812]/50",
        activeVerseBg: "bg-[#251d15]",
        border: "border-[#2d2116]",
        subText: "text-[#aa9982]"
      };
    case "meadow":
      return {
        bg: "bg-[#060907]",
        cardBg: "bg-[#0e1611] border-[#18261d]",
        text: "text-[#c2dfcb]",
        activeText: "text-[#eaf9ee]",
        verseHover: "hover:bg-[#101b14]/50",
        activeVerseBg: "bg-[#121f17]",
        border: "border-[#1c2e22]",
        subText: "text-[#8cb399]"
      };
    case "onyx":
    default:
      return {
        bg: "bg-[#0c0c0d]",
        cardBg: "bg-[#16171a] border-[#2d2e32]",
        text: "text-slate-300",
        activeText: "text-white",
        verseHover: "hover:bg-[#16171a]/50",
        activeVerseBg: "bg-[#1a1b1e]",
        border: "border-[#2d2e32]",
        subText: "text-slate-500"
      };
  }
};

const FONT_SIZE_CLASSES = {
  sm: "text-[14px]",
  base: "text-[16px] md:text-[17px]",
  lg: "text-[18px] md:text-[19px]",
  xl: "text-[21px] md:text-[22px]",
  "2xl": "text-[24px] md:text-[26px]"
};

const LINE_HEIGHT_CLASSES = {
  normal: "leading-normal",
  relaxed: "leading-relaxed",
  loose: "leading-loose"
};

export default function BibleReader({
  onSelectVerse,
  selectedPassage,
  bookmarks,
  onToggleBookmark,
  highlights = [],
  onToggleHighlight,
  initialBook = "Genesis",
  initialChapter = 1,
}: BibleReaderProps) {
  const [selectedBook, setSelectedBook] = useState(initialBook);
  const [selectedChapter, setSelectedChapter] = useState(initialChapter);
  const [selectedVersion, setSelectedVersion] = useState("KJV");
  const [chapterData, setChapterData] = useState<ChapterData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Tab within the reader for scripture vs chapter commentary
  const [activeTab, setActiveTab] = useState<"text" | "commentary">("text");

  // Custom visual preference states
  const [fontSize, setFontSize] = useState<"sm" | "base" | "lg" | "xl" | "2xl">("base");
  const [readerTheme, setReaderTheme] = useState<"onyx" | "midnight" | "sepia" | "meadow">("onyx");
  const [lineHeight, setLineHeight] = useState<"normal" | "relaxed" | "loose">("relaxed");
  const [showSettings, setShowSettings] = useState(false);
  const [copiedVerse, setCopiedVerse] = useState<string | null>(null);

  const activeBookMeta = BIBLE_BOOKS.find((b) => b.name === selectedBook) || BIBLE_BOOKS[0];

  // Fetch chapter text and scholarly summaries
  useEffect(() => {
    let isMounted = true;
    const fetchChapter = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/bible/chapter", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            book: selectedBook,
            chapter: selectedChapter,
            version: selectedVersion
          })
        });

        if (!res.ok) throw new Error("Connection failed while loading Bible chapter.");
        const data = await res.json();
        
        if (isMounted) {
          setChapterData(data);
        }
      } catch (err: any) {
        console.error("Error fetching chapter:", err);
        if (isMounted) {
          // Local offline fallback
          const localVer = FALLBACK_CHAPTERS[selectedBook]?.[selectedChapter];
          if (localVer) {
            const mockVersesObj = localVer.map((vTxt, idx) => ({
              book: selectedBook,
              chapter: selectedChapter,
              verse: idx + 1,
              text: vTxt
            }));
            setChapterData({
              book: selectedBook,
              chapter: selectedChapter,
              verses: mockVersesObj,
              overview: `This is an offline study rendering of ${selectedBook} ${selectedChapter}. Connect your internet to fetch the verbatim context dynamically from our AI companion!`,
              historicalContext: "Standard historical records indicate this book is a key textual pillar.",
              keyThemes: ["Diligence in Scripture", "Foundational Study"]
            });
          } else {
            setError("Could not load biblical chapter. Please check your network context.");
          }
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchChapter();
    return () => {
      isMounted = false;
    };
  }, [selectedBook, selectedChapter, selectedVersion]);

  // Handle book change
  const handleBookChange = (bookName: string) => {
    setSelectedBook(bookName);
    setSelectedChapter(1);
  };

// Helper to trigger haptic checks locally
const triggerHapticFeedback = () => {
  if (
    typeof window !== "undefined" &&
    window.navigator &&
    typeof window.navigator.vibrate === "function"
  ) {
    try {
      window.navigator.vibrate(15);
    } catch (err) {
      // Silent error
    }
  }
};

  // Turn previous/next chapters
  const goPrevious = () => {
    if (selectedChapter > 1) {
      setSelectedChapter(selectedChapter - 1);
    } else {
      // Go to previous book
      const currentIdx = BIBLE_BOOKS.findIndex((b) => b.name === selectedBook);
      if (currentIdx > 0) {
        const prevBook = BIBLE_BOOKS[currentIdx - 1];
        setSelectedBook(prevBook.name);
        setSelectedChapter(prevBook.chapters);
      }
    }
  };

  const goNext = () => {
    if (selectedChapter < activeBookMeta.chapters) {
      setSelectedChapter(selectedChapter + 1);
    } else {
      // Go to next book
      const currentIdx = BIBLE_BOOKS.findIndex((b) => b.name === selectedBook);
      if (currentIdx < BIBLE_BOOKS.length - 1) {
        const nextBook = BIBLE_BOOKS[currentIdx + 1];
        setSelectedBook(nextBook.name);
        setSelectedChapter(1);
      }
    }
  };

  const isBookmarked = (verseNum: number) => {
    return bookmarks.some(
      (b) => b.book === selectedBook && b.chapter === selectedChapter && b.verse === verseNum
    );
  };

  // Support parsing and resolving custom verses direct from general search
  const handleDirectSearchResolve = (searchQuery: string) => {
    if (!searchQuery.trim()) return;
    // Simple parser, e.g. "Genesis 1:3" or "Mark 5" or "1 Samuel 2:4"
    const match = searchQuery.match(/^(\d?\s*[a-zA-Z\s]+)\s+(\d+)(?::(\d+))?$/i);
    if (match) {
      const parsedBook = match[1].trim();
      const parsedChapter = Number(match[2]);
      const parsedVerse = match[3] ? Number(match[3]) : null;

      const matchingBook = BIBLE_BOOKS.find(
        (b) => b.name.toLowerCase() === parsedBook.toLowerCase()
      );

      if (matchingBook) {
        if (parsedChapter <= matchingBook.chapters && parsedChapter > 0) {
          setSelectedBook(matchingBook.name);
          setSelectedChapter(parsedChapter);
          
          if (parsedVerse) {
            // Wait slightly for chapter fetch to trigger then notify selection
            setTimeout(() => {
              onSelectVerse(
                `${matchingBook.name} ${parsedChapter}:${parsedVerse}`,
                `Verifying verse metadata for ${matchingBook.name} ${parsedChapter}:${parsedVerse}...`
              );
            }, 600);
          }
        }
      }
    }
  };

  const tc = getThemeClasses(readerTheme);

  return (
    <div className={`flex flex-col h-full ${tc.bg} md:rounded-2xl md:border ${tc.border} overflow-hidden shadow-lg shadow-black/80 relative`}>
      {/* Top Banner Control Bar */}
      <div className={`p-4 bg-[#16171a] border-b ${tc.border} flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between z-20 relative`}>
        
        {/* Book / Chapter Selector */}
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={selectedBook}
            onChange={(e) => handleBookChange(e.target.value)}
            className={`px-3 py-1.5 rounded-lg border ${tc.border} bg-[#1a1b1e] font-sans text-sm font-semibold text-slate-200 outline-none focus:ring-1 focus:ring-amber-500/80 max-w-[150px] cursor-pointer`}
          >
            {BIBLE_BOOKS.map((book) => (
              <option key={book.name} value={book.name}>
                {book.name}
              </option>
            ))}
          </select>

          <select
            value={selectedChapter}
            onChange={(e) => setSelectedChapter(Number(e.target.value))}
            className={`px-3 py-1.5 rounded-lg border ${tc.border} bg-[#1a1b1e] font-sans text-sm font-semibold text-slate-200 outline-none focus:ring-1 focus:ring-amber-500/80 min-w-[70px] cursor-pointer`}
          >
            {Array.from({ length: activeBookMeta.chapters }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>

          <span className="text-xs text-slate-500 font-sans hidden sm:inline">of {activeBookMeta.chapters} chs</span>

          {/* Translation Picker */}
          <select
            value={selectedVersion}
            onChange={(e) => setSelectedVersion(e.target.value)}
            className={`px-2 py-1.5 rounded-lg border ${tc.border} bg-amber-500/10 text-amber-500 font-mono text-xs font-bold outline-none cursor-pointer`}
          >
            {BIBLE_VERSIONS.map((v) => (
              <option key={v.code} value={v.code}>
                {v.code}
              </option>
            ))}
          </select>
        </div>

        {/* Dynamic Navigation Controllers */}
        <div className="flex items-center gap-2 justify-between sm:justify-end">
          <div className="flex items-center gap-1.5">
            <button
              onClick={goPrevious}
              className={`p-1.5 rounded-lg border ${tc.border} hover:bg-[#1a1b1e] text-slate-400 transition disabled:opacity-30 cursor-pointer`}
              title="Previous Chapter"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-mono text-xs text-[#94a3b8] font-semibold px-2">
              {selectedBook} {selectedChapter}
            </span>
            <button
              onClick={goNext}
              className={`p-1.5 rounded-lg border ${tc.border} hover:bg-[#1a1b1e] text-slate-400 transition disabled:opacity-30 cursor-pointer`}
              title="Next Chapter"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className={`h-4 w-px bg-[#2d2e32] hidden sm:block`}></div>

          <div className="flex items-center gap-1.5">
            {/* Action toggle for tabs in Mobile layout */}
            <div className={`flex bg-[#16171a] p-0.5 rounded-lg border ${tc.border}`}>
              <button
                onClick={() => setActiveTab("text")}
                className={`px-3 py-1 rounded-md text-xs font-sans font-medium transition cursor-pointer ${
                  activeTab === "text"
                    ? "bg-[#1a1b1e] text-white shadow-sm border border-[#2d2e32]"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                Scripture
              </button>
              <button
                onClick={() => setActiveTab("commentary")}
                className={`px-3 py-1 rounded-md text-xs font-sans font-medium transition cursor-pointer ${
                  activeTab === "commentary"
                    ? "bg-[#1a1b1e] text-white shadow-sm border border-[#2d2e32]"
                    : "text-slate-400 hover:text-slate-200"
                }`}
              >
                AI Lens
              </button>
            </div>

            {/* Typography toggle button */}
            <button
              onClick={() => {
                setShowSettings(!showSettings);
                triggerHapticFeedback();
              }}
              className={`p-1.5 rounded-lg border ${tc.border} hover:bg-[#1a1b1e] transition cursor-pointer flex items-center justify-center ${
                showSettings ? "bg-amber-500/10 text-amber-500 border-amber-500/40" : "text-slate-400 hover:text-amber-500"
              }`}
              title="Adjust Reader Typography & Theme"
            >
              <Type className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Reader Visual Styling Drawer Overlay */}
      {showSettings && (
        <div className="absolute right-4 top-16 w-72 bg-[#16171a] border border-[#2d2e32] shadow-2xl shadow-black rounded-2xl p-4 z-40 animate-fade-in space-y-4">
          <div className="flex items-center justify-between border-b border-[#2d2e32] pb-2">
            <span className="text-xs font-mono font-bold text-slate-200 uppercase tracking-wider flex items-center gap-1.5">
              <Settings className="w-3.5 h-3.5 text-amber-500 animate-spin-slow" /> Reader Settings
            </span>
            <button 
              onClick={() => setShowSettings(false)}
              className="text-slate-400 hover:text-white text-[10px] font-mono uppercase bg-[#1a1b1e] hover:bg-[#2d2e32] px-2 py-0.5 rounded cursor-pointer border border-[#2d2e32]"
            >
              Done
            </button>
          </div>

          {/* Theme selection */}
          <div className="space-y-2">
            <label className="text-[10px] font-mono uppercase text-[#94a3b8] font-bold">Contrast Theme</label>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { id: "onyx", label: "Onyx (Dark)", bg: "bg-[#0c0c0d] text-slate-100 border-[#2d2e32]" },
                { id: "midnight", label: "Midnight (Pure)", bg: "bg-black text-slate-200 border-[#222]" },
                { id: "sepia", label: "Ancient Sepia", bg: "bg-[#14100b] text-[#ebdcb9] border-[#2e2217]" },
                { id: "meadow", label: "Soft Meadow", bg: "bg-[#060907] text-[#c2dfcb] border-[#18261d]" }
              ].map((themeOpt) => {
                const isSelected = readerTheme === themeOpt.id;
                return (
                  <button
                    key={themeOpt.id}
                    onClick={() => {
                      setReaderTheme(themeOpt.id as any);
                      triggerHapticFeedback();
                    }}
                    className={`flex flex-col items-start p-2 rounded-xl border text-[10.5px] font-sans font-semibold transition duration-200 cursor-pointer ${themeOpt.bg} ${
                      isSelected 
                        ? "ring-1 ring-amber-500 scale-[1.02] border-amber-500/50 shadow-md shadow-amber-500/5" 
                        : "opacity-75 hover:opacity-100"
                    }`}
                  >
                    <span className="flex items-center gap-1.5">
                      <span className={`w-2 h-2 rounded-full ${
                        themeOpt.id === "onyx" ? "bg-[#2d2e32]" : 
                        themeOpt.id === "midnight" ? "bg-white" : 
                        themeOpt.id === "sepia" ? "bg-amber-600" : "bg-emerald-500"
                      }`}></span>
                      {themeOpt.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Font Size selection */}
          <div className="space-y-2">
            <label className="text-[10px] font-mono uppercase text-[#94a3b8] font-bold">Scripture Text Size</label>
            <div className="flex gap-1 bg-[#1a1b1e] p-1 rounded-xl border border-[#2d2e32]">
              {[
                { id: "sm", label: "A-" },
                { id: "base", label: "Default" },
                { id: "lg", label: "A+" },
                { id: "xl", label: "A++" },
                { id: "2xl", label: "A+++" }
              ].map((sizeOpt) => {
                const isSelected = fontSize === sizeOpt.id;
                return (
                  <button
                    key={sizeOpt.id}
                    onClick={() => {
                      setFontSize(sizeOpt.id as any);
                      triggerHapticFeedback();
                    }}
                    className={`flex-1 py-1 rounded-lg text-[11px] font-mono font-bold transition duration-150 cursor-pointer ${
                      isSelected 
                        ? "bg-[#2d2e32] text-amber-500 border border-amber-500/20" 
                        : "text-slate-400 hover:text-white hover:bg-[#2d2e32]/30"
                    }`}
                  >
                    {sizeOpt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Line height selection */}
          <div className="space-y-2">
            <label className="text-[10px] font-mono uppercase text-[#94a3b8] font-bold">Line Height (Spacing)</label>
            <div className="flex gap-1 bg-[#1a1b1e] p-1 rounded-xl border border-[#2d2e32]">
              {[
                { id: "normal", label: "Compact" },
                { id: "relaxed", label: "Comfortable" },
                { id: "loose", label: "Spacious" }
              ].map((lhOpt) => {
                const isSelected = lineHeight === lhOpt.id;
                return (
                  <button
                    key={lhOpt.id}
                    onClick={() => {
                      setLineHeight(lhOpt.id as any);
                      triggerHapticFeedback();
                    }}
                    className={`flex-1 py-1 rounded-lg text-[10px] font-sans font-bold transition duration-150 cursor-pointer ${
                      isSelected 
                        ? "bg-[#2d2e32] text-amber-500 border border-amber-500/20" 
                        : "text-slate-400 hover:text-white hover:bg-[#2d2e32]/30"
                    }`}
                  >
                    {lhOpt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Main Container */}
      <div className={`flex-1 overflow-y-auto flex flex-col md:flex-row min-h-0 ${tc.bg}`}>
        
        {/* SCRIPTURE TEXT SECTION */}
        <div className={`flex-1 p-6 md:p-8 space-y-6 overflow-y-auto max-w-3xl mx-auto w-full ${
          activeTab === "text" ? "block" : "hidden md:block"
        }`}>
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 space-y-4">
              <BookOpen className="w-10 h-10 text-amber-500 animate-pulse stroke-1" />
              <p className="font-serif italic text-slate-450 text-sm">Translating {selectedBook} {selectedChapter} ({selectedVersion})...</p>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-950/40 text-red-200 border border-red-900/40 space-y-2">
              <p className="font-sans font-semibold text-sm">Failed to retrieve chapter</p>
              <p className="font-sans text-xs text-red-350">{error}</p>
              <button
                onClick={() => setSelectedChapter(selectedChapter)}
                className="px-3 py-1.5 bg-red-900/30 hover:bg-red-900/55 text-white rounded-md font-sans text-xs font-semibold"
              >
                Retry Loading
              </button>
            </div>
          ) : chapterData ? (
            <div className="space-y-8 animate-fade-in">

              {/* Book & Chapter Header */}
              <div className="text-center space-y-2 border-b border-[#2d2e32] pb-5">
                <span className="font-mono text-xs uppercase text-amber-500 tracking-widest font-bold">
                  {activeBookMeta.testament} Testament — {activeBookMeta.category}
                </span>
                <h1 className="font-serif text-3xl md:text-4xl text-white tracking-tight font-medium">
                  {chapterData.book} <span className="text-amber-500 font-light">{chapterData.chapter}</span>
                </h1>
                <p className="text-xs text-slate-500 font-sans italic">
                  Reading in {BIBLE_VERSIONS.find(v => v.code === selectedVersion)?.name}
                </p>
              </div>

              {/* Verses Grid */}
              <div className="space-y-5">
                {chapterData.verses.map((v) => {
                  const verseDescriptor = `${chapterData.book} ${chapterData.chapter}:${v.verse}`;
                  const isCurrentSelection = selectedPassage === verseDescriptor;
                  
                  // Find highlight if exists
                  const matchedHighlight = highlights.find(
                    (h) => h.book === selectedBook && h.chapter === selectedChapter && h.verse === v.verse
                  );
                  const matchedColor = matchedHighlight ? HIGHLIGHT_COLORS.find(c => c.code === matchedHighlight.color) : null;
                  
                  let highlightClass = "";
                  if (matchedHighlight && isCurrentSelection) {
                    highlightClass = `${matchedColor?.bg || "bg-amber-500/10"} ${tc.activeVerseBg} border-l-4 border-amber-500 shadow-2xl scale-[1.01] ring-1 ring-amber-500/30`;
                  } else if (matchedHighlight) {
                    highlightClass = `${matchedColor?.bg || "bg-amber-500/10"} border-l-4 border-transparent shadow-sm`;
                  } else if (isCurrentSelection) {
                    highlightClass = `${tc.activeVerseBg} border-l-4 border-amber-500 shadow-xl ring-1 ring-amber-500/20`;
                  } else {
                    highlightClass = `${tc.verseHover} border-l-4 border-transparent`;
                  }

                  const textColorClass = isCurrentSelection 
                    ? `${tc.activeText} font-medium` 
                    : (matchedHighlight ? `${tc.activeText} font-medium` : `${tc.text} font-light`);

                  // Helper handler to copy text smoothly
                  const handleCopyVerseText = (refStr: string, txtStr: string) => {
                    navigator.clipboard.writeText(`“${txtStr}” — ${refStr}`);
                    setCopiedVerse(refStr);
                    setTimeout(() => setCopiedVerse(null), 2000);
                  };

                  return (
                    <div
                      key={v.verse}
                      onClick={() => onSelectVerse(verseDescriptor, v.text)}
                      className={`group p-4 rounded-xl transition-all duration-200 cursor-pointer flex flex-col gap-3 select-none relative ${highlightClass}`}
                    >
                      <div className="flex items-start gap-3 w-full">
                        {/* Highlights Indicator */}
                        <span className="font-mono text-xs font-extrabold text-amber-500 w-5 text-right select-none mt-1 shrink-0">
                          {v.verse}
                        </span>

                        {/* Verse body text in Serif */}
                        <p className={`font-serif ${FONT_SIZE_CLASSES[fontSize]} ${LINE_HEIGHT_CLASSES[lineHeight]} flex-1 ${textColorClass} transition-all duration-150`}>
                          {v.text}
                        </p>

                        {/* Quick actions popup on hover (for non-selected) */}
                        {!isCurrentSelection && (
                          <div className="opacity-0 group-hover:opacity-100 flex items-center gap-1.5 ml-2 transition shrink-0">
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                onToggleBookmark({
                                  book: selectedBook,
                                  chapter: selectedChapter,
                                  verse: v.verse,
                                  passagePreview: v.text
                                });
                              }}
                              className={`p-1 rounded hover:bg-[#1a1b1e] cursor-pointer transition ${
                                isBookmarked(v.verse) ? "text-amber-550" : "text-slate-500 hover:text-slate-300"
                              }`}
                              title={isBookmarked(v.verse) ? "Unbookmark" : "Bookmark verse"}
                            >
                              <Bookmark className="w-3.5 h-3.5 fill-current" />
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Expanded interactive highlight color picker on active verse selection */}
                      {isCurrentSelection && (
                        <div 
                          className="flex flex-col sm:flex-row items-[#flex-start] sm:items-center justify-between gap-3 mt-1 pt-2.5 border-t border-[#2d2e32]/40 w-full"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-mono text-[#94a3b8] uppercase tracking-wider font-semibold flex items-center gap-1">
                              <Highlighter className="w-3 h-3 text-amber-500" /> Highlighter:
                            </span>
                            <div className="flex items-center gap-1.5">
                              {HIGHLIGHT_COLORS.map((col) => {
                                const isCurrentColor = matchedHighlight?.color === col.code;
                                return (
                                  <button
                                    key={col.code}
                                    onClick={() => onToggleHighlight({
                                      book: selectedBook,
                                      chapter: selectedChapter,
                                      verse: v.verse,
                                      passagePreview: v.text,
                                      color: col.code
                                    })}
                                    className={`w-[18px] h-[18px] rounded-full ${col.dot} hover:scale-125 transition duration-150 relative cursor-pointer flex items-center justify-center ring-1 ring-white/10`}
                                    title={`Highlight in ${col.name}`}
                                  >
                                    {isCurrentColor && (
                                      <span className="w-1.5 h-1.5 bg-[#0c0c0d] rounded-full block"></span>
                                    )}
                                  </button>
                                );
                              })}

                              {matchedHighlight && (
                                <button
                                  onClick={() => onToggleHighlight({
                                    book: selectedBook,
                                    chapter: selectedChapter,
                                    verse: v.verse,
                                    passagePreview: v.text,
                                    color: "",
                                    remove: true
                                  })}
                                  className="ml-1 px-1.5 py-0.5 rounded text-[9px] font-mono uppercase bg-red-950/40 hover:bg-red-900/40 text-red-300 transition border border-red-900/50 cursor-pointer"
                                  title="Clear Highlight"
                                >
                                  Clear
                                </button>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {/* Copy button */}
                            <button
                              onClick={() => handleCopyVerseText(verseDescriptor, v.text)}
                              className="px-2.5 py-1 rounded-md text-[10.5px] font-sans font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition bg-[#2d2e32]/55 hover:bg-[#2d2e32] text-slate-350 border border-transparent"
                            >
                              {copiedVerse === verseDescriptor ? (
                                <>
                                  <Check className="w-3 h-3 text-emerald-400" />
                                  <span className="text-emerald-400">Copied!</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3 h-3" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>

                            {/* Quick bookmark helper inside selected action bar */}
                            <button
                              onClick={() => {
                                onToggleBookmark({
                                  book: selectedBook,
                                  chapter: selectedChapter,
                                  verse: v.verse,
                                  passagePreview: v.text
                                });
                              }}
                              className={`px-2.5 py-1 rounded-md text-[10.5px] font-sans font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition ${
                                isBookmarked(v.verse) 
                                  ? "bg-amber-500/20 text-amber-500 border border-amber-500/30" 
                                  : "bg-[#2d2e32]/55 hover:bg-[#2d2e32] text-slate-350 border border-transparent"
                              }`}
                            >
                              <Bookmark className={`w-3 h-3 ${isBookmarked(v.verse) ? "fill-current" : ""}`} />
                              <span>{isBookmarked(v.verse) ? "Bookmarked" : "Bookmark"}</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Bottom Navigation */}
              <div className="pt-6 border-t border-[#2d2e32] flex items-center justify-between font-sans">
                <button
                  onClick={goPrevious}
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-amber-500 transition cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous Chapter
                </button>
                <button
                  onClick={goNext}
                  className="flex items-center gap-1.5 text-xs font-semibold text-slate-400 hover:text-amber-500 transition cursor-pointer"
                >
                  Next Chapter <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ) : null}
        </div>

        {/* AI COMMENTARY SECTION */}
        <div className={`md:w-[350px] lg:w-[420px] bg-[#16171a] md:border-l border-[#2d2e32] shrink-0 overflow-y-auto p-5 ${
          activeTab === "commentary" ? "block flex-1" : "hidden md:block"
        }`}>
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
              <Sparkles className="w-8 h-8 text-amber-550 animate-spin" />
              <p className="font-sans text-xs text-[#94a3b8] font-medium">Unlocking historical context of {selectedBook}...</p>
            </div>
          ) : chapterData ? (
            <div className="space-y-6">
              
              {/* Book/Chapter Quick Summary */}
              <div className="bg-[#1a1b1e] p-4 rounded-xl border border-[#2d2e32] shadow-sm space-y-3">
                <div className="flex items-center gap-2">
                  <BookOpenCheck className="w-4 h-4 text-emerald-500" />
                  <h4 className="font-sans text-xs font-bold text-slate-200 uppercase tracking-wider">Chapter Overview</h4>
                </div>
                <p className="font-sans text-xs text-slate-400 leading-relaxed font-light">
                  {chapterData.overview}
                </p>
              </div>

              {/* Authorship & Historical Context Card */}
              <div className="bg-[#1a1b1e] p-4 rounded-xl border border-[#2d2e32] shadow-sm space-y-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-amber-550" />
                  <h4 className="font-sans text-xs font-bold text-slate-200 uppercase tracking-wider">Authorship & History</h4>
                </div>
                <p className="font-sans text-xs text-slate-400 leading-relaxed font-light">
                  {chapterData.historicalContext}
                </p>
              </div>

              {/* Key Theological Themes */}
              {chapterData.keyThemes && (
                <div className="space-y-2">
                  <h5 className="font-sans text-[10px] font-bold text-slate-500 uppercase tracking-widest pl-1">THEOLOGICAL THEMES</h5>
                  <div className="flex flex-wrap gap-1.5">
                    {chapterData.keyThemes.map((theme, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-1 bg-[#1a1b1e] rounded-md border border-[#2d2e32] text-[11px] font-mono text-amber-550 hover:bg-[#16171a] transition duration-150"
                      >
                        {theme}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Direct Commandment */}
              <div className="p-3.5 rounded-xl bg-indigo-950/20 border border-indigo-900/30 flex items-start gap-2 text-[11px]">
                <HelpCircle className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <div className="font-sans leading-relaxed text-indigo-200">
                  <span className="font-bold">Bible Study tip:</span> Tap any verse in the left-hand column to load its micro Hebrew word origins, resolution metrics, and stories.
                </div>
              </div>

            </div>
          ) : (
            <div className="text-center py-10 text-stone-400 text-xs">
              Select a Scripture translation to begin looking at comprehensive annotations.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
