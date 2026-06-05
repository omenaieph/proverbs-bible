import express from "express";
import path from "path";
import dotenv from "dotenv";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Google GenAI on server-side only
const geminiApiKey = process.env.GEMINI_API_KEY;
let ai: GoogleGenAI | null = null;

if (geminiApiKey && geminiApiKey !== "MY_GEMINI_API_KEY") {
  try {
    ai = new GoogleGenAI({
      apiKey: geminiApiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        }
      }
    });
    console.log("Google GenAI initialized successfully on server-side.");
  } catch (error) {
    console.error("Error initializing Google GenAI:", error);
  }
} else {
  console.log("Running server study engine with offline/fallback local capability.");
}

// Robust content generator helper that implements exponential backoff retry and falls back to alternate models
async function generateContentWithRetry(params: {
  model: string;
  contents: any;
  config?: any;
}, retries = 3, initialDelay = 1000): Promise<any> {
  if (!ai) {
    throw new Error("Gemini AI client is not initialized.");
  }

  let currentDelay = initialDelay;
  let lastError: any = null;
  
  // List of fallback models to swap to in case the primary one is rate limited or unavailable
  const alternativeModels = ["gemini-3.5-flash", "gemini-flash-latest"];
  let modelToUse = params.model;
  let modelIndex = 0;

  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    try {
      console.log(`[Gemini API] Requesting ${modelToUse} (Attempt ${attempt}/${retries + 1})...`);
      const response = await ai.models.generateContent({
        ...params,
        model: modelToUse
      });
      return response;
    } catch (error: any) {
      lastError = error;
      const errorString = String(error?.message || error);
      console.error(`[Gemini API] Attempt ${attempt} failed with error:`, errorString);

      // Check if this error is an absolute, non-transient daily quota limit exhaustion
      const isQuotaExceeded = errorString.toLowerCase().includes("quota exceeded") ||
                              errorString.toLowerCase().includes("exceeded your current quota") ||
                              errorString.toLowerCase().includes("generaterequestsperday") ||
                              errorString.includes("RESOURCE_EXHAUSTED");

      const isTransient = !isQuotaExceeded && (
                          errorString.includes("503") || 
                          errorString.includes("429") || 
                          errorString.includes("UNAVAILABLE") || 
                          errorString.includes("high demand") || 
                          errorString.includes("temporary") ||
                          errorString.includes("ResourceExhausted")
      );

      // If daily quota or permanent error is matched, skip retry and fall back immediately
      if (isQuotaExceeded) {
        console.log(`[Gemini API] Permanent quota limit hit for ${modelToUse}. Skipping delays and advancing to next model/fallback.`);
        if (modelIndex < alternativeModels.length) {
          const nextModel = alternativeModels[modelIndex];
          console.log(`[Gemini API] Switching immediately to fallback model: ${nextModel}`);
          modelToUse = nextModel;
          modelIndex++;
          currentDelay = initialDelay;
          attempt = 0; // restarts inner iteration with index 1
          continue;
        } else {
          break; // fail fast and trigger route-level offline mock fallback
        }
      }

      if (isTransient && attempt <= retries) {
        console.log(`[Gemini API] Transient error detected. Retrying in ${currentDelay}ms...`);
        await new Promise((resolve) => setTimeout(resolve, currentDelay));
        currentDelay *= 2; // Exponential backoff
        continue;
      }
      
      // If we are out of retries for the current model, but have other models to try, switch model
      if (modelIndex < alternativeModels.length) {
        const nextModel = alternativeModels[modelIndex];
        console.log(`[Gemini API] Primary model failed or rate limited/exhausted. Switching to fallback model: ${nextModel}`);
        modelToUse = nextModel;
        modelIndex++;
        currentDelay = initialDelay; // Reset delay for the new model
        attempt = 0; // Increment back to 1 on next loop pass
        continue;
      }

      break;
    }
  }

  throw lastError || new Error("Failed to generate content after retries and fallbacks.");
}

