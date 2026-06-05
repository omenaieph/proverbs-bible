import { useState, useEffect } from "react";
import { Sparkles, RefreshCw, BookOpen, Quote } from "lucide-react";

interface DailyScriptureProps {
  onStudyVerse: (book: string, chapter: number, verse: number, text: string) => void;
}

interface CuratedVerse {
  book: string;
  chapter: number;
  verse: number;
  text: string;
  insight: string;
}

const WISDOM_PROVERBS: CuratedVerse[] = [
  {
    book: "Proverbs",
    chapter: 3,
    verse: 5,
    text: "Trust in the Lord with all thine heart; and lean not unto thine own understanding.",
    insight: "The core foundation of wisdom is stepping away from self-reliance and placing trust in the eternal covenant."
  },
  {
    book: "Proverbs",
    chapter: 4,
    verse: 23,
    text: "Keep thy heart with all diligence; for out of it are the issues of life.",
    insight: "Your inner thought life, motivations, and spiritual alignment govern the entire trajectory of your physical experience."
  },
  {
    book: "Proverbs",
    chapter: 9,
    verse: 10,
    text: "The fear of the Lord is the beginning of wisdom: and the knowledge of the holy is understanding.",
    insight: "True intelligence does not start with academic achievements, but with deep awe and alignment with the Creator."
  },
  {
    book: "Proverbs",
    chapter: 15,
    verse: 1,
    text: "A soft answer turneth away wrath: but grievous words stir up anger.",
    insight: "True power is controlled posture. Demands and harsh responses fuel destruction, while quiet calmness subdues pride."
  },
  {
    book: "Proverbs",
    chapter: 16,
    verse: 3,
    text: "Commit thy works unto the Lord, and thy thoughts shall be established.",
    insight: "Take active steps of obedience and surrender your plans to Him; clarity of mind and divine guidance will follow."
  },
  {
    book: "Proverbs",
    chapter: 16,
    verse: 9,
    text: "A man's heart deviseth his way: but the Lord directeth his steps.",
    insight: "While human responsibility demands thoughtful planning, the ultimate direction of our lives is guided by sovereign grace."
  },
  {
    book: "Proverbs",
    chapter: 16,
    verse: 18,
    text: "Pride goeth before destruction, and an haughty spirit before a fall.",
    insight: "Self-exaltation isolates a soul and clouds spiritual awareness, making downfalls inevitable."
  },
  {
    book: "Proverbs",
    chapter: 17,
    verse: 22,
    text: "A merry heart doeth good like a medicine: but a broken spirit drieth the bones.",
    insight: "Joy is therapeutic. Nurturing scriptural thanksgiving heals the physical frame, while bitter sorrow degrades vitality."
  },
  {
    book: "Proverbs",
    chapter: 18,
    verse: 10,
    text: "The name of the Lord is a strong tower: the righteous runneth into it, and is safe.",
    insight: "Ancient towers provided immediate security from invaders; similarly, God's character remains an unshakeable shield for the faithful."
  },
  {
    book: "Proverbs",
    chapter: 22,
    verse: 1,
    text: "A good name is rather to be chosen than great riches, and loving favour rather than silver and gold.",
    insight: "Your character and reputation represent of infinite worth compared to perishable currency and physical treasures."
  },
  {
    book: "Proverbs",
    chapter: 23,
    verse: 23,
    text: "Buy the truth, and sell it not; also wisdom, and instruction, and understanding.",
    insight: "Truth demands sacrifice to acquire — study, dedication, discipline. Once obtained, never compromise or trade it away."
  },
  {
    book: "Proverbs",
    chapter: 27,
    verse: 17,
    text: "Iron sharpeneth iron; so a man sharpeneth the countenance of his friend.",
    insight: "Meaningful, active covenant fellowship and constructive feedback refine our character and sharpen our capability."
  },
  {
    book: "Proverbs",
    chapter: 28,
    verse: 13,
    text: "He that covereth his sins shall not prosper: but whoso confesseth and forsaketh them shall have mercy.",
    insight: "Concealment breeds sickness and spiritual stagnation. Humble transparency paired with transformation releases divine mercy."
  },
  {
    book: "Proverbs",
    chapter: 30,
    verse: 5,
    text: "Every word of God is pure: he is a shield unto them that put their trust in him.",
    insight: "Scriptural commands are fully refined with zero impurities, serving as an absolute source of security for believers."
  },
  {
    book: "Psalms",
    chapter: 119,
    verse: 9,
    text: "Wherewithal shall a young man cleanse his way? by taking heed thereto according to thy word.",
    insight: "A pure and purposeful walk is not achieved by empty wishing, but by actively testing and aligning behavior with scripture."
  },
  {
    book: "James",
    chapter: 1,
    verse: 5,
    text: "If any of you lack wisdom, let him ask of God, that giveth to all men liberally, and upbraideth not; and it shall be given him.",
    insight: "Wisdom is a free, divine gift. When requested with sincere dependence, the Father pours it out without judgment."
  }
];

