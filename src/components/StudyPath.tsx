import { useState, useEffect, FormEvent } from "react";
import { BookOpen, Calendar, Award, CheckCircle, Circle, RefreshCw, Flame, ArrowRight, MessageSquare, History, Trophy, Star, Sparkles } from "lucide-react";
import { BIBLE_BOOKS, CATEGORIES } from "../data/bible-meta";
import { ReadingProgress } from "../types";

interface StudyPathProps {
  progress: ReadingProgress;
  onUpdateProgress: (progress: ReadingProgress) => void;
  onLoadChapter: (book: string, chapter: number) => void;
}

export default function StudyPath({
  progress,
  onUpdateProgress,
  onLoadChapter,
}: StudyPathProps) {
  const [activeCategory, setActiveCategory] = useState<string>("Pentateuch");
  const [dailyDose, setDailyDose] = useState<any | null>(null);
  const [loadingDose, setLoadingDose] = useState(false);
  const [customNote, setCustomNote] = useState("");

  const TOTAL_BIBLE_CHAPTERS = 1189;
  const OT_CHAPTERS = 929;
  const NT_CHAPTERS = 260;

  // Calculate completed counts
  const getCompletedChaptersCount = () => {
    let count = 0;
    Object.keys(progress.completedChapters).forEach((pBook) => {
      count += progress.completedChapters[pBook]?.length || 0;
    });
    return count;
  };

  const getTestamentCompletedCount = (testament: "Old" | "New") => {
    let count = 0;
    BIBLE_BOOKS.filter((b) => b.testament === testament).forEach((b) => {
      count += progress.completedChapters[b.name]?.length || 0;
    });
    return count;
  };

  const totalCompleted = getCompletedChaptersCount();
  const otCompleted = getTestamentCompletedCount("Old");
  const ntCompleted = getTestamentCompletedCount("New");

  const getPentateuchCompletedCount = () => {
    let count = 0;
    BIBLE_BOOKS.filter((b) => b.category === "Pentateuch").forEach((b) => {
      count += progress.completedChapters[b.name]?.length || 0;
    });
    return count;
  };

  const getGospelsCompletedCount = () => {
    let count = 0;
    BIBLE_BOOKS.filter((b) => b.category === "Gospels").forEach((b) => {
      count += progress.completedChapters[b.name]?.length || 0;
    });
    return count;
  };

  const pentateuchCount = getPentateuchCompletedCount();
  const gospelsCount = getGospelsCompletedCount();
  const reflectionsCount = progress.historyLog.filter((h) => h.notes && h.notes !== "Sovereign walk in scripture." && h.notes !== "Re-examined chapter markers.").length;

  const totalPercent = Math.round((totalCompleted / TOTAL_BIBLE_CHAPTERS) * 100);
  const otPercent = Math.round((otCompleted / OT_CHAPTERS) * 100);
  const ntPercent = Math.round((ntCompleted / NT_CHAPTERS) * 100);

  // Suggest daily dose based on first incomplete chapter
  const getFirstIncomplete = () => {
    for (const book of BIBLE_BOOKS) {
      const completed = progress.completedChapters[book.name] || [];
      if (completed.length < book.chapters) {
        // Find first chapter number (1-indexed) not in completed
        for (let ch = 1; ch <= book.chapters; ch++) {
          if (!completed.includes(ch)) {
            return { book: book.name, chapter: ch };
          }
        }
      }
    }
    return { book: "Genesis", chapter: 1 }; // Default fallback
  };

  const currentSuggestion = getFirstIncomplete();

  // Fetch contextual timeline & theological insights for the suggestion
  useEffect(() => {
    let isMounted = true;
    const fetchDose = async () => {
      setLoadingDose(true);
      try {
        const res = await fetch("/api/study/daily-dose", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            currentBook: currentSuggestion.book,
            currentChapter: currentSuggestion.chapter,
          }),
        });
        if (!res.ok) throw new Error();
        const data = await res.json();
        if (isMounted) {
          setDailyDose(data);
        }
      } catch (err) {
        if (isMounted) {
          setDailyDose({
            book: currentSuggestion.book,
            chapter: currentSuggestion.chapter,
            historicalTimelineDescription: `Historically, the events recorded here establish crucial covenant commitments in ${currentSuggestion.book}.`,
            theologicalDose: `Meditate upon the divine grace offered in complete sequential study. Complete this chapter to claim your goal.`,
          });
        }
      } finally {
        if (isMounted) {
          setLoadingDose(false);
        }
      }
    };

    fetchDose();
    return () => {
      isMounted = false;
    };
  }, [currentSuggestion.book, currentSuggestion.chapter]);

  // Mark chapter manual read toggle
  const toggleChapterRead = (bookName: string, chapterNum: number) => {
    const activeCompleted = { ...progress.completedChapters };
    if (!activeCompleted[bookName]) activeCompleted[bookName] = [];

    const isDone = activeCompleted[bookName].includes(chapterNum);
    let updatedChaptersList: number[];

    if (isDone) {
      updatedChaptersList = activeCompleted[bookName].filter((ch) => ch !== chapterNum);
    } else {
      updatedChaptersList = [...activeCompleted[bookName], chapterNum];
    }

    activeCompleted[bookName] = updatedChaptersList;

    // Check last read date and calculate streak
    const todayStr = new Date().toISOString().split("T")[0];
    let newStreak = progress.streak;

    if (!isDone) { // Action: marking read
      if (progress.lastReadDate === null) {
        newStreak = 1;
      } else {
        const lastRead = new Date(progress.lastReadDate);
        const today = new Date(todayStr);
        const diffTime = Math.abs(today.getTime() - lastRead.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays <= 1) {
          newStreak = progress.streak + (progress.lastReadDate === todayStr ? 0 : 1);
        } else {
          newStreak = 1;
        }
      }
    }

    // Add session history log entry
    const newLogEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      book: bookName,
      chapter: chapterNum,
      notes: !isDone ? "Sovereign walk in scripture." : "Re-examined chapter markers."
    };

    onUpdateProgress({
      completedChapters: activeCompleted,
      streak: newStreak,
      lastReadDate: todayStr,
      historyLog: [newLogEntry, ...progress.historyLog].slice(0, 30), // Limit history array size
    });
  };

  // Log custom session journal reflections
  const handleSaveJournalReflection = (e: FormEvent) => {
    e.preventDefault();
    if (!customNote.trim()) return;

    const logEntry = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      book: currentSuggestion.book,
      chapter: currentSuggestion.chapter,
      notes: customNote.trim()
    };

    onUpdateProgress({
      ...progress,
      historyLog: [logEntry, ...progress.historyLog],
    });

    setCustomNote("");
  };

  return (
    <div className="space-y-6 max-w-6xl mx-auto px-4 md:px-0 pb-10">
      
      {/* SECTION 1: STREAKS & PROGRESS METRIC BOARD */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        
        {/* Total Overall */}
        <div className="p-5 bg-[#16171a] border border-[#2d2e32] rounded-2xl flex flex-col justify-between shadow-sm relative overflow-hidden">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-sans">Whole Bible Journey</span>
            <div className="text-3xl font-serif text-white font-medium">{totalPercent}%</div>
            <p className="text-xs text-slate-400 font-sans font-light">
              Finished {totalCompleted} of {TOTAL_BIBLE_CHAPTERS} chapters
            </p>
          </div>
          {/* Custom bar visual */}
          <div className="w-full bg-[#0c0c0d] h-1.5 rounded-full overflow-hidden mt-4 border border-[#2d2e32]">
            <div
              className="bg-amber-550 h-full rounded-full transition-all duration-300 bg-amber-500"
              style={{ width: `${totalPercent}%` }}
            ></div>
          </div>
        </div>

        {/* Old & New Testaments */}
        <div className="p-5 bg-[#16171a] border border-[#2d2e32] rounded-2xl flex flex-col justify-between shadow-sm">
          <div className="space-y-3">
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest font-sans">Testament Proportions</span>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <div className="flex justify-between font-medium text-slate-300">
                  <span>Old Testament</span>
                  <span className="font-mono text-amber-500">{otPercent}%</span>
                </div>
                <div className="w-full bg-[#0c0c0d] h-1 rounded-full overflow-hidden border border-[#16171a]">
                  <div className="bg-amber-500 h-full" style={{ width: `${otPercent}%` }}></div>
                </div>
                <p className="text-[10px] text-slate-500">{otCompleted}/{OT_CHAPTERS} chs</p>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between font-medium text-slate-300">
                  <span>New Testament</span>
                  <span className="font-mono text-emerald-500">{ntPercent}%</span>
                </div>
                <div className="w-full bg-[#0c0c0d] h-1 rounded-full overflow-hidden border border-[#16171a]">
                  <div className="bg-emerald-500 h-full" style={{ width: `${ntPercent}%` }}></div>
                </div>
                <p className="text-[10px] text-slate-500">{ntCompleted}/{NT_CHAPTERS} chs</p>
              </div>
            </div>
          </div>
        </div>

        {/* Daily Streak Fire */}
        <div className="p-5 bg-gradient-to-br from-amber-500/5 to-amber-500/0 border border-amber-500/20 rounded-2xl flex items-center justify-between shadow-sm">
          <div className="space-y-1">
            <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest font-sans">Daily Dose Streak</span>
            <div className="flex items-baseline gap-2">
              <div className="text-4xl font-serif text-white font-medium">{progress.streak}</div>
              <span className="text-xs text-slate-400 font-sans">consecutive days</span>
            </div>
            <p className="text-[11px] text-[#94a3b8] font-sans leading-relaxed">
              {progress.streak > 0
                ? "Excellent walk! Study daily to retain continuous context pathways."
                : "Open any Scripture chapter to start your sequential wisdom counter."}
            </p>
          </div>
          <div className="p-3 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-500 shrink-0">
            <Flame className="w-8 h-8 fill-current animate-pulse" />
          </div>
        </div>
      </div>

      {/* SECTION 1.5: SACRED STUDY MILESTONES (IDEA 4) */}
      <div className="bg-[#16171a] border border-[#2d2e32] rounded-2xl p-6 shadow-sm space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="space-y-0.5">
            <h3 className="font-serif text-lg font-medium text-white flex items-center gap-2">
              <Trophy className="w-5 h-5 text-amber-500 animate-pulse" />
              Sacred Achievements & Milestones
            </h3>
            <p className="font-sans text-xs text-slate-400 font-light">
              Walk the pathway of truth to unlock special symbolic honors and preserve your learning legacy.
            </p>
          </div>
          <span className="w-fit text-[10px] bg-amber-500/10 text-amber-500 font-mono font-bold px-2 py-0.5 rounded border border-amber-500/20 uppercase tracking-wider shrink-0">
            {
              [
                totalCompleted >= 1,
                pentateuchCount >= 5,
                progress.streak >= 3,
                gospelsCount >= 5,
                reflectionsCount >= 3
              ].filter(Boolean).length
            } / 5 Unlocked
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 pt-1">
          {(() => {
            const milestonesList = [
              {
                id: "first_chap",
                name: "The Covenant Spark",
                description: "Complete your first Scripture chapter.",
                current: totalCompleted,
                target: 1,
                unit: "chapter",
                isUnlocked: totalCompleted >= 1,
                style: {
                  unlocked: "bg-gradient-to-br from-amber-500/15 via-amber-500/5 to-transparent border-amber-500/40 text-amber-550",
                  icon: <Flame className="w-5 h-5 fill-current" />,
                }
              },
              {
                id: "pent_init",
                name: "Torah Disciple",
                description: "Read 5 Pentateuch chapters (Gen-Deut).",
                current: pentateuchCount,
                target: 5,
                unit: "chs",
                isUnlocked: pentateuchCount >= 5,
                style: {
                  unlocked: "bg-gradient-to-br from-rose-500/15 via-rose-500/5 to-transparent border-rose-500/40 text-rose-400",
                  icon: <Star className="w-5 h-5 fill-current" />,
                }
              },
              {
                id: "streak_three",
                name: "Flame of Devotion",
                description: "Achieve a 3-day consecutive study streak.",
                current: progress.streak,
                target: 3,
                unit: "days",
                isUnlocked: progress.streak >= 3,
                style: {
                  unlocked: "bg-gradient-to-br from-orange-500/15 via-orange-500/5 to-transparent border-orange-500/40 text-orange-400",
                  icon: <Trophy className="w-5 h-5 fill-current" />,
                }
              },
              {
                id: "gospels_comp",
                name: "Gospel Footsteps",
                description: "Read 5 chapters in Matthew, Mark, Luke, John.",
                current: gospelsCount,
                target: 5,
                unit: "chs",
                isUnlocked: gospelsCount >= 5,
                style: {
                  unlocked: "bg-gradient-to-br from-emerald-500/15 via-emerald-500/5 to-transparent border-emerald-500/40 text-emerald-450",
                  icon: <Sparkles className="w-5 h-5" />,
                }
              },
              {
                id: "scribe_wis",
                name: "Scribe of Truth",
                description: "Write 3 custom commentary reflections.",
                current: reflectionsCount,
                target: 3,
                unit: "notes",
                isUnlocked: reflectionsCount >= 3,
                style: {
                  unlocked: "bg-gradient-to-br from-indigo-500/15 via-indigo-500/5 to-transparent border-indigo-500/40 text-indigo-400",
                  icon: <BookOpen className="w-5 h-5" />,
                }
              }
            ];

            return milestonesList.map((m) => {
              const currentNum = Math.min(m.current, m.target);
              const pct = Math.round((currentNum / m.target) * 100);

              return (
                <div
                  key={m.id}
                  className={`p-4 rounded-xl border flex flex-col justify-between transition-all duration-300 hover:scale-[1.02] ${
                    m.isUnlocked
                      ? `${m.style.unlocked} shadow-lg shadow-black/30`
                      : "bg-[#111215]/40 border-[#222328] text-slate-450 opacity-60 hover:opacity-85"
                  }`}
                >
                  <div className="space-y-2">
                    {/* Badge Icon and State */}
                    <div className="flex items-center justify-between">
                      <div className={`p-1.5 rounded-lg ${m.isUnlocked ? "bg-[#0c0c0d]/65 text-inherit border border-[#fff]/5" : "bg-[#1a1b20] text-slate-600"}`}>
                        {m.style.icon}
                      </div>
                      {m.isUnlocked ? (
                        <span className="text-[9px] font-mono font-bold bg-[#0c0c0d]/40 px-1.5 py-0.5 rounded text-emerald-400 border border-emerald-500/10">
                          Honor Gained
                        </span>
                      ) : (
                        <span className="text-[9px] font-mono font-bold text-slate-500 bg-[#16171b] px-1.5 py-0.5 rounded">
                          In Progress
                        </span>
                      )}
                    </div>

                    <div className="space-y-0.5">
                      <h4 className={`font-serif text-[11.5px] font-bold ${m.isUnlocked ? "text-white" : "text-slate-405 text-slate-400"}`}>
                        {m.name}
                      </h4>
                      <p className="text-[10px] text-slate-400 leading-snug font-sans font-light">
                        {m.description}
                      </p>
                    </div>
                  </div>

                  {/* Progress segment */}
                  <div className="space-y-1.5 mt-3 pt-2.5 border-t border-[#2d2e32]/30 text-[10px] font-mono">
                    <div className="flex justify-between font-bold text-slate-500">
                      <span>Progress</span>
                      <span>
                        {currentNum}/{m.target} {m.unit}
                      </span>
                    </div>
                    <div className="w-full bg-[#0c0c0d] h-1 rounded-full overflow-hidden border border-[#2d2e32]/30">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${
                          m.isUnlocked ? "bg-amber-500" : "bg-slate-700"
                        }`}
                        style={{ width: `${pct}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              );
            });
          })()}
        </div>
      </div>

      {/* SECTION 2: NEXT SUGGESTED SEQUENCE (AI DRIVEN PROGRESS DISCOVERY) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        <div className="lg:col-span-2 space-y-4">
          <h3 className="font-sans text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">YOUR CONTINUOUS SECTOR CHIP</h3>
          
          {loadingDose ? (
            <div className="p-8 bg-[#16171a] border border-[#2d2e32] rounded-2xl flex flex-col items-center justify-center space-y-3 min-h-[220px]">
              <RefreshCw className="w-8 h-8 text-amber-500 animate-spin" />
              <p className="font-serif italic text-slate-400 text-xs">Unfolding the historical map for your next study step...</p>
            </div>
          ) : dailyDose ? (
            <div className="p-6 bg-[#16171a] border border-[#2d2e32] rounded-2xl shadow-sm space-y-5 animate-fade-in relative overflow-hidden">
              <div className="absolute top-0 right-0 p-4 shrink-0 text-slate-700 font-serif font-extrabold text-7xl select-none pointer-events-none opacity-5">
                Next
              </div>

              <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 border-b border-[#2d2e32] pb-4">
                <div className="space-y-1">
                  <span className="px-2.5 py-0.5 bg-amber-500/10 rounded-full text-[10px] uppercase font-bold text-amber-500 tracking-wide font-sans border border-amber-500/20">
                    Chronological Goal
                  </span>
                  <h4 className="font-serif text-xl font-bold text-white mt-1">
                    {dailyDose.book} Chapter {dailyDose.chapter}
                  </h4>
                </div>
                <button
                  onClick={() => onLoadChapter(dailyDose.book, dailyDose.chapter)}
                  className="inline-flex items-center gap-1 bg-amber-500/10 border border-amber-500/25 hover:bg-amber-500/20 text-amber-500 px-4 py-2 rounded-xl text-xs font-semibold shadow-sm transition-all hover:translate-x-0.5 mt-2 sm:mt-0 cursor-pointer"
                >
                  Open in Reader <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 font-sans text-xs">
                {/* Historical Timeline Detail */}
                <div className="space-y-2.5">
                  <h5 className="font-bold text-slate-300 uppercase">Chronological Landmark Context</h5>
                  <p className="text-slate-400 leading-relaxed font-light">
                    {dailyDose.historicalTimelineDescription}
                  </p>
                </div>

                {/* Devotional Advice */}
                <div className="space-y-2.5 p-3.5 rounded-xl bg-amber-500/5 border border-amber-500/20 flex flex-col justify-between">
                  <div>
                    <h5 className="font-bold text-amber-500 uppercase">Today's Sequenced Meditation</h5>
                    <p className="text-amber-200/90 leading-relaxed font-light italic mt-1.5">
                      "{dailyDose.theologicalDose}"
                    </p>
                  </div>
                  <button
                    onClick={() => toggleChapterRead(dailyDose.book, dailyDose.chapter)}
                    className="mt-3 inline-flex items-center gap-1.5 text-amber-500 hover:text-amber-400 font-bold hover:underline cursor-pointer"
                  >
                    <CheckCircle className="w-3.5 h-3.5" /> Mark Chapter Complete
                  </button>
                </div>
              </div>
            </div>
          ) : null}

          {/* Quick manual log reflection pad */}
          <div className="p-5 bg-[#1a1b1e] border border-[#2d2e32] rounded-2xl">
            <div className="flex items-center gap-1.5 mb-3">
              <MessageSquare className="w-4 h-4 text-slate-400" />
              <h4 className="font-sans text-xs font-bold text-slate-200 uppercase tracking-wider">
                Add Study Reflection or Journal
              </h4>
            </div>
            <form onSubmit={handleSaveJournalReflection} className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={customNote}
                onChange={(e) => setCustomNote(e.target.value)}
                placeholder={`Writing custom study notes for ${currentSuggestion.book} ${currentSuggestion.chapter}...`}
                className="flex-1 px-3 py-2 text-xs rounded-xl bg-[#16171a] border border-[#2d2e32] text-slate-200 outline-none focus:ring-1 focus:ring-amber-500/60 font-sans"
              />
              <button
                type="submit"
                className="bg-[#0c0c0d] hover:bg-[#111112] border border-[#2d2e32] text-white text-xs font-semibold px-4 py-2 rounded-xl h-fit transition-colors shrink-0 cursor-pointer"
              >
                Log Reflection
              </button>
            </form>
          </div>
        </div>

        {/* SECTION 2B: STUDY HISTORY/LOGS COLUMN */}
        <div className="space-y-4">
          <h3 className="font-sans text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">REFLECTIONS JOURNAL</h3>
          <div className="bg-[#16171a] border border-[#2d2e32] rounded-2xl p-4 shadow-sm max-h-[385px] overflow-y-auto space-y-4">
            <div className="flex items-center gap-1.5 text-slate-400 border-b border-[#2d2e32] pb-2.5">
              <History className="w-4 h-4 shrink-0" />
              <span className="font-sans text-xs font-semibold">Latest study reflections log</span>
            </div>
            {progress.historyLog.length === 0 ? (
              <div className="text-center py-10 text-slate-500 text-xs font-sans">
                Logged study days, notes, or chapter ticks appear here.
              </div>
            ) : (
              <div className="space-y-3.5">
                {progress.historyLog.map((log) => (
                  <div key={log.id} className="p-3 bg-[#1a1b1e] rounded-xl border border-[#2d2e32] space-y-1.5">
                    <div className="flex justify-between items-baseline">
                      <button
                        onClick={() => onLoadChapter(log.book, log.chapter)}
                        className="font-serif text-xs font-bold text-[#f1f5f9] hover:text-amber-500 hover:underline cursor-pointer"
                      >
                        {log.book} {log.chapter}
                      </button>
                      <span className="font-mono text-[9px] text-slate-500">
                        {new Date(log.timestamp).toLocaleDateString([], { month: "short", day: "numeric" })}
                      </span>
                    </div>
                    {log.notes && (
                      <p className="font-sans text-xs text-slate-400 italic font-light leading-relaxed truncate">
                        {log.notes}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* SECTION 3: THE COMPREHENSIVE TEXT SECTOR SELECTOR TREE */}
      <div className="bg-[#16171a] border border-[#2d2e32] rounded-2xl p-6 shadow-sm space-y-6">
        <div className="space-y-2 border-b border-[#2d2e32] pb-4">
          <h3 className="font-serif text-xl font-medium text-white">Scriptural Blueprint Ticks</h3>
          <p className="font-sans text-xs text-slate-400 font-light leading-relaxed">
            Progress systematically from Genesis to Revelation. Select any category sector below to check off chapters read block by block.
          </p>
        </div>

        {/* Categories filters tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-[#0c0c0d] rounded-xl max-w-full overflow-x-auto scrollbar-none whitespace-nowrap border border-[#2d2e32]">
          {CATEGORIES.map((catName) => (
            <button
              key={catName}
              onClick={() => setActiveCategory(catName)}
              className={`px-3 py-1.5 rounded-lg text-xs font-sans font-medium transition cursor-pointer shrink-0 whitespace-nowrap ${
                activeCategory === catName
                  ? "bg-[#1a1b1e] text-white border border-[#2d2e32] shadow-sm font-bold"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {catName}
            </button>
          ))}
        </div>

        {/* Books & Chapters List for selected category */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-3">
          {BIBLE_BOOKS.filter((b) => b.category === activeCategory).map((book) => {
            const completedChaps = progress.completedChapters[book.name] || [];
            const bookPercent = Math.round((completedChaps.length / book.chapters) * 100);

            return (
              <div
                key={book.name}
                className="p-4 rounded-xl border border-[#2d2e32] bg-[#1a1b1e] space-y-4 hover:border-amber-500/30 transition duration-150"
              >
                {/* Book Header info */}
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <h4 className="font-serif text-base font-semibold text-white">{book.name}</h4>
                    <span className="font-mono text-[10px] text-slate-500 font-bold uppercase">{book.chapters} Chapters total</span>
                  </div>
                  <span className="font-mono text-xs font-bold text-amber-500 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                    {bookPercent}% complete
                  </span>
                </div>

                {/* Chapters Checklist Grid */}
                <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
                  {Array.from({ length: book.chapters }, (_, i) => {
                    const chapterNum = i + 1;
                    const isDone = completedChaps.includes(chapterNum);
                    
                    return (
                      <button
                        key={chapterNum}
                        onClick={() => toggleChapterRead(book.name, chapterNum)}
                        className={`py-1 rounded font-mono text-[11px] font-bold text-center border transition-all relative flex flex-col items-center justify-center cursor-pointer ${
                          isDone
                            ? "bg-amber-500/10 border-amber-500/40 text-amber-500 font-extrabold shadow-inner"
                            : "bg-[#16171a] border-[#2d2e32] text-slate-400 hover:border-slate-500"
                        }`}
                        title={isDone ? "Mark Unread" : "Mark Chapter Complete"}
                      >
                        {chapterNum}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
