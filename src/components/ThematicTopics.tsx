import { useState, useEffect } from "react";
import { Sparkles, MessageCircle, AlertCircle, RefreshCw, Layers, CheckCircle, BookOpen, KeyRound } from "lucide-react";
import { DailyTopic } from "../types";

interface ThematicTopicsProps {
  onLoadPassage: (passage: string) => void;
}

const CONTEXTUAL_TOPICS_GRID = [
  { name: "Love", color: "bg-[#1a1b1e] hover:border-rose-500/50 text-[#f1f5f9]", tag: "Grace, Covenant" },
  { name: "Anxiety", color: "bg-[#1a1b1e] hover:border-blue-500/50 text-[#f1f5f9]", tag: "Peace, Mind" },
  { name: "Healing", color: "bg-[#1a1b1e] hover:border-emerald-500/50 text-[#f1f5f9]", tag: "Body, Restora" },
  { name: "Sin", color: "bg-[#1a1b1e] hover:border-zinc-500/50 text-[#f1f5f9]", tag: "Redemption" },
  { name: "Hope", color: "bg-[#1a1b1e] hover:border-amber-500/50 text-[#f1f5f9]", tag: "Eternity, Prop" },
  { name: "Fear", color: "bg-[#1a1b1e] hover:border-indigo-500/50 text-[#f1f5f9]", tag: "Courage, Shield" },
  { name: "Peace", color: "bg-[#1a1b1e] hover:border-sky-500/50 text-[#f1f5f9]", tag: "Sabbath, Spirit" },
  { name: "Worship", color: "bg-[#1a1b1e] hover:border-violet-500/50 text-[#f1f5f9]", tag: "Sacred Praise" },
  { name: "Prayer", color: "bg-[#1a1b1e] hover:border-teal-500/50 text-[#f1f5f9]", tag: "Supplication" },
  { name: "Fasting", color: "bg-[#1a1b1e] hover:border-amber-500/30 text-[#f1f5f9]", tag: "Solitude, Self" },
  { name: "Jealousy", color: "bg-[#1a1b1e] hover:border-cyan-500/50 text-[#f1f5f9]", tag: "Guard, Heart" },
  { name: "Doubt", color: "bg-[#1a1b1e] hover:border-fuchsia-500/50 text-[#f1f5f9]", tag: "Faith, Trial" },
  { name: "Pride", color: "bg-[#1a1b1e] hover:border-orange-500/50 text-[#f1f5f9]", tag: "Meekness" },
  { name: "Sexuality & Purity", color: "bg-[#1a1b1e] hover:border-purple-500/50 text-[#f1f5f9]", tag: "Premarital relationships" }
];

