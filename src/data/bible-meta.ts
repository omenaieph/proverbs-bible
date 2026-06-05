export interface BookMeta {
  name: string;
  chapters: number;
  testament: "Old" | "New";
  category: string;
}

export const BIBLE_BOOKS: BookMeta[] = [
  // --- OLD TESTAMENT ---
  // Pentateuch
  { name: "Genesis", chapters: 50, testament: "Old", category: "Pentateuch" },
  { name: "Exodus", chapters: 40, testament: "Old", category: "Pentateuch" },
  { name: "Leviticus", chapters: 27, testament: "Old", category: "Pentateuch" },
  { name: "Numbers", chapters: 36, testament: "Old", category: "Pentateuch" },
  { name: "Deuteronomy", chapters: 34, testament: "Old", category: "Pentateuch" },
  // Historical Books
  { name: "Joshua", chapters: 24, testament: "Old", category: "Historical Books" },
  { name: "Judges", chapters: 21, testament: "Old", category: "Historical Books" },
  { name: "Ruth", chapters: 4, testament: "Old", category: "Historical Books" },
  { name: "1 Samuel", chapters: 31, testament: "Old", category: "Historical Books" },
  { name: "2 Samuel", chapters: 24, testament: "Old", category: "Historical Books" },
  { name: "1 Kings", chapters: 22, testament: "Old", category: "Historical Books" },
  { name: "2 Kings", chapters: 25, testament: "Old", category: "Historical Books" },
  { name: "1 Chronicles", chapters: 29, testament: "Old", category: "Historical Books" },
  { name: "2 Chronicles", chapters: 36, testament: "Old", category: "Historical Books" },
  { name: "Ezra", chapters: 10, testament: "Old", category: "Historical Books" },
  { name: "Nehemiah", chapters: 13, testament: "Old", category: "Historical Books" },
  { name: "Esther", chapters: 10, testament: "Old", category: "Historical Books" },
  // Wisdom & Poetry
  { name: "Job", chapters: 42, testament: "Old", category: "Poetry & Wisdom" },
  { name: "Psalms", chapters: 150, testament: "Old", category: "Poetry & Wisdom" },
  { name: "Proverbs", chapters: 31, testament: "Old", category: "Poetry & Wisdom" },
  { name: "Ecclesiastes", chapters: 12, testament: "Old", category: "Poetry & Wisdom" },
  { name: "Song of Solomon", chapters: 8, testament: "Old", category: "Poetry & Wisdom" },
  // Major Prophets
  { name: "Isaiah", chapters: 66, testament: "Old", category: "Major Prophets" },
  { name: "Jeremiah", chapters: 52, testament: "Old", category: "Major Prophets" },
  { name: "Lamentations", chapters: 5, testament: "Old", category: "Major Prophets" },
  { name: "Ezekiel", chapters: 48, testament: "Old", category: "Major Prophets" },
  { name: "Daniel", chapters: 12, testament: "Old", category: "Major Prophets" },
  // Minor Prophets
  { name: "Hosea", chapters: 14, testament: "Old", category: "Minor Prophets" },
  { name: "Joel", chapters: 3, testament: "Old", category: "Minor Prophets" },
  { name: "Amos", chapters: 9, testament: "Old", category: "Minor Prophets" },
  { name: "Obadiah", chapters: 1, testament: "Old", category: "Minor Prophets" },
  { name: "Jonah", chapters: 4, testament: "Old", category: "Minor Prophets" },
  { name: "Micah", chapters: 7, testament: "Old", category: "Minor Prophets" },
  { name: "Nahum", chapters: 3, testament: "Old", category: "Minor Prophets" },
  { name: "Habakkuk", chapters: 3, testament: "Old", category: "Minor Prophets" },
  { name: "Zephaniah", chapters: 3, testament: "Old", category: "Minor Prophets" },
  { name: "Haggai", chapters: 2, testament: "Old", category: "Minor Prophets" },
  { name: "Zechariah", chapters: 14, testament: "Old", category: "Minor Prophets" },
  { name: "Malachi", chapters: 4, testament: "Old", category: "Minor Prophets" },

  // --- NEW TESTAMENT ---
  // Gospels
  { name: "Matthew", chapters: 28, testament: "New", category: "Gospels" },
  { name: "Mark", chapters: 16, testament: "New", category: "Gospels" },
  { name: "Luke", chapters: 24, testament: "New", category: "Gospels" },
  { name: "John", chapters: 21, testament: "New", category: "Gospels" },
  // Acts
  { name: "Acts", chapters: 28, testament: "New", category: "History (Acts)" },
  // Epistles & Letters
  { name: "Romans", chapters: 16, testament: "New", category: "Epistles" },
  { name: "1 Corinthians", chapters: 16, testament: "New", category: "Epistles" },
  { name: "2 Corinthians", chapters: 13, testament: "New", category: "Epistles" },
  { name: "Galatians", chapters: 6, testament: "New", category: "Epistles" },
  { name: "Ephesians", chapters: 6, testament: "New", category: "Epistles" },
  { name: "Philippians", chapters: 4, testament: "New", category: "Epistles" },
  { name: "Colossians", chapters: 4, testament: "New", category: "Epistles" },
  { name: "1 Thessalonians", chapters: 5, testament: "New", category: "Epistles" },
  { name: "2 Thessalonians", chapters: 3, testament: "New", category: "Epistles" },
  { name: "1 Timothy", chapters: 6, testament: "New", category: "Epistles" },
  { name: "2 Timothy", chapters: 4, testament: "New", category: "Epistles" },
  { name: "Titus", chapters: 3, testament: "New", category: "Epistles" },
  { name: "Philemon", chapters: 1, testament: "New", category: "Epistles" },
  { name: "Hebrews", chapters: 13, testament: "New", category: "Epistles" },
  { name: "James", chapters: 5, testament: "New", category: "Epistles" },
  { name: "1 Peter", chapters: 5, testament: "New", category: "Epistles" },
  { name: "2 Peter", chapters: 3, testament: "New", category: "Epistles" },
  { name: "1 John", chapters: 5, testament: "New", category: "Epistles" },
  { name: "2 John", chapters: 1, testament: "New", category: "Epistles" },
  { name: "3 John", chapters: 1, testament: "New", category: "Epistles" },
  { name: "Jude", chapters: 1, testament: "New", category: "Epistles" },
  // Prophecy
  { name: "Revelation", chapters: 22, testament: "New", category: "Prophecy" }
];

