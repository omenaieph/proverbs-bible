import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  BookOpen, Sparkles, Map, Bookmark, GraduationCap, Flame, Moon, Sun, Info, Heart, Compass,
  LogIn, LogOut, Check, RefreshCw
} from "lucide-react";
import BibleReader from "./components/BibleReader";
import StudyPath from "./components/StudyPath";
import ThematicTopics from "./components/ThematicTopics";
import MyJournal from "./components/MyJournal";
import AiBreakdownPanel from "./components/AiBreakdownPanel";
import DailyScripture from "./components/DailyScripture";
import { ReadingProgress, StudyBookmark, VerseHighlight } from "./types";

// Firebase imports
import { onAuthStateChanged, User } from "firebase/auth";
import { 
  auth, 
  loginWithGoogle, 
  logoutUser, 
  fetchUserBookmarks, 
  saveUserBookmark, 
  deleteUserBookmark, 
  fetchUserHighlights, 
  saveUserHighlight, 
  deleteUserHighlight, 
  fetchUserProgress, 
  saveUserProgress, 
  syncLocalDataToCloud 
} from "./lib/firebase";

// Helper to trigger a subtle haptic vibration on mobile devices
const triggerHapticFeedback = () => {
  if (
    typeof window !== "undefined" &&
    window.navigator &&
    typeof window.navigator.vibrate === "function"
  ) {
    try {
      // 15ms duration is standard for a subtle, satisfying click sensation
      window.navigator.vibrate(15);
    } catch (err) {
      // Fail silently if vibration is blocked or unsupported
    }
  }
};