export default function ThematicTopics({ onLoadPassage }: ThematicTopicsProps) {
  const [selectedTopic, setSelectedTopic] = useState<string>("Anxiety");
  const [topicLesson, setTopicLesson] = useState<DailyTopic | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isMounted = true;
    const fetchTopicLesson = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/study/daily-topic", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ topic: selectedTopic }),
        });
        if (!res.ok) throw new Error("Could not retrieve dynamic thematic curriculum.");
        const data = await res.json();
        
        if (isMounted) {
          setTopicLesson(data);
        }
      } catch (err: any) {
        console.error("Error loading subject lesson:", err);
        if (isMounted) {
          setError("Internet connection needed to load deep AI scripture lessons. Showing offline backup content.");
          // Trigger mock layout for offline stability
          setTopicLesson({
            id: selectedTopic.toLowerCase(),
            title: selectedTopic,
            description: `Unlocking covenant guidelines regarding the parameters of "${selectedTopic}".`,
            teaching: `Addressing ${selectedTopic} requires placing our concerns directly onto standard guidelines. In Hebrew history, tracking characters who faced identical feelings can instruct us in modern application.`,
            storyInAction: {
              title: "Lessons in Wilderness Endurance",
              narrative: `Throughout scriptural passages, characters faced massive obstacles related to ${selectedTopic}. Yet through systematic obedience and surrender, they found rest for their souls and structural breakthroughs.`,
              versesCovered: "Psalms and Prophetic Books"
            },
            verses: [
              {
                passage: "Psalms 37:5",
                text: "Commit thy way unto the Lord; trust also in him; and he shall bring it to pass.",
                insight: "Committing involves completely transferring operational weight off your shoulders onto His covenant."
              }
            ],
            actionableWisdom: [
              "Meditate quietly for 3 minutes on this specific covenant parameter.",
              "Discuss this with a close assembly brother or sister for support circles."
            ]
          });
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchTopicLesson();
    return () => {
      isMounted = false;
    };
  }, [selectedTopic]);

  return (
    <div className="space-y-6 max-w-6xl mx-auto px-4 md:px-0 pb-10">
      
      {/* Grid of study topics to pick from */}
      <div className="space-y-3">
        <h3 className="font-sans text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">
          Select Topic Matrix
        </h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-7 gap-3">
          {CONTEXTUAL_TOPICS_GRID.map((topObj) => {
            const isCurrent = selectedTopic === topObj.name;
            return (
              <button
                key={topObj.name}
                onClick={() => setSelectedTopic(topObj.name)}
                className={`p-3.5 rounded-xl border text-left transition duration-150 flex flex-col justify-between cursor-pointer shadow-sm relative overflow-hidden ${topObj.color} ${
                  isCurrent
                    ? "border-amber-500/80 bg-amber-500/5 font-extrabold ring-1 ring-amber-500/30"
                    : "border-[#2d2e32]"
                }`}
              >
                <div className="space-y-1">
                  <span className="font-serif text-[15px] block font-semibold leading-tight">{topObj.name}</span>
                  <span className="text-[10px] text-slate-500 uppercase font-mono tracking-wide hidden sm:block">
                    {topObj.tag}
                  </span>
                </div>
                {isCurrent && (
                  <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* CURRICULUM TEACHING SHEET */}
      <div className="bg-[#16171a] border border-[#2d2e32] rounded-2xl shadow-lg shadow-black/60 overflow-hidden p-6 md:p-8 space-y-6">
        
        {loading ? (
          <div className="py-24 text-center space-y-4">
            <RefreshCw className="w-10 h-10 text-amber-500 animate-spin mx-auto stroke-1" />
            <p className="font-serif italic text-slate-400 text-sm">Synthesizing scriptural wisdom on {selectedTopic}...</p>
          </div>
        ) : topicLesson ? (
          <div className="space-y-6 animate-fade-in font-sans">
            
            {/* Top header */}
            <div className="space-y-1 bg-amber-500/5 p-4 rounded-xl border border-amber-500/20 flex items-start gap-4">
              <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500 mt-1">
                <Sparkles className="w-5 h-5" />
              </div>
              <div className="space-y-1">
                <h4 className="font-serif text-2xl font-bold text-white">
                  Topic: {topicLesson.title}
                </h4>
                <p className="text-xs text-slate-400 font-medium leading-relaxed italic">
                  {topicLesson.description}
                </p>
              </div>
            </div>

            {/* Deep Biblical teaching & commentary */}
            <div className="space-y-3 font-sans">
              <h5 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1">
                <KeyRound className="w-4 h-4 text-slate-500" /> Biblical Exposition
              </h5>
              <p className="text-sm font-light text-slate-300 leading-relaxed font-sans first-letter:text-3xl first-letter:font-serif first-letter:font-bold first-letter:float-left first-letter:mr-2 pt-2">
                {topicLesson.teaching}
              </p>
            </div>

            {/* Core Story in Action block - highly narrative */}
            {topicLesson.storyInAction && (
              <div className="p-5 rounded-2xl bg-[#1a1b1e] border border-[#2d2e32] space-y-3 shadow-inner">
                <div className="flex flex-col sm:flex-row justify-between sm:items-baseline border-b border-[#2d2e32] pb-2">
                  <h5 className="font-serif text-base font-semibold text-[#f1f5f9]">
                     Bible Story Narrative: "{topicLesson.storyInAction.title}"
                  </h5>
                  <span className="font-mono text-[10px] uppercase font-bold text-amber-500 tracking-wider">
                    Verses: {topicLesson.storyInAction.versesCovered}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed font-light italic pl-3 border-l-2 border-amber-500">
                  {topicLesson.storyInAction.narrative}
                </p>
              </div>
            )}

            {/* Direct Interactive verses */}
            <div className="space-y-3">
              <h5 className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">
                Linked Anchored Verses
              </h5>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {topicLesson.verses.map((v, idx) => (
                  <div
                    key={idx}
                    className="p-4 bg-[#1a1b1e] border border-[#2d2e32] rounded-xl hover:border-amber-500/50 transition shadow-sm flex flex-col justify-between text-xs space-y-3"
                  >
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center">
                        <span className="font-mono text-xs font-bold text-amber-500">{v.passage}</span>
                        <button
                          onClick={() => onLoadPassage(v.passage)}
                          className="text-[10px] text-amber-500 hover:text-amber-400 font-bold hover:underline cursor-pointer"
                        >
                          View Chapter →
                        </button>
                      </div>
                      <p className="font-serif text-slate-200 italic leading-relaxed pt-1 select-none">
                        "{v.text}"
                      </p>
                    </div>
                    <p className="font-sans text-[11px] font-light text-slate-400 border-t border-[#2d2e32] pt-2 bg-[#16171a] p-2 rounded">
                      <span className="font-semibold text-slate-300">Theological link:</span> {v.insight}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Actionable Habits List */}
            {topicLesson.actionableWisdom && topicLesson.actionableWisdom.length > 0 && (
              <div className="space-y-2.5">
                <h5 className="text-xs font-bold text-slate-500 uppercase tracking-widest pl-1">
                  Daily Application Checklist
                </h5>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {topicLesson.actionableWisdom.map((wis, idx) => (
                    <div
                      key={idx}
                      className="p-3 bg-emerald-500/5 rounded-xl border border-emerald-500/20 flex gap-2.5 text-xs text-emerald-350"
                    >
                      <CheckCircle className="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" />
                      <p className="font-sans leading-relaxed text-slate-300 font-light">{wis}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

          </div>
        ) : (
          <div className="text-center py-10 text-stone-400 text-xs">
            Select a theme tab to begin looking at thematic courses.
          </div>
        )}
      </div>
    </div>
  );
}