export const CATEGORIES = [
  "Pentateuch",
  "Historical Books",
  "Poetry & Wisdom",
  "Major Prophets",
  "Minor Prophets",
  "Gospels",
  "History (Acts)",
  "Epistles",
  "Prophecy"
];

// Offline fallback scriptures to prevent latency during cold starts
export const FALLBACK_CHAPTERS: { [key: string]: { [chap: number]: string[] } } = {
  "Genesis": {
    1: [
      "In the beginning God created the heaven and the earth.",
      "And the earth was without form, and void; and darkness was upon the face of the deep. And the Spirit of God moved upon the face of the waters.",
      "And God said, Let there be light: and there was light.",
      "And God saw the light, that it was good: and God divided the light from the darkness.",
      "And God called the light Day, and the darkness he called Night. And the evening and the morning were the first day."
    ]
  },
  "Psalms": {
    23: [
      "The Lord is my shepherd; I shall not want.",
      "He maketh me to lie down in green pastures: he leadeth me beside the still waters.",
      "He restoreth my soul: he leadeth me in the paths of righteousness for his name's sake.",
      "Yea, though I walk through the valley of the shadow of death, I will fear no evil: for thou art with me; thy rod and thy staff they comfort me.",
      "Thou preparest a table before me in the presence of mine enemies: thou anointest my head with oil; my cup runneth over.",
      "Surely goodness and mercy shall follow me all the days of my life: and I will dwell in the house of the Lord for ever."
    ]
  },
  "John": {
    1: [
      "In the beginning was the Word, and the Word was with God, and the Word was God.",
      "The same was in the beginning with God.",
      "All things were made by him; and without him was not any thing made that was made.",
      "In him was life; and the life was the light of men.",
      "And the light shineth in darkness; and the darkness comprehended it not."
    ]
  }
};
