import { useState } from "react";
import { Bookmark, Search, Trash2, Calendar, BookOpen, MessageSquare, Plus, CheckCircle, Tag, Highlighter, Download, ArrowUpDown } from "lucide-react";
import { BIBLE_BOOKS } from "../data/bible-meta";
import { StudyBookmark, VerseHighlight } from "../types";

interface MyJournalProps {
  bookmarks: StudyBookmark[];
  onDeleteBookmark: (id: string) => void;
  onLoadChapter: (book: string, chapter: number) => void;
  onUpdateBookmarkNote: (id: string, note: string, tags?: string[]) => void;
  highlights: VerseHighlight[];
  onToggleHighlight: (highlight: {
    book: string;
    chapter: number;
    verse: number;
    passagePreview: string;
    color: string;
    remove?: boolean;
  }) => void;
}

const HIGHLIGHT_COLOR_OPTS = [
  { name: "All", code: "all", dot: "bg-slate-500" },
  { name: "Yellow", code: "yellow", dot: "bg-amber-400" },
  { name: "Green", code: "green", dot: "bg-emerald-400" },
  { name: "Blue", code: "blue", dot: "bg-sky-400" },
  { name: "Pink", code: "pink", dot: "bg-rose-400" },
  { name: "Purple", code: "purple", dot: "bg-purple-400" },
];

const HIGHLIGHT_CLASSES: Record<string, { bg: string; text: string; border: string; dot: string; label: string }> = {
  yellow: {
    bg: "bg-amber-500/5 hover:bg-amber-500/10 transition",
    text: "text-[#fef08a]",
    border: "border-amber-500/30",
    dot: "bg-amber-400",
    label: "Yellow"
  },
  green: {
    bg: "bg-emerald-500/5 hover:bg-emerald-500/10 transition",
    text: "text-[#a7f3d0]",
    border: "border-emerald-500/30",
    dot: "bg-emerald-400",
    label: "Green"
  },
  blue: {
    bg: "bg-sky-500/5 hover:bg-sky-500/10 transition",
    text: "text-[#bae6fd]",
    border: "border-sky-500/30",
    dot: "bg-sky-400",
    label: "Blue"
  },
  pink: {
    bg: "bg-rose-500/5 hover:bg-rose-500/10 transition",
    text: "text-[#fecdd3]",
    border: "border-rose-500/30",
    dot: "bg-rose-400",
    label: "Pink"
  },
  purple: {
    bg: "bg-purple-500/10 hover:bg-purple-500/15 transition",
    text: "text-[#edd8fc]",
    border: "border-purple-400/30",
    dot: "bg-purple-430",
    label: "Purple"
  },
};