export default function DailyScripture({ onStudyVerse }: DailyScriptureProps) {
  const [currentVerse, setCurrentVerse] = useState<CuratedVerse | null>(null);
  const [isRotating, setIsRotating] = useState(false);

  // Load a random verse on component mount
  useEffect(() => {
    // We can use the current day of the year (or local date string) to keep it stable
    // for a single day, but allow "shuffling" randomly!
    const daySeed = new Date().getDate();
    const index = daySeed % WISDOM_PROVERBS.length;
    setCurrentVerse(WISDOM_PROVERBS[index]);
  }, []);

  const handleShuffle = () => {
    setIsRotating(true);
    setTimeout(() => {
      let nextVerse;
      // Ensure we don't select the exact same verse in a single shuffle click if possible
      do {
        const randomIndex = Math.floor(Math.random() * WISDOM_PROVERBS.length);
        nextVerse = WISDOM_PROVERBS[randomIndex];
      } while (currentVerse && nextVerse.text === currentVerse.text);

      setCurrentVerse(nextVerse);
      setIsRotating(false);
    }, 450);
  };

  if (!currentVerse) return null;

  return (
    <div 
      id="daily-scripture-hero-card"
      className="p-5 md:p-6 rounded-2xl bg-gradient-to-br from-[#16171a] via-[#121316] to-[#0c0c0d] border border-amber-500/20 shadow-xl shadow-black/60 relative overflow-hidden group transition-all duration-300 hover:border-amber-500/35"
    >
      {/* Decorative gradient blur background */}
      <div className="absolute -top-12 -right-12 w-24 h-24 bg-amber-500/5 rounded-full blur-2xl group-hover:bg-amber-500/10 transition duration-500"></div>
      
      <div className="flex flex-col gap-4">
        {/* Top meta strip */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-500 flex items-center justify-center">
              <Sparkles className="w-3.5 h-3.5 animate-pulse" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-mono tracking-wider font-extrabold text-amber-500">
                Daily Wisdom Nugget
              </span>
              <p className="text-[9px] text-[#64748b] font-sans -mt-0.5">Curated for systematic contemplation</p>
            </div>
          </div>

          <button
            onClick={handleShuffle}
            disabled={isRotating}
            className="p-1.5 rounded-md hover:bg-[#1a1b1e] border border-transparent hover:border-[#2d2e32] text-slate-400 hover:text-amber-500 transition duration-150 cursor-pointer flex items-center gap-1 text-[10px] font-mono outline-none disabled:opacity-40"
            title="Read another proverb of wisdom"
          >
            <RefreshCw className={`w-3 h-3 ${isRotating ? "animate-spin text-amber-500" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>

        {/* The Scripture Verse text quote */}
        <div className="relative">
          <Quote className="absolute -top-2.5 -left-2 text-amber-500/10 w-8 h-8 font-serif pointer-events-none" />
          <p className="font-serif text-[17px] md:text-[18px] text-slate-100 italic leading-relaxed pl-5 font-light">
            “{currentVerse.text}”
          </p>
        </div>

        {/* Monospace Reference Badge */}
        <div className="pl-5 flex flex-col md:flex-row md:items-center justify-between gap-3 border-t border-[#2d2e32]/40 pt-3">
          <div>
            <span className="font-mono text-xs font-bold text-amber-500 bg-amber-500/10 border border-amber-500/20 px-2.5 py-0.5 rounded-lg">
              {currentVerse.book} {currentVerse.chapter}:{currentVerse.verse}
            </span>
            <p className="text-[11px] text-[#94a3b8] font-sans mt-1.5 leading-relaxed font-light italic">
              Insight: {currentVerse.insight}
            </p>
          </div>

          <button
            onClick={() => onStudyVerse(currentVerse.book, currentVerse.chapter, currentVerse.verse, currentVerse.text)}
            className="bg-amber-500 hover:bg-[#d97706]/90 text-[#0c0c0d] font-bold text-xs px-3.5 py-2 rounded-xl transition cursor-pointer shadow-md flex items-center justify-center gap-1.5 whitespace-nowrap outline-none hover:scale-[1.02] active:scale-[0.98]"
            title={`Launch comprehensive AI study breakdown for ${currentVerse.book} ${currentVerse.chapter}:${currentVerse.verse}`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Study This Verse</span>
          </button>
        </div>
      </div>
    </div>
  );
}