export default function App() {
  // Global Tabs Navigation
  // "reader" | "daily" | "path" | "topics" | "journal"
  const [activeTab, setActiveTab] = useState<"reader" | "daily" | "path" | "topics" | "journal">("reader");

  // Selected scripture state (linked to the sliding side AI breakdown panel)
  const [selectedPassage, setSelectedPassage] = useState<string>("");
  const [selectedVerseText, setSelectedVerseText] = useState<string>("");
  const [showAiBreakdown, setShowAiBreakdown] = useState<boolean>(false);

  // States initialized from client-side LocalStorage / Firestore Sync
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "synced" | "error">("idle");

  const [bookmarks, setBookmarks] = useState<StudyBookmark[]>([]);
  const [highlights, setHighlights] = useState<VerseHighlight[]>([]);
  const [progress, setProgress] = useState<ReadingProgress>({
    completedChapters: {},
    streak: 0,
    lastReadDate: null,
    historyLog: [],
  });

  // Auth & Storage state synchronizer
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (currentUser) {
        setSyncStatus("syncing");
        try {
          // Fetch Cloud state concurrently
          const [remoteBookmarks, remoteHighlights, remoteProgress] = await Promise.all([
            fetchUserBookmarks(currentUser.uid),
            fetchUserHighlights(currentUser.uid),
            fetchUserProgress(currentUser.uid)
          ]);

          // Load local storage contents for initial migration query
          const localB = localStorage.getItem("bible_study_bookmarks");
          const localH = localStorage.getItem("bible_study_highlights");
          const localP = localStorage.getItem("bible_study_progress");

          const parsedLocalB: StudyBookmark[] = localB ? JSON.parse(localB) : [];
          const parsedLocalH: VerseHighlight[] = localH ? JSON.parse(localH) : [];
          const parsedLocalP: ReadingProgress = localP ? JSON.parse(localP) : {
            completedChapters: {},
            streak: 0,
            lastReadDate: null,
            historyLog: [],
          };

          // If Cloud accounts are completely fresh but local storage is populated, bulk sync
          if (
            remoteBookmarks.length === 0 && 
            remoteHighlights.length === 0 && 
            !remoteProgress && 
            (parsedLocalB.length > 0 || parsedLocalH.length > 0 || parsedLocalP.streak > 0)
          ) {
            console.log("[Firebase] Empty cloud account detected. Performing initial LocalStorage migration...");
            await syncLocalDataToCloud(currentUser.uid, parsedLocalB, parsedLocalH, parsedLocalP);
            setBookmarks(parsedLocalB);
            setHighlights(parsedLocalH);
            setProgress(parsedLocalP);
          } else {
            // Load and display authenticated clouds state with high priority
            setBookmarks(remoteBookmarks || []);
            setHighlights(remoteHighlights || []);
            if (remoteProgress) {
              setProgress(remoteProgress);
            } else {
              setProgress(parsedLocalP);
              await saveUserProgress(currentUser.uid, parsedLocalP);
            }
          }
          setSyncStatus("synced");
        } catch (err) {
          console.error("[Firestore] Sync error:", err);
          setSyncStatus("error");
        }
      } else {
        // Fallback to pure client-side local storage immediately
        setSyncStatus("idle");
        try {
          const storedBookmarks = localStorage.getItem("bible_study_bookmarks");
          if (storedBookmarks) setBookmarks(JSON.parse(storedBookmarks));

          const storedHighlights = localStorage.getItem("bible_study_highlights");
          if (storedHighlights) setHighlights(JSON.parse(storedHighlights));

          const storedProgress = localStorage.getItem("bible_study_progress");
          if (storedProgress) {
            setProgress(JSON.parse(storedProgress));
          } else {
            const initialProg = {
              completedChapters: {},
              streak: 0,
              lastReadDate: null,
              historyLog: [],
            };
            setProgress(initialProg);
            localStorage.setItem("bible_study_progress", JSON.stringify(initialProg));
          }
        } catch (e) {
          console.error("Local load error:", e);
        }
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Auth Operations
  const handleSignIn = async () => {
    try {
      setSyncStatus("syncing");
      await loginWithGoogle();
    } catch (e) {
      console.error(e);
      setSyncStatus("error");
    }
  };

  const handleSignOut = async () => {
    try {
      await logoutUser();
    } catch (e) {
      console.error(e);
    }
  };

  // Toggle saving bookmark verse
  const handleToggleBookmark = async (item: Omit<StudyBookmark, "id" | "timestamp">) => {
    const existing = bookmarks.find(
      (b) => b.book === item.book && b.chapter === item.chapter && b.verse === item.verse
    );

    if (existing) {
      // Delete
      const updated = bookmarks.filter((b) => b.id !== existing.id);
      setBookmarks(updated);
      localStorage.setItem("bible_study_bookmarks", JSON.stringify(updated));
      if (user) {
        try {
          await deleteUserBookmark(user.uid, existing.id);
        } catch (e) {
          console.error(e);
        }
      }
    } else {
      const cleanTags = ["Scripture Study"];
      if (item.book === "Genesis" || item.book === "Exodus") cleanTags.push("Foundations");
      if (item.book === "Psalms" || item.book === "Proverbs") cleanTags.push("Wisdom");
      if (item.book === "John" || item.book === "Romans") cleanTags.push("Grace");

      const newBookmark: StudyBookmark = {
        ...item,
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
        tags: cleanTags,
        note: ""
      };
      const updated = [newBookmark, ...bookmarks];
      setBookmarks(updated);
      localStorage.setItem("bible_study_bookmarks", JSON.stringify(updated));
      triggerHapticFeedback();
      if (user) {
        try {
          await saveUserBookmark(user.uid, newBookmark);
        } catch (e) {
          console.error(e);
        }
      }
    }
  };

  // Toggle saving highlight color or remove
  const handleToggleHighlight = async (item: {
    book: string;
    chapter: number;
    verse: number;
    passagePreview: string;
    color: string;
    remove?: boolean;
  }) => {
    const existingIdx = highlights.findIndex(
      (h) => h.book === item.book && h.chapter === item.chapter && h.verse === item.verse
    );

    let updated = [...highlights];
    let highlightToSave: VerseHighlight | null = null;
    let highlightIdToDelete: string | null = null;

    if (item.remove) {
      if (existingIdx !== -1) {
        highlightIdToDelete = updated[existingIdx].id;
        updated.splice(existingIdx, 1);
      }
    } else {
      if (existingIdx !== -1) {
        // Update color
        updated[existingIdx] = {
          ...updated[existingIdx],
          color: item.color,
          timestamp: new Date().toISOString()
        };
        highlightToSave = updated[existingIdx];
        triggerHapticFeedback();
      } else {
        // Add new highlight
        const newHighlight: VerseHighlight = {
          id: crypto.randomUUID(),
          book: item.book,
          chapter: item.chapter,
          verse: item.verse,
          passagePreview: item.passagePreview,
          color: item.color,
          timestamp: new Date().toISOString()
        };
        updated = [newHighlight, ...updated];
        highlightToSave = newHighlight;
        triggerHapticFeedback();
      }
    }

    setHighlights(updated);
    localStorage.setItem("bible_study_highlights", JSON.stringify(updated));

    if (user) {
      try {
        if (highlightIdToDelete) {
          await deleteUserHighlight(user.uid, highlightIdToDelete);
        } else if (highlightToSave) {
          await saveUserHighlight(user.uid, highlightToSave);
        }
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Delete bookmark by id
  const handleDeleteBookmark = async (id: string) => {
    const updated = bookmarks.filter((b) => b.id !== id);
    setBookmarks(updated);
    localStorage.setItem("bible_study_bookmarks", JSON.stringify(updated));

    if (user) {
      try {
        await deleteUserBookmark(user.uid, id);
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Update note within custom bookmark
  const handleUpdateBookmarkNote = async (id: string, noteText: string, tags?: string[]) => {
    const found = bookmarks.find((b) => b.id === id);
    if (!found) return;

    const updatedBookmark = { ...found, note: noteText, tags: tags || found.tags };
    const updated = bookmarks.map((b) => (b.id === id ? updatedBookmark : b));
    setBookmarks(updated);
    localStorage.setItem("bible_study_bookmarks", JSON.stringify(updated));

    if (user) {
      try {
        await saveUserBookmark(user.uid, updatedBookmark);
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Sync progress changes
  const saveProgress = async (updated: ReadingProgress) => {
    setProgress(updated);
    localStorage.setItem("bible_study_progress", JSON.stringify(updated));

    if (user) {
      try {
        await saveUserProgress(user.uid, updated);
      } catch (e) {
        console.error(e);
      }
    }
  };

  // Selected / Linked trigger from external component (e.g. Daily Topics block) to load Scripture
  const handleLoadPassageInReader = (passageDescriptor: string) => {
    // Parser to fetch Book & Chapter, e.g. "Romans 8:28" or "Psalms 23"
    const regex = /^(\d?\s*[a-zA-Z\s]+)\s+(\d+)(?::(\d+))?$/i;
    const match = passageDescriptor.match(regex);
    if (match) {
      const pBook = match[1].trim();
      const pChapter = Number(match[2]);
      
      // Update Reader parameters
      setReaderInitialParams({ book: pBook, chapter: pChapter });
      setSelectedPassage(passageDescriptor);
      setSelectedVerseText("Exposing related chapter contexts...");
      setShowAiBreakdown(true);
      
      // Route View back to main Reader
      setActiveTab("reader");
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  // Detailed loading helper parameters
  const [readerInitialParams, setReaderInitialParams] = useState({
    book: "Genesis",
    chapter: 1,
  });

  const handleLoadSpecificChapter = (book: string, chapter: number) => {
    setReaderInitialParams({ book, chapter });
    setSelectedPassage(`${book} ${chapter}:1`);
    setSelectedVerseText("");
    setShowAiBreakdown(false);
    setActiveTab("reader");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="min-h-screen bg-[#0c0c0d] flex flex-col justify-between text-[#e2e8f0] selection:bg-amber-500/35 selection:text-white font-sans tracking-tight">
      
      {/* 1. SEAMLESS RESPONSIVE HEADER BANNER */}
      <header className="sticky top-0 bg-[#0c0c0d]/90 border-b border-[#2d2e32] z-40 shadow-md backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-4 py-3 md:py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3 md:gap-4">
          
          {/* Top segment: Brand details AND Mobile Actions (horizontal row on mobile, left block on desktop) */}
          <div className="flex items-center justify-between w-full md:w-auto">
            
            {/* Logo & Brand Info */}
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 md:w-10 md:h-10 bg-amber-500/10 rounded-xl flex items-center justify-center text-amber-500 shadow-sm ring-1 ring-amber-500/20 shrink-0">
                <BookOpen className="w-5 h-5 md:w-5.5 md:h-5.5 fill-current" />
              </div>
              <div>
                <h1 className="font-serif text-lg md:text-xl font-black tracking-wider text-[#f1f5f9] leading-none uppercase">
                  Proverbs
                </h1>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className="text-[9px] md:text-[10px] text-amber-500 font-mono tracking-wide font-medium uppercase opacity-90">
                    Guided Insights
                  </span>
                  
                  {/* Cloud status small pill */}
                  {user ? (
                    <span className="inline-flex items-center gap-0.5 text-[8px] md:text-[9px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1 py-0.5 rounded uppercase font-semibold">
                      <Check className="w-2 h-2" /> Cloud
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-0.5 text-[8px] md:text-[9px] font-mono text-slate-400 bg-slate-500/10 border border-slate-500/20 px-1 py-0.5 rounded uppercase font-semibold">
                      Offline
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Mobile-Only Actions & Streak (Completely responsive, hidden on desktop) */}
            <div className="flex md:hidden items-center gap-2">
              {/* Simplified compact streak */}
              <div className="flex items-center gap-1 bg-amber-500/10 border border-amber-500/25 text-amber-500 px-2.5 py-1 rounded-lg text-xs font-mono font-bold">
                <Flame className="w-3.5 h-3.5 fill-current text-amber-500 animate-pulse" />
                <span>{progress.streak} d</span>
              </div>

              {/* Simplified compact Auth Trigger */}
              {authLoading ? (
                <div className="flex items-center justify-center p-1.5 rounded-lg bg-[#16171a] border border-[#2d2e32] text-slate-400">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500" />
                </div>
              ) : user ? (
                <div className="flex items-center gap-1.5 bg-[#16171a] border border-[#2d2e32] pl-1.5 pr-1 py-1 rounded-lg">
                  {user.photoURL ? (
                    <img 
                      src={user.photoURL} 
                      alt="" 
                      referrerPolicy="no-referrer"
                      className="w-4.5 h-4.5 rounded-full border border-amber-500/40"
                    />
                  ) : (
                    <div className="w-4.5 h-4.5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-[9px] font-bold">
                      {user.displayName?.charAt(0) || "U"}
                    </div>
                  )}
                  <button
                    onClick={handleSignOut}
                    className="p-0.5 rounded hover:bg-[#2d2e32] text-slate-400 hover:text-red-400 transition cursor-pointer"
                    title="Sign Out"
                  >
                    <LogOut className="w-3 h-3" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleSignIn}
                  className="bg-amber-500 hover:bg-[#d97706] text-[#0c0c0d] font-bold text-[11px] px-2.5 py-1 rounded-lg transition cursor-pointer shadow flex items-center gap-1"
                >
                  <LogIn className="w-3 h-3" />
                  <span>Sync</span>
                </button>
              )}
            </div>

          </div>

          {/* Navigation Control + Desktop Actions */}
          <div className="flex flex-col md:flex-row items-center gap-3 w-full md:w-auto">
            
            {/* Scrollable Nav bar - full width on mobile, auto on desktop */}
            <nav className="flex items-center bg-[#16171a] p-0.5 rounded-xl border border-[#2d2e32] w-full md:w-auto overflow-x-auto scrollbar-none whitespace-nowrap">
              <button
                onClick={() => setActiveTab("reader")}
                className={`px-3 py-1.5 rounded-lg text-xs font-sans font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
                  activeTab === "reader"
                    ? "bg-[#1a1b1e] text-white border border-[#2d2e32] shadow-sm"
                    : "text-[#94a3b8] hover:text-white"
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span>Bible</span>
              </button>

              <button
                onClick={() => setActiveTab("daily")}
                className={`px-3 py-1.5 rounded-lg text-xs font-sans font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
                  activeTab === "daily"
                    ? "bg-[#1a1b1e] text-white border border-[#2d2e32] shadow-sm"
                    : "text-[#94a3b8] hover:text-white"
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                <span>Daily Nugget</span>
              </button>

              <button
                onClick={() => setActiveTab("path")}
                className={`px-3 py-1.5 rounded-lg text-xs font-sans font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
                  activeTab === "path"
                    ? "bg-[#1a1b1e] text-white border border-[#2d2e32] shadow-sm"
                    : "text-[#94a3b8] hover:text-white"
                }`}
              >
                <Map className="w-3.5 h-3.5" />
                <span>Reading Plan</span>
              </button>

              <button
                onClick={() => setActiveTab("topics")}
                className={`px-3 py-1.5 rounded-lg text-xs font-sans font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
                  activeTab === "topics"
                    ? "bg-[#1a1b1e] text-white border border-[#2d2e32] shadow-sm"
                    : "text-[#94a3b8] hover:text-white"
                }`}
              >
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Study Topics</span>
              </button>

              <button
                onClick={() => setActiveTab("journal")}
                className={`px-3 py-1.5 rounded-lg text-xs font-sans font-semibold transition flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap ${
                  activeTab === "journal"
                    ? "bg-[#1a1b1e] text-white border border-[#2d2e32] shadow-sm"
                    : "text-[#94a3b8] hover:text-white"
                }`}
              >
                <Bookmark className="w-3.5 h-3.5" />
                <span>My Notebook</span> <span className="text-amber-500/80 text-[10px] font-mono">({bookmarks.length})</span>
              </button>
            </nav>

            {/* Desktop-Only Action Panel & Streak */}
            <div className="hidden md:flex items-center gap-2.5 shrink-0">
              {authLoading ? (
                <div className="flex items-center justify-center p-2 rounded-xl bg-[#16171a] border border-[#2d2e32] text-slate-400">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-amber-500" />
                </div>
              ) : user ? (
                <div className="flex items-center gap-2 bg-[#16171a] border border-[#2d2e32] pl-2 pr-1.5 py-1.5 rounded-xl">
                  {user.photoURL ? (
                    <img 
                      src={user.photoURL} 
                      alt="" 
                      referrerPolicy="no-referrer"
                      className="w-5 h-5 rounded-full border border-amber-500/40"
                    />
                  ) : (
                    <div className="w-5 h-5 rounded-full bg-amber-500/20 text-amber-400 flex items-center justify-center text-[10px] font-bold">
                      {user.displayName?.charAt(0) || "U"}
                    </div>
                  )}
                  <span className="text-[11px] font-medium text-slate-300 max-w-[80px] truncate">
                    {user.displayName?.split(" ")[0]}
                  </span>
                  <button
                    onClick={handleSignOut}
                    className="p-1 rounded hover:bg-[#2d2e32] text-slate-400 hover:text-red-400 transition cursor-pointer"
                    title="Sign Out"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={handleSignIn}
                  className="bg-amber-500 hover:bg-[#d97706] text-[#0c0c0d] font-bold text-xs px-3.5 py-2 rounded-xl transition cursor-pointer shadow-md flex items-center gap-1.5 whitespace-nowrap outline-none"
                  title="Connect with Google to save your reflections and progress online"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Save Online</span>
                </button>
              )}

              {/* Streak Badge */}
              <div className="flex items-center gap-1.5 bg-amber-500/10 border border-amber-500/25 text-amber-500 px-3 py-2 rounded-xl text-xs font-mono font-bold shrink-0">
                <Flame className="w-3.5 h-3.5 fill-current text-amber-500 animate-pulse" />
                <span>Streak: {progress.streak} days</span>
              </div>
            </div>

          </div>

        </div>
      </header>

      {/* 2. CORE LAYOUT VIEWPORTS */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 py-4 md:px-0 md:py-8 flex flex-col md:flex-row relative min-h-0">
        
        {/* TAB 1: BIBLE DIALOG CONTAINER WITH SLIDING PANELS */}
        <div className={`flex-1 flex flex-col min-h-0 ${activeTab === "reader" ? "block" : "hidden"}`}>
          <motion.div
            key="reader-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ 
              opacity: activeTab === "reader" ? 1 : 0, 
              y: activeTab === "reader" ? 0 : 8 
            }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            className="flex-1 flex flex-col md:flex-row min-h border-[#2d2e32]"
          >
            {/* Primary Scripture Columns */}
            <div className="flex-1 min-w-0">
              <BibleReader
                key={`${readerInitialParams.book}-${readerInitialParams.chapter}`}
                initialBook={readerInitialParams.book}
                initialChapter={readerInitialParams.chapter}
                selectedPassage={selectedPassage}
                bookmarks={bookmarks}
                onToggleBookmark={handleToggleBookmark}
                highlights={highlights}
                onToggleHighlight={handleToggleHighlight}
                onSelectVerse={(p, txt) => {
                  if (p === selectedPassage) {
                    setSelectedPassage("");
                    setSelectedVerseText("");
                    setShowAiBreakdown(false);
                    triggerHapticFeedback();
                  } else {
                    setSelectedPassage(p);
                    setSelectedVerseText(txt);
                    setShowAiBreakdown(true);
                  }
                }}
              />
            </div>

            {/* Sticky Side Sliding AI Breakdown drawer */}
            {showAiBreakdown && (
              <div className="w-full md:w-[360px] lg:w-[410px] bg-[#16171a] md:rounded-r-2xl border-t md:border-t-0 border-[#2d2e32] shrink-0 overflow-hidden relative">
                <AiBreakdownPanel
                  passage={selectedPassage}
                  verseText={selectedVerseText}
                  onClose={() => setShowAiBreakdown(false)}
                  onLoadPassage={handleLoadPassageInReader}
                />
              </div>
            )}
          </motion.div>
        </div>

        <AnimatePresence mode="wait">
          {/* TAB: DAILY WISDOM NUGGET */}
          {activeTab === "daily" && (
            <motion.div
              key="daily-tab"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="flex-grow max-w-2xl mx-auto px-4 py-8 md:py-12 space-y-6 w-full"
            >
              <div className="text-center space-y-2 mb-4">
                <h2 className="font-serif text-2xl font-black text-white tracking-tight uppercase">Daily Wisdom Nugget</h2>
                <p className="text-xs text-[#64748b] max-w-sm mx-auto">
                  Step outside the sequential reading plan to contemplate a single select truth of wisdom.
                </p>
              </div>
              <DailyScripture
                onStudyVerse={(book, chapter, verse, text) => {
                  setReaderInitialParams({ book, chapter });
                  setSelectedPassage(`${book} ${chapter}:${verse}`);
                  setSelectedVerseText(text);
                  setShowAiBreakdown(true);
                  setActiveTab("reader");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              />
            </motion.div>
          )}

          {/* TAB 2: COVER-TO-COVER SEQUENTIAL PLAN */}
          {activeTab === "path" && (
            <motion.div
              key="path-tab"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="flex-grow min-w-0 overflow-y-auto w-full"
            >
              <StudyPath
                progress={progress}
                onUpdateProgress={saveProgress}
                onLoadChapter={handleLoadSpecificChapter}
              />
            </motion.div>
          )}

          {/* TAB 3: THEMATIC GENERAL TOPICS LESSONS */}
          {activeTab === "topics" && (
            <motion.div
              key="topics-tab"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="flex-grow min-w-0 overflow-y-auto w-full"
            >
              <ThematicTopics onLoadPassage={handleLoadPassageInReader} />
            </motion.div>
          )}

          {/* TAB 4: PERSONAL REFLECTIONS JOURNAL */}
          {activeTab === "journal" && (
            <motion.div
              key="journal-tab"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="flex-grow min-w-0 overflow-y-auto w-full whitespace-normal"
            >
              <MyJournal
                bookmarks={bookmarks}
                onDeleteBookmark={handleDeleteBookmark}
                onLoadChapter={handleLoadSpecificChapter}
                onUpdateBookmarkNote={handleUpdateBookmarkNote}
                highlights={highlights}
                onToggleHighlight={handleToggleHighlight}
              />
            </motion.div>
          )}
        </AnimatePresence>

      </main>

      {/* 3. COHESIVE SYSTEM FOOTER */}
      <footer className="bg-[#16171a] border-t border-[#2d2e32] py-8 text-center text-xs text-[#64748b] font-sans font-light">
        <div className="max-w-6xl mx-auto px-4 space-y-2">
          <p className="flex items-center justify-center gap-1 italic text-amber-500/85 font-serif text-[13px]">
            "Thy word is a lamp unto my feet, and a light unto my path." — Psalms 119:105
          </p>
          <p className="font-mono text-[9.5px] uppercase tracking-wider text-[#475569]">
            Proverbs Study Companion • Secure state tracking • Built with Google GenAI
          </p>
        </div>
      </footer>

    </div>
  );
}
