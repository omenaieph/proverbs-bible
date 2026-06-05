export interface Verse {
  book: string;
  chapter: number;
  verse: number;
  text: string;
}

export interface ChapterData {
  book: string;
  chapter: number;
  verses: Verse[];
  overview?: string;
  historicalContext?: string;
  keyThemes?: string[];
}

export interface ScriptureBreakdown {
  passage: string;
  wisdomText: string;
  purposeText: string;
  originalLanguages?: {
    word: string;
    transliteration: string;
    meaning: string;
    insight: string;
  }[];
  storyOutcome: {
    resolution: string;
    whereItLed: string;
    contextLink: string;
  };
  relatedPassages: {
    passage: string;
    explanation: string;
    storyContext: string;
  }[];
}

export interface DailyTopic {
  id: string;
  title: string;
  description: string;
  teaching: string;
  storyInAction: {
    title: string;
    narrative: string;
    versesCovered: string;
  };
  verses: {
    passage: string;
    text: string;
    insight: string;
  }[];
  actionableWisdom: string[];
}

export interface ReadingProgress {
  completedChapters: { [bookName: string]: number[] }; // book name to chapter numbers array
  streak: number;
  lastReadDate: string | null;
  historyLog: {
    id: string;
    timestamp: string;
    book: string;
    chapter: number;
    notes?: string;
  }[];
}

export interface StudyBookmark {
  id: string;
  book: string;
  chapter: number;
  verse?: number;
  passagePreview: string;
  timestamp: string;
  note?: string;
  tags?: string[];
}

export interface VerseHighlight {
  id: string;
  book: string;
  chapter: number;
  verse: number;
  passagePreview: string;
  color: string; // 'yellow' | 'green' | 'blue' | 'pink' | 'purple'
  timestamp: string;
}