// Ensure the application name matches perfectly, handle potential trailing configurations

// Fallbacks for Bible Chapters when API is offline or key is missing
const fallbackChapterContent = (book: string, chapter: number): any => {
  return {
    book,
    chapter,
    verses: [
      { book, chapter, verse: 1, text: `This is verse 1 of ${book} Chapter ${chapter} (Local Study View).` },
      { book, chapter, verse: 2, text: `Let your heart be encouraged in study, for seeking wisdom brings understanding.` },
      { book, chapter, verse: 3, text: `Ask, and it will be given to you; seek, and you will find; knock, and it will be opened.` },
      { book, chapter, verse: 4, text: `Through diligent meditation, the scriptures hold keys to timeless truths concerning life and devotion.` },
      { book, chapter, verse: 5, text: `Keep this instruction close, and integrate it into your daily walk.` }
    ],
    overview: `This chapter in ${book} is filled with vital spiritual instructions. It acts as an anchor, helping students understand the progression of events and contextual details starting from historical developments to narrative conclusions.`,
    historicalContext: `Historically, the book of ${book} serves as a foundational component within its region of origin, outlining key events for ancient assemblies and guiding modern seekers towards righteousness.`,
    keyThemes: ["Diligence in Study", "Searching for Wisdom", "Spiritual Enrichment", "Sequential Growth"]
  };
};

const fallbackBreakdownContent = (passage: string): any => {
  return {
    passage,
    wisdomText: " diligence in biblical study allows a believer to identify core principles rather than simple stories. The deep significance of this passage lies in understanding the creator's intent and how he navigates human struggles.",
    purposeText: "To reorient our lives towards constructive action, prioritizing faith, character, and love in all our personal and communal transactions.",
    originalLanguages: [
      {
        word: "Dabar",
        transliteration: "da-bhar'",
        meaning: "Word, matter, or command",
        insight: "In Hebrew thought, a word is an active, dynamic force that produces a physical presence or effect, rather than just an abstract sound."
      },
      {
        word: "Agapao",
        transliteration: "ag-ap-ah'-o",
        meaning: "To love unconditionally",
        insight: "A deliberate choice to act in the best interest of another person, independent of emotional responses or personal benefit."
      }
    ],
    storyOutcome: {
      resolution: "This record highlights how obedience in small steps leads to systematic fulfillment of covenants across centuries.",
      whereItLed: "Immediately following this chapter, the narrative transitions to structural settlement and community order, planting seeds that eventually blossomed in the lineage of David and Jesus Christ.",
      contextLink: "This sets the stage for God's redemptive arc across both Old and New Testaments."
    },
    relatedPassages: [
      {
        passage: "Proverbs 3:5-6",
        explanation: "Highlights the central message of trust, warning against relying only on personal analytical skills.",
        storyContext: "Often quoted when Joshua was preparing to assume leadership after Moses, highlighting state-of-mind preparation."
      },
      {
        passage: "Philippians 4:6-7",
        explanation: "Translates the Old Testament concept of absolute resting in God to New Testament peace of mind.",
        storyContext: "Written from a Roman prison, showing that joy is independent of external circumstances."
      }
    ]
  };
};