export default function MyJournal({
  bookmarks = [],
  onDeleteBookmark,
  onLoadChapter,
  onUpdateBookmarkNote,
  highlights = [],
  onToggleHighlight,
}: MyJournalProps) {
  const [subTab, setSubTab] = useState<"bookmarks" | "highlights">("bookmarks");
  const [searchTerm, setSearchTerm] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState("");
  
  // Custom Tag-editing array
  const [editTags, setEditTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState("");

  const [selectedHighlightColor, setSelectedHighlightColor] = useState<string>("all");
  
  // Sort states (Idea 5)
  const [sortBy, setSortBy] = useState<"latest" | "canonical">("latest");
  const [selectedBookFilter, setSelectedBookFilter] = useState<string>("All");

  // Compile list of unique books that have entries (for filter dropdown)
  const uniqueBookmarkBooks = Array.from(new Set(bookmarks.map((b) => b.book)));
  const uniqueHighlightBooks = Array.from(new Set(highlights.map((h) => h.book)));
  const allUniqueBooksInNotebook = Array.from(new Set([...uniqueBookmarkBooks, ...uniqueHighlightBooks]))
    .sort((a, b) => {
      const idxA = BIBLE_BOOKS.findIndex((opt) => opt.name === a);
      const idxB = BIBLE_BOOKS.findIndex((opt) => opt.name === b);
      return idxA - idxB;
    });

  // Bookmarks search and sort filtering
  const filteredBookmarks = bookmarks
    .filter((b) => {
      // 1. Book Filter Match
      if (selectedBookFilter !== "All" && b.book !== selectedBookFilter) return false;

      // 2. Search Text Match
      const query = searchTerm.toLowerCase();
      if (!query) return true;

      const bookMatch = b.book.toLowerCase().includes(query);
      const previewMatch = b.passagePreview.toLowerCase().includes(query);
      const noteMatch = b.note?.toLowerCase().includes(query) || false;
      const tagMatch = b.tags?.some((t) => t.toLowerCase().includes(query)) || false;

      return bookMatch || previewMatch || noteMatch || tagMatch;
    })
    .sort((a, b) => {
      if (sortBy === "canonical") {
        const idxA = BIBLE_BOOKS.findIndex((opt) => opt.name === a.book);
        const idxB = BIBLE_BOOKS.findIndex((opt) => opt.name === b.book);
        if (idxA !== idxB) return idxA - idxB;
        if (a.chapter !== b.chapter) return a.chapter - b.chapter;
        return (a.verse || 0) - (b.verse || 0);
      } else {
        // Chronological Latest Saved First
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      }
    });

  // Highlights search + book filter + color sub-filters
  const filteredHighlights = highlights
    .filter((h) => {
      // 1. Color filter
      const colorMatch = selectedHighlightColor === "all" || h.color === selectedHighlightColor;
      if (!colorMatch) return false;

      // 2. Book Filter Match
      if (selectedBookFilter !== "All" && h.book !== selectedBookFilter) return false;

      // 3. Search query match
      const query = searchTerm.toLowerCase();
      if (!query) return true;

      const bookMatch = h.book.toLowerCase().includes(query);
      const previewMatch = h.passagePreview.toLowerCase().includes(query);
      return bookMatch || previewMatch;
    })
    .sort((a, b) => {
      if (sortBy === "canonical") {
        const idxA = BIBLE_BOOKS.findIndex((opt) => opt.name === a.book);
        const idxB = BIBLE_BOOKS.findIndex((opt) => opt.name === b.book);
        if (idxA !== idxB) return idxA - idxB;
        if (a.chapter !== b.chapter) return a.chapter - b.chapter;
        return (a.verse || 0) - (b.verse || 0);
      } else {
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      }
    });

  const startEditing = (bookmark: StudyBookmark) => {
    setEditingId(bookmark.id);
    setEditNoteText(bookmark.note || "");
    setEditTags(bookmark.tags || []);
    setTagInput("");
  };

  const saveEdit = (id: string) => {
    onUpdateBookmarkNote(id, editNoteText.trim(), editTags);
    setEditingId(null);
  };

  // Markdown Export Tool (Idea 5)
  const handleExportMarkdown = () => {
    let md = `# Scriptural Study Notebook & reflections Journal\n`;
    md += `*Generated on ${new Date().toLocaleDateString([], { month: "long", day: "numeric", year: "numeric" })}*\n\n`;
    md += `This study log preserves your custom highlights, bookmarks, and chronological reflections from the Bible study workbook.\n\n`;
    md += `\n---\n\n`;

    md += `## 📚 MY STUDY REFLECTIONS & NOTES (${bookmarks.length})\n\n`;
    if (bookmarks.length === 0) {
      md += `*No reflections documented yet. Add commentary nodes inside the application to preserve your studies.*\n\n`;
    } else {
      // Canonical sorting for clean export structures
      const sortedExport = [...bookmarks].sort((a, b) => {
        const idxA = BIBLE_BOOKS.findIndex((opt) => opt.name === a.book);
        const idxB = BIBLE_BOOKS.findIndex((opt) => opt.name === b.book);
        if (idxA !== idxB) return idxA - idxB;
        if (a.chapter !== b.chapter) return a.chapter - b.chapter;
        return (a.verse || 0) - (b.verse || 0);
      });

      sortedExport.forEach((b, idx) => {
        md += `### ${idx + 1}. **${b.book} Chapter ${b.chapter}${b.verse ? `:${b.verse}` : ""}**\n`;
        md += `*Saved: ${new Date(b.timestamp).toLocaleDateString([], { dateStyle: "medium" })}*\n`;
        if (b.tags && b.tags.length > 0) {
          md += `*Tags: ${b.tags.map((t) => `\`#${t}\``).join(", ")}*\n`;
        }
        md += `\n> "${b.passagePreview}"\n\n`;
        md += `**My Wisdom Note / Commentary:**\n${b.note || "*No reflections added yet. Double-click the reflection card to write notes.*"}\n\n`;
        md += `---\n\n`;
      });
    }

    md += `\n## 🖍️ VERSE HIGH-LIGHTS COLLECTION (${highlights.length})\n\n`;
    if (highlights.length === 0) {
      md += `*No highlights documented yet.*\n\n`;
    } else {
      const sortedHExport = [...highlights].sort((a, b) => {
        const idxA = BIBLE_BOOKS.findIndex((opt) => opt.name === a.book);
        const idxB = BIBLE_BOOKS.findIndex((opt) => opt.name === b.book);
        if (idxA !== idxB) return idxA - idxB;
        if (a.chapter !== b.chapter) return a.chapter - b.chapter;
        return a.verse - b.verse;
      });

      const colorEmpathies: Record<string, string> = {
        yellow: "💛 Yellow",
        green: "💚 Green",
        blue: "💙 Blue",
        pink: "💖 Pink",
        purple: "💜 Purple"
      };

      const groupedByColor: Record<string, typeof highlights> = {};
      sortedHExport.forEach((h) => {
        if (!groupedByColor[h.color]) groupedByColor[h.color] = [];
        groupedByColor[h.color].push(h);
      });

      Object.keys(groupedByColor).forEach((colorCode) => {
        md += `### ${colorEmpathies[colorCode] || colorCode.toUpperCase()} CATEGORY\n\n`;
        groupedByColor[colorCode].forEach((h) => {
          md += `- **${h.book} ${h.chapter}:${h.verse}** — "${h.passagePreview}" \n`;
        });
        md += `\n`;
      });
    }

    // Trigger local blob file download
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `scriptural_study_journal_${new Date().toISOString().split("T")[0]}.md`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto px-4 md:px-0 pb-10">
      
      {/* Search Header Banner */}
      <div className="bg-[#16171a] border border-[#2d2e32] rounded-2xl p-6 shadow-sm flex flex-col md:flex-row gap-5 justify-between items-stretch md:items-center">
        <div className="space-y-1 text-center md:text-left">
          <h3 className="font-serif text-xl font-medium text-white flex items-center justify-center md:justify-start gap-2">
            Study Notebook & Journal
          </h3>
          <p className="font-sans text-xs text-slate-400 font-light max-w-lg">
            Keep track of bookmarks, personal notes, custom category tags, and color-coded Scripture highlights. Export your study notes to offline markdown files.
          </p>
        </div>
        
        {/* Export Backup Trigger */}
        <button
          onClick={handleExportMarkdown}
          className="flex items-center justify-center gap-1.5 self-center md:self-auto bg-amber-500/10 border border-amber-500/25 hover:bg-amber-500/20 text-amber-500 text-xs font-bold px-4 py-2.5 rounded-xl cursor-pointer transition duration-150 shadow-sm shrink-0"
          title="Backup and Download Study Notebook in Markdown (.md) format"
        >
          <Download className="w-4 h-4" /> Export MD Notebook
        </button>
      </div>

      {/* FILTER & SORT TOOLBAR (Idea 5) */}
      <div className="bg-[#16171a]/50 p-4 border border-[#2d2e32] rounded-2xl flex flex-col sm:flex-row flex-wrap gap-4 items-stretch sm:items-center justify-between">
        
        {/* Book filter list */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="space-y-1">
            <label className="text-[10px] font-mono font-bold uppercase text-slate-450 text-slate-500 block">Filter Book</label>
            <select
              value={selectedBookFilter}
              onChange={(e) => setSelectedBookFilter(e.target.value)}
              className="px-3 py-1.5 text-xs rounded-lg border border-[#2d2e32] bg-[#0c0c0d] font-sans text-slate-350 text-slate-200 outline-none cursor-pointer focus:ring-1 focus:ring-amber-550 focus:ring-amber-500 min-w-[130px]"
            >
              <option value="All">All Books ({allUniqueBooksInNotebook.length})</option>
              {allUniqueBooksInNotebook.map((bk) => (
                <option key={bk} value={bk}>{bk}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-mono font-bold uppercase text-slate-450 text-slate-500 block">Sort System</label>
            <div className="flex bg-[#0c0c0d] p-0.5 rounded-lg border border-[#2d2e32]">
              <button
                onClick={() => setSortBy("latest")}
                className={`px-3 py-1 text-[11px] font-sans font-medium transition cursor-pointer rounded-md ${
                  sortBy === "latest"
                    ? "bg-[#1a1b1e] text-white shadow"
                    : "text-slate-450 text-slate-400 hover:text-slate-200"
                }`}
              >
                Latest First
              </button>
              <button
                onClick={() => setSortBy("canonical")}
                className={`px-3 py-1 text-[11px] font-sans font-medium transition cursor-pointer rounded-md ${
                  sortBy === "canonical"
                    ? "bg-[#1a1b1e] text-white shadow"
                    : "text-slate-450 text-slate-400 hover:text-slate-200"
                }`}
              >
                Canonical Order
              </button>
            </div>
          </div>
        </div>

        {/* Local Search Input styled cleanly */}
        <div className="space-y-1 sm:max-w-xs w-full">
          <label className="text-[10px] font-mono font-bold uppercase text-slate-450 text-slate-500 block">Keyword Search</label>
          <div className="relative flex items-center">
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder={subTab === "bookmarks" ? "Search commentary text..." : "Search highlighted keywords..."}
              className="w-full pl-9 pr-4 py-1.5 text-xs rounded-lg bg-[#0c0c0d] border border-[#2d2e32] text-slate-200 outline-none focus:ring-1 focus:ring-amber-500/60 font-sans"
            />
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 pointer-events-none" />
          </div>
        </div>

      </div>

      {/* SUB TABS SELECTION BAR */}
      <div className="flex border-b border-[#2d2e32] gap-6 pb-px">
        <button
          onClick={() => {
            setSubTab("bookmarks");
            setSearchTerm("");
          }}
          className={`pb-3 text-xs sm:text-sm font-sans font-semibold border-b-2 transition relative cursor-pointer ${
            subTab === "bookmarks"
              ? "border-amber-500 text-white"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <Bookmark className="w-3.5 h-3.5" />
            <span>Reflections & Bookmarks ({bookmarks.length})</span>
          </div>
        </button>
        
        <button
          onClick={() => {
            setSubTab("highlights");
            setSearchTerm("");
          }}
          className={`pb-3 text-xs sm:text-sm font-sans font-semibold border-b-2 transition relative cursor-pointer ${
            subTab === "highlights"
              ? "border-amber-500 text-white"
              : "border-transparent text-slate-400 hover:text-slate-200"
          }`}
        >
          <div className="flex items-center gap-2">
            <Highlighter className="w-3.5 h-3.5 text-amber-550" />
            <span>My Highlights ({highlights.length})</span>
          </div>
        </button>
      </div>

      {/* VIEWPORT 1: BOOKMARKS & REFLECTIONS */}
      {subTab === "bookmarks" && (
        <>
          {filteredBookmarks.length === 0 ? (
            <div className="bg-[#16171a] border border-[#2d2e32] rounded-2xl p-16 text-center text-slate-500 space-y-3 shadow-sm">
              <Bookmark className="w-12 h-12 stroke-1 text-slate-600 mx-auto animate-pulse" />
              <p className="font-sans text-sm font-semibold text-slate-300">No bookmarks or reflections match parameters</p>
              <p className="font-sans text-xs text-slate-400 max-w-sm mx-auto font-light">
                {bookmarks.length === 0 
                  ? "Click the bookmark icon on any verse inside the Bible Reader to save context nodes and add your personal reflections."
                  : "Try clearing search keywords or selecting 'All Books' in the filter options above."}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-in">
              {filteredBookmarks.map((bookmark) => (
                <div
                  key={bookmark.id}
                  className="bg-[#16171a] border border-[#2d2e32] rounded-2xl shadow-sm p-5 space-y-4 hover:border-amber-500/30 transition flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    {/* Header info */}
                    <div className="flex justify-between items-baseline">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onLoadChapter(bookmark.book, bookmark.chapter)}
                          className="font-serif text-base font-bold text-[#f1f5f9] hover:text-amber-500 hover:underline cursor-pointer"
                        >
                          {bookmark.book} {bookmark.chapter}
                          {bookmark.verse ? `:${bookmark.verse}` : ""}
                        </button>
                        <span className="text-[10px] font-sans text-slate-500 font-light hidden sm:inline">
                          • {new Date(bookmark.timestamp).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                        </span>
                      </div>
                      <button
                        onClick={() => onDeleteBookmark(bookmark.id)}
                        className="p-1 rounded text-slate-550 text-slate-500 hover:text-red-400 hover:bg-[#1a1b1e] transition cursor-pointer"
                        title="Delete bookmark"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Scripture Quote Box */}
                    <div className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-xl font-serif text-xs text-slate-300 italic leading-relaxed relative">
                      "{bookmark.passagePreview}"
                    </div>

                    {/* Editable note area */}
                    <div className="space-y-2">
                      <span className="text-[9px] font-bold text-slate-500 uppercase tracking-widest block font-sans">
                         My Commentary
                      </span>
                      {editingId === bookmark.id ? (
                        <div className="space-y-3">
                          <textarea
                            value={editNoteText}
                            onChange={(e) => setEditNoteText(e.target.value)}
                            placeholder="Add your reflections, what you learned, wisdom or prayers..."
                            rows={3}
                            className="w-full p-2 text-xs bg-[#0c0c0d] border border-[#2d2e32] text-slate-200 rounded-lg outline-none focus:ring-1 focus:ring-amber-500/60 font-sans font-light"
                          />

                          {/* Dynamic Custom Tags Input (Idea 5) */}
                          <div className="space-y-1.5">
                            <span className="text-[9px] font-bold text-slate-550 uppercase tracking-wider block font-mono text-slate-500">
                              Notebook Category Tags
                            </span>
                            <div className="flex flex-wrap gap-1 mb-1.5">
                              {editTags.map((tag, tIdx) => (
                                <span
                                  key={tIdx}
                                  className="px-2 py-0.5 bg-amber-500/10 text-amber-500 border border-amber-500/20 text-[9px] font-bold font-sans rounded-md flex items-center gap-1 cursor-pointer hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20 transition"
                                  onClick={() => setEditTags(editTags.filter((_, idx) => idx !== tIdx))}
                                  title="Click to remove tag"
                                >
                                  #{tag} <span className="text-[9px] font-light">×</span>
                                </span>
                              ))}
                              {editTags.length === 0 && (
                                <span className="text-[10px] text-slate-500 italic font-sans">No tags added yet. Enter custom tags below...</span>
                              )}
                            </div>
                            <div className="flex gap-1.5">
                              <input
                                type="text"
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyDown={(e) => {
                                  if (e.key === "Enter") {
                                    e.preventDefault();
                                    const newTag = tagInput.trim().replace(/^#/, "");
                                    if (newTag && !editTags.includes(newTag)) {
                                      setEditTags([...editTags, newTag]);
                                    }
                                    setTagInput("");
                                  }
                                }}
                                placeholder="Type tag (e.g. wisdom, prayer) and press Enter"
                                className="flex-1 px-2.5 py-1 text-[11px] bg-[#0c0c0d] border border-[#2d2e32] text-slate-200 rounded outline-none focus:ring-1 focus:ring-amber-550 focus:ring-amber-500 font-sans font-light"
                              />
                              <button
                                type="button"
                                onClick={() => {
                                  const newTag = tagInput.trim().replace(/^#/, "");
                                  if (newTag && !editTags.includes(newTag)) {
                                    setEditTags([...editTags, newTag]);
                                  }
                                  setTagInput("");
                                }}
                                className="px-2.5 py-1 text-[10px] font-bold bg-[#1a1b1e] hover:bg-[#2d2e32] border border-[#2d2e32] text-slate-350 hover:text-white rounded font-sans cursor-pointer transition"
                              >
                                + Add
                              </button>
                            </div>
                          </div>

                          <div className="flex gap-1.5 justify-end pt-2 border-t border-[#2d2e32]/35">
                            <button
                              onClick={() => setEditingId(null)}
                              className="px-2.5 py-1 text-[10px] font-semibold text-slate-400 hover:bg-[#1a1b1e] rounded-md font-sans cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              onClick={() => saveEdit(bookmark.id)}
                              className="px-2.5 py-1 text-[10px] font-semibold bg-[#0c0c0d] border border-[#2d2e32] hover:bg-[#1a1b1e] hover:text-amber-500 text-slate-200 rounded-md font-sans cursor-pointer"
                            >
                              Save Notebook
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div
                          onClick={() => startEditing(bookmark)}
                          className="p-3 bg-[#0c0c0d] rounded-xl max-h-[140px] overflow-y-auto cursor-pointer hover:bg-[#0c0c0d]/90 border border-transparent hover:border-[#2d2e32] transition"
                          title="Click bookmark card to edit reflections & categories"
                        >
                          {bookmark.note ? (
                            <p className="font-sans text-xs text-slate-300 leading-relaxed font-light">
                              {bookmark.note}
                            </p>
                          ) : (
                            <p className="font-sans text-xs text-slate-500 italic">
                              Click card to jot down learnings, contextual summaries, custom tags, or personal reflections...
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Bottom tag row rendering */}
                  <div className="flex flex-wrap gap-1.5 pt-3 border-t border-[#2d2e32]/40 font-sans text-[10px]">
                    {bookmark.tags && bookmark.tags.length > 0 ? (
                      bookmark.tags.map((tagS, sIdx) => (
                        <span
                          key={sIdx}
                          onClick={() => setSearchTerm(tagS)}
                          className="px-2 py-0.5 bg-[#1a1b1e] hover:bg-amber-500/10 hover:text-amber-500 hover:border-amber-500/25 rounded text-slate-400 font-medium border border-[#2d2e32] transition cursor-pointer flex items-center gap-1"
                          title={`Click tag to filter matching entries`}
                        >
                          <Tag className="w-2.5 h-2.5 text-amber-500 animate-spin-slow" />
                          {tagS}
                        </span>
                      ))
                    ) : (
                      <span 
                        onClick={() => startEditing(bookmark)}
                        className="text-[9.5px] text-slate-500 italic cursor-pointer hover:text-slate-350 hover:underline flex items-center gap-1"
                      >
                        + Add categorized tags
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {/* VIEWPORT 2: MY COLOR HIGHLIGHTS SECTION */}
      {subTab === "highlights" && (
        <div className="space-y-6 animate-fade-in">
          
          {/* Highlight Color Filter Pills */}
          <div className="flex items-center gap-1.5 p-1 bg-[#16171a] rounded-xl border border-[#2d2e32] w-full overflow-x-auto scrollbar-none whitespace-nowrap">
            {HIGHLIGHT_COLOR_OPTS.map((col) => {
              const isActive = selectedHighlightColor === col.code;
              return (
                <button
                  key={col.code}
                  onClick={() => setSelectedHighlightColor(col.code)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-sans font-medium transition cursor-pointer shrink-0 flex items-center gap-1.5 whitespace-nowrap ${
                    isActive
                      ? "bg-[#0c0c0d] text-white border border-[#2d2e32]"
                      : "text-slate-450 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${col.dot}`}></span>
                  <span>{col.name}</span>
                </button>
              );
            })}
          </div>

          {filteredHighlights.length === 0 ? (
            <div className="bg-[#16171a] border border-[#2d2e32] rounded-2xl p-16 text-center text-slate-500 space-y-3 shadow-sm">
              <Highlighter className="w-12 h-12 stroke-1 text-slate-600 mx-auto animate-pulse" />
              <p className="font-sans text-sm font-semibold text-slate-300">No highlights matched parameters</p>
              <p className="font-sans text-xs text-slate-400 max-w-sm mx-auto font-light">
                {selectedHighlightColor === "all" 
                  ? "Select any verse inside the Bible Reader and tap a color to apply customizable, elegant highlighter overlays."
                  : `You don't have any verse highlighted in '${selectedHighlightColor}' within your selections. Filter other colors above.`}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filteredHighlights.map((highlight) => {
                const classMeta = HIGHLIGHT_CLASSES[highlight.color] || {
                  bg: "bg-amber-500/5",
                  text: "text-slate-200",
                  border: "border-amber-500/20",
                  dot: "bg-amber-400",
                  label: "Yellow"
                };

                return (
                  <div
                    key={highlight.id}
                    className={`border rounded-2xl p-5 space-y-3 transition flex flex-col justify-between ${classMeta.bg} ${classMeta.border}`}
                  >
                    <div className="space-y-3">
                      {/* Highlight metadata header */}
                      <div className="flex justify-between items-center">
                        <div className="flex items-center gap-2">
                          <span className={`w-2 h-2 rounded-full ${classMeta.dot}`} />
                          <button
                            onClick={() => onLoadChapter(highlight.book, highlight.chapter)}
                            className="font-serif text-sm sm:text-base font-bold text-white hover:text-amber-500 hover:underline cursor-pointer"
                          >
                            {highlight.book} {highlight.chapter}:{highlight.verse}
                          </button>
                        </div>
                        
                        {/* Remove Highlight */}
                        <button
                          onClick={() => onToggleHighlight({
                            book: highlight.book,
                            chapter: highlight.chapter,
                            verse: highlight.verse,
                            passagePreview: highlight.passagePreview,
                            color: highlight.color,
                            remove: true
                          })}
                          className="p-1 px-1.5 rounded-lg text-[10px] sm:text-xs text-slate-400 hover:text-red-400 hover:bg-[#1a1b1e] transition cursor-pointer flex items-center gap-1"
                          title="Remove Highlight"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Delete</span>
                        </button>
                      </div>

                      {/* Literal Highlight text quote */}
                      <blockquote className={`font-serif text-sm leading-relaxed p-3 rounded-xl bg-black/35 ${classMeta.text}`}>
                        "{highlight.passagePreview}"
                      </blockquote>
                    </div>

                    {/* Action navigation back to source */}
                    <div className="flex items-center justify-between pt-2 border-t border-[#2d2e32]/40">
                      <span className="text-[9.5px] font-mono text-slate-500">
                        {new Date(highlight.timestamp).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" })}
                      </span>
                      <button
                        onClick={() => onLoadChapter(highlight.book, highlight.chapter)}
                        className="text-[10px] sm:text-[11px] font-sans font-bold text-amber-500 hover:text-amber-400 hover:underline transition flex items-center gap-1 cursor-pointer"
                      >
                        <BookOpen className="w-3 h-3" /> Read Context Chapter
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
