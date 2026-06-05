import { useState, useEffect } from "react";
import { BookOpen, HelpCircle, Compass, Share2, Sparkles, AlertCircle, RefreshCw, Layers } from "lucide-react";
import { ScriptureBreakdown } from "../types";

interface AiBreakdownPanelProps {
  passage: string;
  verseText: string;
  onClose?: () => void;
  onLoadPassage?: (passage: string) => void;
}

export default function AiBreakdownPanel({
  passage,
  verseText,
  onClose,
  onLoadPassage,
}: AiBreakdownPanelProps) {
  const [breakdown, setBreakdown] = useState<ScriptureBreakdown | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!passage) return;

    let isMounted = true;
    const fetchBreakdown = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/bible/breakdown", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ passage, verseText }),
        });
        if (!res.ok) throw new Error("Could not retrieve scripture breakdown.");
        const data = await res.json();
        if (isMounted) {
          setBreakdown(data);
        }
      } catch (err: any) {
        console.error(err);
        if (isMounted) {
          setError(err.message || "Something went wrong loading analysis.");
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchBreakdown();
    return () => {
      isMounted = false;
    };
  }, [passage, verseText]);

  if (!passage) {
    return (
      <div className="flex flex-col items-center justify-center h-full p-8 text-center text-slate-400">
        <Sparkles className="w-12 h-12 mb-4 text-slate-300 stroke-1 animate-pulse" />
        <p className="font-sans text-sm font-medium">Select any verse or chapter section</p>
        <p className="max-w-xs mt-1 text-xs text-slate-400">
          Click any verse in the reader to load direct historical breakdowns, original word meanings, and connected study insights.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#16171a] border-l border-[#2d2e32] shadow-2xl">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-[#16171a] border-b border-[#2d2e32]">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-md bg-amber-500/10">
            <Sparkles className="w-4 h-4 text-amber-500" />
          </div>
          <div>
            <h3 className="font-sans text-sm font-semibold text-[#f1f5f9]">Scripture Breakdown</h3>
            <p className="text-xs text-amber-500 font-mono tracking-wide">{passage}</p>
          </div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-200 rounded-full hover:bg-[#1a1b1e] transition cursor-pointer"
          >
            <span className="sr-only">Close</span>
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        )}
      </div>

      {/* Selected Verse Quote */}
      {verseText && (
        <div className="p-4 bg-amber-500/5 border-b border-[#2d2e32] font-serif italic text-amber-400 text-sm leading-relaxed relative">
          <span className="absolute top-2 left-2 text-3xl font-serif text-amber-500/10 leading-none select-none">“</span>
          <p className="pl-4 relative z-10 text-slate-200">{verseText}</p>
        </div>
      )}

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 space-y-3">
            <RefreshCw className="w-8 h-8 text-amber-500 animate-spin" />
            <p className="font-sans text-xs font-medium text-slate-400">Retrieving ancient context & cross-references...</p>
          </div>
        ) : error ? (
          <div className="p-4 rounded-lg bg-red-950/40 border border-red-900/45 flex gap-3 text-red-200">
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <div>
              <p className="font-sans text-xs font-semibold">Could not load breakdown</p>
              <p className="font-sans text-xs mt-1 text-red-300">{error}</p>
            </div>
          </div>
        ) : breakdown ? (
          <div className="space-y-6 animate-fade-in">
            {/* Wisdom & Deep Significance */}
            <div className="p-4 rounded-xl bg-[#1a1b1e] border border-[#2d2e32] shadow-sm space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#818cf8] uppercase tracking-wider font-sans">
                <Compass className="w-4 h-4 text-indigo-400" />
                <span>Timeless Wisdom</span>
              </div>
              <p className="font-sans text-sm text-slate-300 leading-relaxed font-light">
                {breakdown.wisdomText}
              </p>
            </div>

            {/* Practical Purpose */}
            <div className="p-4 rounded-xl bg-[#1a1b1e] border border-[#2d2e32] shadow-sm space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#34d399] uppercase tracking-wider font-sans">
                <BookOpen className="w-4 h-4 text-emerald-400" />
                <span>Life Alignment & Purpose</span>
              </div>
              <p className="font-sans text-sm text-slate-300 leading-relaxed font-light">
                {breakdown.purposeText}
              </p>
            </div>

            {/* Original Languages Greek & Hebrew */}
            {breakdown.originalLanguages && breakdown.originalLanguages.length > 0 && (
              <div className="p-4 rounded-xl bg-[#1a1b1e] border border-[#2d2e32] shadow-sm space-y-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#f43f5e] uppercase tracking-wider font-sans">
                  <Layers className="w-4 h-4 text-rose-400" />
                  <span>Original Linguistic Insights</span>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {breakdown.originalLanguages.map((lang, idx) => (
                    <div key={idx} className="p-3 bg-[#16171a] rounded-lg border border-[#2d2e32]">
                      <div className="flex items-baseline justify-between">
                        <span className="font-serif text-base font-semibold text-rose-400">{lang.word}</span>
                        <span className="font-sans text-xs text-slate-500 italic">/{lang.transliteration}/</span>
                      </div>
                      <p className="font-sans text-xs font-semibold text-slate-400 mt-1">
                        Literal Concept: <span className="text-slate-200 font-normal">{lang.meaning}</span>
                      </p>
                      <p className="font-sans text-xs text-slate-400 mt-1 italic font-light leading-relaxed">
                        {lang.insight}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Resolution & Timeline Outcome */}
            {breakdown.storyOutcome && (
              <div className="p-4 rounded-xl bg-amber-500/5 border border-amber-500/20 shadow-sm space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-amber-400 uppercase tracking-wider font-sans">
                  <Sparkles className="w-4 h-4 text-amber-400" />
                  <span>The Wider Narrative Timeline</span>
                </div>
                <div className="space-y-2 text-xs font-sans">
                  <div>
                    <span className="font-semibold text-slate-300">Resolution of Event:</span>{" "}
                    <span className="text-slate-400 font-light">{breakdown.storyOutcome.resolution}</span>
                  </div>
                  <div>
                    <span className="font-semibold text-slate-300">Where the Story Led:</span>{" "}
                    <span className="text-slate-400 font-light">{breakdown.storyOutcome.whereItLed}</span>
                  </div>
                  <div className="pt-2 border-t border-amber-500/10 italic text-amber-500/80">
                    {breakdown.storyOutcome.contextLink}
                  </div>
                </div>
              </div>
            )}

            {/* Connected Related Bible Stories & Verses */}
            {breakdown.relatedPassages && breakdown.relatedPassages.length > 0 && (
              <div className="space-y-3">
                <h4 className="font-sans text-xs font-bold text-slate-400 uppercase tracking-wider">
                  Scriptural Cross-References
                </h4>
                <div className="space-y-3">
                  {breakdown.relatedPassages.map((rel, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-[#1a1b1e] border border-[#2d2e32] rounded-xl hover:border-amber-500/50 transition-all flex flex-col space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-amber-500">{rel.passage}</span>
                        {onLoadPassage && (
                          <button
                            onClick={() => onLoadPassage(rel.passage)}
                            className="text-[11px] text-amber-500 hover:text-amber-400 font-sans hover:underline cursor-pointer"
                          >
                            Explore Passage →
                          </button>
                        )}
                      </div>
                      <p className="font-sans text-slate-300 leading-relaxed">
                        <span className="font-semibold text-slate-400">Spiritual explanation:</span> {rel.explanation}
                      </p>
                      <p className="font-sans text-slate-400 bg-[#16171a] p-2 rounded border border-[#2d2e32] font-light italic">
                        <span className="font-semibold text-slate-300 not-italic">Bible Story Context:</span> {rel.storyContext}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
}