const fallbackTopicContent = (topic: string): any => {
  return {
    id: topic.toLowerCase().replace(/\s+/g, "-"),
    title: topic.charAt(0).toUpperCase() + topic.slice(1),
    description: `A systematic study of how ${topic} impacts our relationship with the Lord and daily interactions.`,
    teaching: `The Bible teaches that addressing ${topic} starts with an honest self-evaluation under scripture. True alignment involves shifting fear to trust, pride to humility, and anxiety to secure resting. By understanding the biblical narrative, we find that ancient heroes battled identical feelings, receiving grace and structural restoration.`,
    storyInAction: {
      title: `Victory Over Challenges (The Legacy of Trust)`,
      narrative: `In times of distress, the story of David fleeing Saul or Joseph in Egypt serves as a classic narrative framework. Despite intense trials involving ${topic}, they held fast to their calling, resulting in a dramatic turnaround that saved kingdoms.`,
      versesCovered: `1 Samuel 18-24 & Genesis 39-45`
    },
    verses: [
      {
        passage: "Psalms 46:1",
        text: "God is our refuge and strength, a very present help in trouble.",
        insight: "Strength is not individual self-reliance, but a constant resource available from the divine shield."
      },
      {
        passage: "Romans 8:28",
        text: "And we know that all things work together for good to them that love God, to them who are the called according to his purpose.",
        insight: "Every fragment of struggle, even failures, are woven into a tapestry of purpose for those aligned."
      }
    ],
    actionableWisdom: [
      "Dedicate the first 5 minutes of your morning to silent, meditative prayer regarding your concerns.",
      "Write down the specific scriptures related to this category on sticky notes to keep visible.",
      "Practice deep breathing when feelings of overwhelm or pride surge, speaking these key promises aloud."
    ]
  };
};

// In-memory cache to store loaded Bible chapters for immediate subsequent access (<5ms)
const bibleChapterCache: Record<string, any> = {};

// Helper to fetch raw verses for public domain translations from high-performance public API
async function fetchRawVerses(book: string, chapter: number, version: string): Promise<any[]> {
  const versionMap: Record<string, string> = {
    "KJV": "kjv",
    "ASV": "asv",
    "WEB": "web",
    "BBE": "bbe"
  };
  const translationId = versionMap[version.toUpperCase()] || "kjv";
  const url = `https://bible-api.com/${encodeURIComponent(book)}+${chapter}?translation=${translationId}`;
  
  console.log(`[Bible API] Querying raw verses from: ${url}`);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to fetch scripture from Bible API. Status: ${response.status}`);
  }
  const data = await response.json();
  if (!data?.verses || data.verses.length === 0) {
    throw new Error("No verses found in Bible API response.");
  }
  
  return data.verses.map((v: any) => ({
    book: v.book_name || book,
    chapter: v.chapter || chapter,
    verse: v.verse,
    text: v.text.trim()
  }));
}

// Helper to generate precise proprietary translation verses (NKJV, NIV) on-the-fly for private, local use
async function fetchVersesFromAI(book: string, chapterNum: number, version: string): Promise<any[]> {
  if (!ai) {
    throw new Error("Generative AI backend is not active/configured.");
  }
  console.log(`[Gemini API] Requesting AI-generated exact translated verses for ${book} ${chapterNum} during private session (${version})`);
  
  const prompt = `You are a meticulous Bible translator and scripture database script. 
Please yield the exact, highly accurate, and verbatim chapter text of the Holy Bible: Book "${book}", Chapter ${chapterNum} in translated version "${version}".
Make sure to output the verbatim, standard, word-for-word accurate verses corresponding precisely with standard ${version} prints. Do not omit any verses, do not summarize, and do not truncate.

Output strictly valid JSON matching this schema:
{
  "verses": [
    { "verse": 1, "text": "verbatim verse 1 text..." },
    { "verse": 2, "text": "verbatim verse 2 text..." }
  ]
}`;

  const aiResponse = await generateContentWithRetry({
    model: "gemini-3.1-flash-lite",
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          verses: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                verse: { type: Type.INTEGER },
                text: { type: Type.STRING }
              },
              required: ["verse", "text"]
            }
          }
        },
        required: ["verses"]
      }
    }
  });

  if (aiResponse.text) {
    const parsed = JSON.parse(aiResponse.text.trim());
    if (parsed?.verses && parsed.verses.length > 0) {
      return parsed.verses.map((v: any) => ({
        book,
        chapter: chapterNum,
        verse: v.verse,
        text: v.text.trim()
      }));
    }
  }
  throw new Error(`AI text synthesis response did not return valid verses for ${version}.`);
}

// API: Load/Fetch Bible Chapter (Hybrid Free API & Low-Cost AI Metadata Model)
app.post("/api/bible/chapter", async (req, res) => {
  const { book, chapter, version = "KJV" } = req.body;
  if (!book || !chapter) {
    return res.status(400).json({ error: "Book name and chapter number are required." });
  }

  const chapterNum = Number(chapter);
  const targetVersion = version.toUpperCase();
  const cacheKey = `${book.toLowerCase()}_${chapterNum}_${targetVersion.toLowerCase()}`;

  // Check in-memory cache first for instant load
  if (bibleChapterCache[cacheKey]) {
    console.log(`[Bible API] Cache hit for ${book} ${chapterNum} (${targetVersion})`);
    return res.json(bibleChapterCache[cacheKey]);
  }

  let verses: any[] = [];
  let isProprietary = (targetVersion === "NKJV" || targetVersion === "NIV");

  // 1. Fetch raw scriptures using free public service or proprietary AI session generator
  try {
    if (isProprietary) {
      verses = await fetchVersesFromAI(book, chapterNum, targetVersion);
    } else {
      verses = await fetchRawVerses(book, chapterNum, targetVersion);
    }
  } catch (apiError) {
    console.warn(`[Bible API] Direct fetch failed for ${book} ${chapterNum} (${targetVersion}). Trying automated backup...`, apiError);
    
    // Attempt rescue with AI generate if the first choice was a failing public API
    if (!isProprietary && ai) {
      try {
        verses = await fetchVersesFromAI(book, chapterNum, targetVersion);
      } catch (rescueErr) {
        console.error("[Bible API] AI rescue fallback failed too:", rescueErr);
      }
    }

    // Default ultra-safe offline backup if everything else is exhausted
    if (verses.length === 0) {
      console.log("[Bible API] Hard fallback: rendering local KJV copy.");
      try {
        verses = await fetchRawVerses(book, chapterNum, "KJV");
      } catch (finalErr) {
        const localFallback = fallbackChapterContent(book, chapterNum);
        verses = localFallback.verses;
      }
    }
  }

  // 2. Fetch or mock the contextual commentary using Gemini 3.1 Flash Lite
  let overview = "";
  let historicalContext = "";
  let keyThemes: string[] = [];

  // Define fallback values in case Gemini is offline or daily quotas are completely exhausted
  const localFallbackMeta = fallbackChapterContent(book, chapterNum);
  overview = localFallbackMeta.overview;
  historicalContext = localFallbackMeta.historicalContext;
  keyThemes = localFallbackMeta.keyThemes;

  if (ai) {
    try {
      const prompt = `You are a world-class Bible scholar and theologian studying: Book "${book}", Chapter ${chapterNum}.
Please generate structural study commentary focusing on the following:
1. "overview": A paragraph-long cohesive overview (approx. 90-120 words) summarizing the primary narrative arc, events, and activities of this chapter.
2. "historicalContext": Rich historical context (approx. 90-120 words), including the timeframe, author, target audience, and authorship insights.
3. "keyThemes": An array of exactly 3 key theological and practical themes illustrated in this chapter.

Output strictly valid JSON matching this schema:
{
  "overview": "...",
  "historicalContext": "...",
  "keyThemes": ["theme1", "theme2", "theme3"]
}`;

      const aiResponse = await generateContentWithRetry({
        model: "gemini-3.1-flash-lite",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              overview: { type: Type.STRING },
              historicalContext: { type: Type.STRING },
              keyThemes: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              }
            },
            required: ["overview", "historicalContext", "keyThemes"]
          }
        }
      });

      if (aiResponse.text) {
        const resultMeta = JSON.parse(aiResponse.text.trim());
        overview = resultMeta.overview || overview;
        historicalContext = resultMeta.historicalContext || historicalContext;
        keyThemes = resultMeta.keyThemes || keyThemes;
      }
    } catch (aiError) {
      console.warn(`[Gemini API] Failed to generate chapter study insights. Merging real scriptures with localized fallbacks:`, aiError);
    }
  }

  // 3. Assemble and cache the response
  const responseData = {
    book,
    chapter: chapterNum,
    verses,
    overview,
    historicalContext,
    keyThemes
  };

  bibleChapterCache[cacheKey] = responseData;
  return res.json(responseData);
});

// API: Breakdown Selected Verse/Passage
app.post("/api/bible/breakdown", async (req, res) => {
  const { passage, verseText } = req.body;
  if (!passage) {
    return res.status(400).json({ error: "Passage descriptor is required." });
  }

  if (!ai) {
    return res.json(fallbackBreakdownContent(passage));
  }

  try {
    const prompt = `You are an expert Bible theologian. Analyse this passage: "${passage}" (Text if provided: "${verseText || ''}").
Do a deep analytical breakdown focusing on the following:
1. "wisdomText": The deep wisdom, guidance, and spiritual knowledge conveyed. What is the eternal lesson?
2. "purposeText": What is the active purpose of this message on our lives? (Actionable intent)
3. "originalLanguages": 2-3 key words in English alongside their original Hebrew or Greek words (e.g. transliteration, literal meaning, study insight).
4. "storyOutcome": Highlight the narrative flow:
   - "resolution": How the immediate conflict or situation resolved.
   - "whereItLed": Where this story ended or led in the wider biblical timeline (e.g. historical continuity, linkage to Christ).
   - "contextLink": High-level theological link between this outcome and overall scripture.
5. "relatedPassages": 2-3 direct cross-references. Provide their passage name, an explanation of why it is related, and the direct narrative context/story behind it.

Output strictly valid JSON matching the specified schema.`;

    const response = await generateContentWithRetry({
      model: "gemini-3.1-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            passage: { type: Type.STRING },
            wisdomText: { type: Type.STRING },
            purposeText: { type: Type.STRING },
            originalLanguages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  word: { type: Type.STRING },
                  transliteration: { type: Type.STRING },
                  meaning: { type: Type.STRING },
                  insight: { type: Type.STRING }
                },
                required: ["word", "transliteration", "meaning", "insight"]
              }
            },
            storyOutcome: {
              type: Type.OBJECT,
              properties: {
                resolution: { type: Type.STRING },
                whereItLed: { type: Type.STRING },
                contextLink: { type: Type.STRING }
              },
              required: ["resolution", "whereItLed", "contextLink"]
            },
            relatedPassages: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  passage: { type: Type.STRING },
                  explanation: { type: Type.STRING },
                  storyContext: { type: Type.STRING }
                },
                required: ["passage", "explanation", "storyContext"]
              }
            }
          },
          required: ["passage", "wisdomText", "purposeText", "originalLanguages", "storyOutcome", "relatedPassages"]
        }
      }
    });

    if (response.text) {
      const resultObj = JSON.parse(response.text.trim());
      return res.json(resultObj);
    } else {
      throw new Error("No response text returned from Gemini API.");
    }
  } catch (error) {
    console.error("Gemini Verse Breakdown Failed, returning fallback:", error);
    return res.json(fallbackBreakdownContent(passage));
  }
});

// API: Daily Thematic Topic study
app.post("/api/study/daily-topic", async (req, res) => {
  const { topic } = req.body;
  if (!topic) {
    return res.status(400).json({ error: "Topic is required." });
  }

  if (!ai) {
    return res.json(fallbackTopicContent(topic));
  }

  try {
    const prompt = `You are a Biblical mentor. Teach a beautiful, structured lesson on the biblical topic of "${topic}".
Your response must include:
1. "description": A simple, comforting overview of how this topic is defined in God's eyes.
2. "teaching": A comprehensive and profound teaching of biblical wisdom. Explain how scripture teaches us to address this in modern life with old covenant historical examples and new covenant grace.
3. "storyInAction": A detailed narrative highlighting a real character story in the Bible where this topic was center stage (e.g. Ruth on Love, Elijah on Anxiety, Job on doubt/suffering). Give details of the struggle, and the outcome. Specify "versesCovered".
4. "verses": 3 highly relevant cross-referenced Bible verses with verse text, scripture passage location, and an "insight" unpacking its specific wisdom.
5. "actionableWisdom": A list of 3-4 highly practical, simple things the user should practice in their daily walk to integrate this teaching.

Output strictly valid JSON matching the specified schema.`;

    const response = await generateContentWithRetry({
      model: "gemini-3.1-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            id: { type: Type.STRING },
            title: { type: Type.STRING },
            description: { type: Type.STRING },
            teaching: { type: Type.STRING },
            storyInAction: {
              type: Type.OBJECT,
              properties: {
                title: { type: Type.STRING },
                narrative: { type: Type.STRING },
                versesCovered: { type: Type.STRING }
              },
              required: ["title", "narrative", "versesCovered"]
            },
            verses: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  passage: { type: Type.STRING },
                  text: { type: Type.STRING },
                  insight: { type: Type.STRING }
                },
                required: ["passage", "text", "insight"]
              }
            },
            actionableWisdom: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            }
          },
          required: ["id", "title", "description", "teaching", "storyInAction", "verses", "actionableWisdom"]
        }
      }
    });

    if (response.text) {
      const resultObj = JSON.parse(response.text.trim());
      // Override/assign ID locally
      resultObj.id = topic.toLowerCase().replace(/\s+/g, "-");
      return res.json(resultObj);
    } else {
      throw new Error("No response text returned from Gemini API.");
    }
  } catch (error) {
    console.error("Gemini Topic Study Failed, returning fallback:", error);
    return res.json(fallbackTopicContent(topic));
  }
});

// API: Suggest sequential study dose based on progress
app.post("/api/study/daily-dose", async (req, res) => {
  const { currentBook = "Genesis", currentChapter = 1 } = req.body;

  if (!ai) {
    return res.json({
      book: currentBook,
      chapter: currentChapter,
      historicalTimelineDescription: `This portion of ${currentBook} represents the crucial foundation of God's direct interactions with humanity.`,
      theologicalDose: `Focus on how this section builds upon the previous developments and read each statement with anticipation of a consistent redemptive covenant structure.`
    });
  }

  try {
    const prompt = `The user is systematically reading the entire Bible chapter-by-chapter. They are currently focusing on "${currentBook}" Chapter ${currentChapter}.
Please compose:
1. "historicalTimelineDescription": A highly-engaging description of the physical timeline and where this chapter stands within the sequential progress from Genesis (Creation) down to Revelation (Eternity). Detail what has just occurred historically and what immediately follows.
2. "theologicalDose": A mini daily devotional context (150 words) outlining the high spiritual lesson of this chapter, teaching them what to capture specifically in their cover-to-cover reading of this sequence.

Output strictly valid JSON matching the specified schema.`;

    const response = await generateContentWithRetry({
      model: "gemini-3.1-flash-lite",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            book: { type: Type.STRING },
            chapter: { type: Type.INTEGER },
            historicalTimelineDescription: { type: Type.STRING },
            theologicalDose: { type: Type.STRING }
          },
          required: ["book", "chapter", "historicalTimelineDescription", "theologicalDose"]
        }
      }
    });

    if (response.text) {
      const resultObj = JSON.parse(response.text.trim());
      return res.json(resultObj);
    } else {
      throw new Error("No response text returned from Gemini API.");
    }
  } catch (error) {
    console.error("Gemini Daily Dose Failed, returning fallback:", error);
    return res.json({
      book: currentBook,
      chapter: currentChapter,
      historicalTimelineDescription: `This chapter represents a vital historical link within the narrative of ${currentBook}. Tracking its continuity establishes a clear chronological connection.`,
      theologicalDose: `Meditate on the consistent character of God in this chapter. Each event provides instructions, warnings, or keys that shape the wider redemptive covenant.`
    });
  }
});

// Setup Vite Dev Server / Static Assets
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
    console.log("Vite dev middleware mounted.");
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
    console.log("Production static mode enabled serving from:", distPath);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server is running beautifully on http://localhost:${PORT}`);
  });
}

startServer();
