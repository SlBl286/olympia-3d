import { Question, CNVData, OlympiaRoundType } from "@/features/questions/types";
import { searchYouTubeVideo, verifyYouTubeEmbeddable } from "./youtube";
import { extractYouTubeId, isValidImageUrl } from "./media";
import { getUnsplashImageForQuestion, searchImageForKeyword, searchStrictImageForKeyword } from "./unsplash";
import { getVerifiedMusicQuizQuestions } from "./vpop-music-database";
import { shuffleQuestionOptions, getKhoiDongTimeConfig } from "./utils";

export type AIProvider = "DEEPSEEK" | "GEMINI";

export type QuizVibe =
  | "OLYMPIA_PRO"
  | "TECH_OFFICE"
  | "GENZ_POP"
  | "PARTY_FUN"
  | "DEEP_EXPERT";

export interface QuizQualityReport {
  score: number;
  criticApplied: boolean;
  fixesCount: number;
  highlights: string[];
}

export interface OlympiaRoundCounts {
  khoiDong?: number;
  cnvRows?: number;
  tangToc?: number;
  veDich?: number;
  veDichPerPlayer?: number;
  veDichMinPlayers?: number;
  veDichMaxPlayers?: number;
}

/**
 * Resolve Về Đích question count from optional player range & per-player count.
 * - Default (no player bounds): 4 to 7 players
 * - Only min entered (e.g. 5): 5 to 8 players (min to min + 3)
 * - Both min & max entered (e.g. 5 to 9): 5 to 9 players
 */
export function resolveVeDichGenerationCount(olympiaCounts?: OlympiaRoundCounts): {
  minPlayers: number;
  maxPlayers: number;
  perPlayer: number;
  totalQuestions: number;
} {
  const perPlayer = Math.max(1, Math.floor(olympiaCounts?.veDichPerPlayer ?? 2));
  const rawMin = olympiaCounts?.veDichMinPlayers;
  const rawMax = olympiaCounts?.veDichMaxPlayers;

  let minPlayers = 4;
  let maxPlayers = 7;

  if (rawMin && rawMin > 0 && rawMax && rawMax > 0) {
    minPlayers = Math.max(1, Math.floor(rawMin));
    maxPlayers = Math.max(minPlayers, Math.floor(rawMax));
  } else if (rawMin && rawMin > 0) {
    minPlayers = Math.max(1, Math.floor(rawMin));
    maxPlayers = minPlayers + 3;
  } else if (rawMax && rawMax > 0) {
    maxPlayers = Math.max(1, Math.floor(rawMax));
    minPlayers = Math.min(4, maxPlayers);
  }

  const explicitTotal = olympiaCounts?.veDich;
  const totalQuestions =
    explicitTotal && explicitTotal > 0 ? Math.max(1, Math.floor(explicitTotal)) : maxPlayers * perPlayer;

  return { minPlayers, maxPlayers, perPlayer, totalQuestions };
}

export interface OlympiaRoundTopics {
  khoiDong?: string;
  vcnv?: string;
  tangToc?: string;
  veDich?: string;
}

export interface AIGenerateRequest {
  prompt?: string;
  userPrompt?: string;
  topic?: string;
  format?: "STANDARD" | "OLYMPIA";
  vibe?: QuizVibe;
  enableCritic?: boolean;
  questionCount?: number;
  olympiaCounts?: OlympiaRoundCounts;
  roundTopics?: OlympiaRoundTopics;
  difficulty?: "Dễ" | "Trung bình" | "Khó" | "Chuyên sâu";
  provider?: AIProvider;
  apiKey?: string;
  model?: string;
  excludeAnswers?: string[];
  excludeKeywords?: string[];
}

export interface AIGenerateResponse {
  success: boolean;
  format: "STANDARD" | "OLYMPIA";
  questions: Question[];
  cnvData?: CNVData;
  source: "DEEPSEEK_AI" | "GEMINI_AI" | "SMART_FALLBACK";
  message?: string;
  title?: string;
  topic?: string;
  difficulty?: string;
  qualityReport?: QuizQualityReport;
}

const VIBE_GUIDELINES: Record<QuizVibe, string> = {
  OLYMPIA_PRO: `PHONG CÁCH "CHUẨN OLYMPIA VTV3":
- Văn phong sắc sảo, nhịp nhanh như MC Đường Lên Đỉnh Olympia; kiến thức liên môn giàu bất ngờ (Khoa học, Lịch sử, Địa lý, Văn hóa, Nghệ thuật, Thể thao, Đời sống).
- Ưu tiên câu hỏi buộc người chơi suy luận 1-2 bước thay vì chỉ hỏi thuộc lòng khô khan.
- Giải thích ngắn gọn 1-2 câu mang lại cảm giác "À há!" thú vị.`,
  TECH_OFFICE: `PHONG CÁCH "ĐẤU TRÍ CÔNG SỞ & TECH":
- Đan xen thông minh giữa Công nghệ, AI, Kinh doanh, Thương hiệu nổi tiếng, Tâm lý học, Sản phẩm số và Kiến thức thời sự thú vị.
- Giọng văn thông minh, hiện đại, gần gũi dân văn phòng / dev / startup; có thể chèn câu hỏi ước lượng số liệu (RANGE) về công nghệ & kinh tế.`,
  GENZ_POP: `PHONG CÁCH "GEN Z & POP CULTURE":
- Khai thác sâu Âm nhạc (V-Pop, US-UK, K-Pop), Điện ảnh, Anime/Manga, Game, Văn hóa mạng lành mạnh và Kiến thức đời sống trẻ trung.
- Giọng dẫn dắt dí dỏm, bắt trend tự nhiên (KHÔNG lố bịch hay sáo rỗng); ưu tiên câu hỏi nhạc YouTube, đoán phim, sắp xếp timeline phát hành.`,
  PARTY_FUN: `PHONG CÁCH "ĐỐ VUI & ĐỐ MẸO CHƠI NHÓM":
- Tạo không khí bùng nổ khi chơi cùng bạn bè: câu hỏi "tưởng dễ mà gài bẫy", sự thật lạ lùng (fun facts), câu đố mẹo tư duy ngược, câu ước lượng RANGE gây bất ngờ.
- Giải thích hài hước, duyên dáng khiến cả phòng phải "ồ" lên khi mở đáp án.`,
  DEEP_EXPERT: `PHONG CÁCH "HỌC THUẬT CHUYÊN SÂU":
- Độ khó và chiều sâu cao dành cho cao thủ tri thức: khai thác chi tiết ít người biết, kết nối liên ngành, lịch sử khoa học, tư duy logic/quy luật hóc búa.
- Tuyệt đối loại bỏ câu hỏi quá cơ bản hay sáo rỗng; yêu cầu độ chính xác học thuật 100%.`,
};

const ANTI_BIAS_CRAFT_RULES = `CHUẨN KỸ THUẬT RA ĐỀ CAO CẤP (CHỐNG LỘ ĐÁP ÁN):
- Cân bằng độ dài 4 phương án (SINGLE/MULTIPLE): KHÔNG viết đáp án đúng dài hơn hoặc chi tiết hơn hẳn 3 đáp án nhiễu.
- Phương án nhiễu (distractors) phải CÙNG TRƯỜNG NGHĨA và hợp lý để đánh lừa nhẹ, KHÔNG dùng "Tất cả các đáp án trên" hay phương án vô lý cho có.
- Với TYPE_ANSWER: luôn kèm "acceptedAnswers" gồm các cách gọi phổ biến/viết tắt/không dấu hợp lệ.
- Với REORDER (sắp xếp): TUYỆT ĐỐI KHÔNG ghi kèm năm, mốc thời gian, số thứ tự hay số liệu đo lường vào trong từng mục của "options" / "correctOrder" (VD CẤM: "Chiến thắng Điện Biên Phủ (1954)", "1. Khởi nghĩa Hai Bà Trưng", "Sông Nile (6.650 km)"; PHẢI viết gọn chỉ tên sự kiện/đối tượng: "Chiến thắng Điện Biên Phủ", "Khởi nghĩa Hai Bà Trưng", "Sông Nile" và đưa năm/số liệu vào "explanation").
- Với RANGE: luôn kèm "rangeTiers" hợp lý (VD: 2-3 nấc sai số 0.8 / 0.6 / 0.4) để người chơi đoán gần vẫn có điểm kịch tính.
- Với explanation: viết ngắn gọn 1-2 câu kiểu "À há!" (nêu 1 chi tiết đắt giá ít người biết), không lặp lại nguyên văn câu hỏi.`;

/**
 * Strip accidental year/order/metric spoilers from REORDER items
 * (e.g. "Điện Biên Phủ (1954)" -> "Điện Biên Phủ", "1. Sự kiện A" -> "Sự kiện A")
 * while preserving items if stripping would create duplicates or empty strings.
 */
function stripReorderSpoilers(items: string[]): string[] {
  const cleaned = items.map((item) =>
    item
      .replace(/^\s*(?:#?\d+\s*[.):\-]\s*|Bước\s+\d+\s*[:.\-]\s*)/i, "")
      .replace(/\s*[\(\[]\s*(?:năm\s*|từ\s*|khoảng\s*|thế kỷ\s*|TK\s*)?\d[\d.,\s\-–]*(?:năm|km|m|kg|tấn|tỷ|triệu|%|°C|s)?\s*[\)\]]\s*$/i, "")
      .trim()
  );
  const allValid = cleaned.every((s) => s.length >= 2);
  const allUnique = new Set(cleaned.map((s) => s.toLowerCase())).size === cleaned.length;
  return allValid && allUnique ? cleaned : items;
}

/**
 * Guarantee identical point distribution for every player in Về Đích
 * regardless of per-player question count (e.g. 2/player -> [20, 30], 3/player -> [20, 20, 30]).
 */
function getVeDichSlotPoints(slotIdx: number, perPlayer: number): 20 | 30 {
  if (perPlayer <= 1) return 20;
  if (perPlayer === 2) return slotIdx % 2 === 0 ? 20 : 30;
  return slotIdx < Math.ceil(perPlayer / 2) ? 20 : 30;
}

const DEFAULT_DEEPSEEK_BASE_URL = "https://api.deepseek.com";
const DEFAULT_DEEPSEEK_MODEL = "deepseek-chat";
const DEFAULT_GEMINI_MODEL = "gemini-2.0-flash";

/**
 * Clean and parse JSON from AI response that might include Markdown code fences
 */
function cleanAndParseJSON<T>(text: string): T {
  let cleaned = text.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(/^```json\s*/, "").replace(/\s*```$/, "");
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "");
  }

  const firstBracket = cleaned.search(/[{\[]/);
  const lastBracket = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    cleaned = cleaned.slice(firstBracket, lastBracket + 1);
  }

  return JSON.parse(cleaned) as T;
}

/**
 * Call DeepSeek Chat Completions API
 * Official Reference: https://api-docs.deepseek.com/
 */
async function callDeepSeekAPI(
  prompt: string,
  systemPrompt: string,
  userApiKey?: string
): Promise<string> {
  const apiKey =
    userApiKey?.trim() ||
    process.env.DEEPSEEK_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_DEEPSEEK_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("NO_API_KEY");
  }

  const baseUrl = process.env.DEEPSEEK_BASE_URL || DEFAULT_DEEPSEEK_BASE_URL;
  const model = process.env.DEEPSEEK_MODEL || DEFAULT_DEEPSEEK_MODEL;

  const response = await fetch(`${baseUrl.replace(/\/+$/, "")}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      temperature: 0.85,
      max_tokens: 8192,
      response_format: { type: "json_object" },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    let parsedMsg = errText;
    try {
      const errJson = JSON.parse(errText);
      parsedMsg = errJson.error?.message || errText;
    } catch {}
    throw new Error(`DEEPSEEK_HTTP_${response.status}: ${parsedMsg}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;
  if (!content) {
    throw new Error("EMPTY_AI_RESPONSE");
  }

  return content;
}

/**
 * Call Google Gemini API (generateContent)
 * Official Reference: https://aistudio.google.com/docs/get-started
 */
async function callGeminiAPI(
  prompt: string,
  systemPrompt: string,
  userApiKey?: string,
  userModel?: string
): Promise<string> {
  const apiKey =
    userApiKey?.trim() ||
    process.env.GEMINI_API_KEY?.trim() ||
    process.env.NEXT_PUBLIC_GEMINI_API_KEY?.trim();

  if (!apiKey) {
    throw new Error("NO_GEMINI_API_KEY");
  }

  const model = userModel?.trim() || process.env.GEMINI_MODEL?.trim() || DEFAULT_GEMINI_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-goog-api-key": apiKey,
    },
    body: JSON.stringify({
      systemInstruction: {
        parts: [{ text: systemPrompt }],
      },
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
      generationConfig: {
        temperature: 0.85,
        maxOutputTokens: 8192,
        responseMimeType: "application/json",
      },
    }),
  });

  if (!response.ok) {
    const errText = await response.text();
    let parsedMsg = errText;
    try {
      const errJson = JSON.parse(errText);
      parsedMsg = errJson.error?.message || errText;
    } catch {}
    throw new Error(`GEMINI_HTTP_${response.status}: ${parsedMsg}`);
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text) {
    throw new Error("EMPTY_GEMINI_RESPONSE");
  }

  return text;
}

function isLyricsFillPrompt(prompt?: string, explanationYoutubeStart?: number): boolean {
  return (
    explanationYoutubeStart !== undefined ||
    /(lời bài hát|điền lời|điền tiếp|hát tiếp|chỗ trống|\[\s*\?\s*\])/i.test(prompt || "")
  );
}

/**
 * Automatically fetch and attach real YouTube video links for music questions
 */
async function enrichMusicQuestionsWithYouTube(questions: Question[]): Promise<void> {
  const musicQuestions = questions.filter(
    (q: any) =>
      q.category === "Âm nhạc" ||
      q.musicQuery ||
      q.mediaType === "YOUTUBE" ||
      /(bài hát|ca khúc|nhạc sĩ|ca sĩ|giai điệu|MV|nhạc cụ|đoán tên bài|lời bài hát|điền lời)/i.test(q.prompt)
  );

  await Promise.all(
    musicQuestions.map(async (q: any) => {
      const isLyricsFill = isLyricsFillPrompt(q.prompt, q.explanationYoutubeStart);

      // If already has a valid youtubeUrl with 11-char ID, verify it is actually embeddable
      const existingId = q.youtubeUrl ? extractYouTubeId(q.youtubeUrl) : null;
      if (existingId && (await verifyYouTubeEmbeddable(existingId))) {
        q.mediaType = "YOUTUBE";
        q.youtubeAutoplay = true;
        q.youtubeStart = q.youtubeStart ?? 20;

        if (isLyricsFill) {
          q.youtubeEnd = q.youtubeEnd ?? q.youtubeStart + 18;
          q.explanationMediaType = "YOUTUBE";
          q.explanationYoutubeUrl = q.youtubeUrl;
          if (q.explanationYoutubeStart === undefined) {
            q.explanationYoutubeStart = Math.max(0, q.youtubeEnd - 4);
            q.explanationYoutubeEnd = q.youtubeEnd + 14;
          }
        } else {
          // Regular music/video question: do NOT force a pause/cut point
          q.youtubeEnd = undefined;
          q.explanationMediaType = undefined;
          q.explanationYoutubeUrl = undefined;
          q.explanationYoutubeStart = undefined;
          q.explanationYoutubeEnd = undefined;
        }
        return;
      }

      // Clear any unverified/unavailable AI-hallucinated URL before searching
      q.youtubeUrl = undefined;

      // Query from AI musicQuery or question prompt
      let query = q.musicQuery || q.prompt;
      // Clean query: remove prompt framing words so search finds clean music videos
      query = query
        .replace(/(Lắng nghe đoạn nhạc sau và|chọn câu hát tiếp theo|điền tiếp lời bài hát|trong bài|của|Điền từ còn thiếu vào chỗ trống:?)/gi, " ")
        .replace(/lyric\s*video|lyrics|vietsub|karaoke/gi, " ")
        .replace(/[?":\[\]]/g, " ")
        .trim();

      // Ưu tiên bản "official audio" để tránh lộ chữ lyrics trên video
      if (!/audio/i.test(query)) {
        query = `${query} official audio`;
      }

      try {
        const yt = await searchYouTubeVideo(query, q.correctAnswer);
        if (yt && yt.url) {
          q.mediaType = "YOUTUBE";
          q.youtubeUrl = yt.url;
          q.youtubeStart = q.youtubeStart ?? 20;
          q.youtubeAutoplay = true;
          if (yt.hasSpoilerTitle) {
            q.youtubeSpoilerMask = true;
          }

          if (isLyricsFill) {
            q.youtubeEnd = q.youtubeEnd ?? q.youtubeStart + 18;
            q.explanationMediaType = "YOUTUBE";
            q.explanationYoutubeUrl = yt.url;
            if (q.explanationYoutubeStart === undefined) {
              q.explanationYoutubeStart = Math.max(0, q.youtubeEnd - 4);
              q.explanationYoutubeEnd = q.youtubeEnd + 14;
            }
          } else {
            // Câu hỏi âm nhạc thông thường không cần điểm dừng giữa chừng
            q.youtubeEnd = undefined;
            q.explanationMediaType = undefined;
            q.explanationYoutubeUrl = undefined;
            q.explanationYoutubeStart = undefined;
            q.explanationYoutubeEnd = undefined;
          }
        } else {
          // No embeddable video found: fall back to NONE instead of rendering an unavailable player
          q.mediaType = "NONE";
          q.youtubeUrl = undefined;
        }
      } catch (err) {
        console.warn("Could not enrich question with YouTube:", query, err);
        q.mediaType = "NONE";
        q.youtubeUrl = undefined;
      }
    })
  );
}

const DIVERSITY_ANGLES = [
  "Thiên văn học & Khám phá vũ trụ",
  "Sinh học biển & Động thực vật quý hiếm",
  "Văn hóa dân gian & Di sản UNESCO",
  "Phát minh khoa học & Công nghệ hiện đại",
  "Lịch sử thế giới cổ - trung đại",
  "Lịch sử & Danh nhân Việt Nam ít người biết",
  "Kiến trúc, Hội họa & Điêu khắc thế giới",
  "Hóa học đời sống & Vật liệu mới",
  "Địa lý nhân văn, Sông ngòi & Kỳ quan",
  "Âm nhạc Việt Nam & Quốc tế",
  "Điện ảnh, Sân khấu & Văn học kinh điển",
  "Thể thao Olympic, Kỷ lục & Luật thi đấu",
  "Toán học ứng dụng, Logic & Mật mã",
  "Ẩm thực truyền thống & Nông nghiệp",
  "Năng lượng, Khí tượng & Môi trường",
  "Ngôn ngữ học, Thành ngữ & Điển tích",
];

function pickRandomAngles(count: number = 5): string[] {
  return shuffleArray(DIVERSITY_ANGLES).slice(0, count);
}

function normalizeDedupText(str: string): string {
  return (str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

function deduplicateQuestions(questions: Question[], excludeAnswers?: string[]): Question[] {
  const seenPrompts = new Set<string>();
  const seenAnswers = new Set<string>();
  const excludedSet = new Set<string>(
    (excludeAnswers || []).map((a) => normalizeDedupText(a)).filter((a) => a.length > 2)
  );
  const result: Question[] = [];

  for (const q of questions) {
    const normPrompt = normalizeDedupText(q.prompt || "");
    const normAns = normalizeDedupText(q.correctAnswer || "");

    if (!normPrompt || seenPrompts.has(normPrompt)) continue;
    // Avoid asking two questions with the exact same answer across the entire set or recent DB history
    if (normAns.length > 2 && (seenAnswers.has(normAns) || excludedSet.has(normAns))) {
      continue;
    }

    seenPrompts.add(normPrompt);
    if (normAns) seenAnswers.add(normAns);
    result.push(q);
  }

  return result;
}

/**
 * Automatically attach subject-matched images:
 * - For CLUE_VIDEO: always fetch a real background image to unblur progressively.
 * - For regular questions: ONLY attach an image when AI explicitly provided imageQuery AND a real photo is found (no random stock clutter on pure text questions).
 */
async function enrichQuestionsWithImages(questions: Question[]): Promise<void> {
  await Promise.all(
    questions.map(async (q: any) => {
      // If it's already a YouTube video or has youtubeUrl, leave as YOUTUBE
      if (q.mediaType === "YOUTUBE" || q.youtubeUrl) {
        return;
      }

      if (!q.imageUrl || !isValidImageUrl(q.imageUrl)) {
        const query = typeof q.imageQuery === "string" ? q.imageQuery.trim() : "";
        if (q.mediaType === "CLUE_VIDEO") {
          q.imageUrl = await searchImageForKeyword(query || q.category || "knowledge", q.category);
          q.imageEffect = "NONE";
          return;
        }

        if (query) {
          const found = await searchStrictImageForKeyword(query);
          if (found) {
            q.mediaType = "IMAGE";
            q.imageUrl = found;
            q.imageEffect = "NONE";
            return;
          }
        }

        // Pure text/logic/math question without a verified relevant image: keep NONE
        q.mediaType = "NONE";
        q.imageUrl = undefined;
      }
    })
  );
}

/**
 * Route request to selected AI provider (DeepSeek or Gemini) with graceful fallback
 */
async function callAIProvider(
  prompt: string,
  systemPrompt: string,
  provider: "DEEPSEEK" | "GEMINI" = "DEEPSEEK",
  apiKey?: string,
  model?: string
): Promise<{ raw: string; usedProvider: "DEEPSEEK_AI" | "GEMINI_AI" }> {
  if (provider === "GEMINI") {
    try {
      const raw = await callGeminiAPI(prompt, systemPrompt, apiKey, model);
      return { raw, usedProvider: "GEMINI_AI" };
    } catch (geminiErr: any) {
      console.warn("Gemini API call failed, attempting fallback to DeepSeek:", geminiErr?.message);
      if (process.env.DEEPSEEK_API_KEY) {
        const raw = await callDeepSeekAPI(prompt, systemPrompt);
        return { raw, usedProvider: "DEEPSEEK_AI" };
      }
      throw geminiErr;
    }
  } else {
    try {
      const raw = await callDeepSeekAPI(prompt, systemPrompt, apiKey);
      return { raw, usedProvider: "DEEPSEEK_AI" };
    } catch (deepseekErr: any) {
      console.warn("DeepSeek API call failed, attempting fallback to Gemini:", deepseekErr?.message);
      if (process.env.GEMINI_API_KEY) {
        const raw = await callGeminiAPI(prompt, systemPrompt);
        return { raw, usedProvider: "GEMINI_AI" };
      }
      throw deepseekErr;
    }
  }
}

/**
 * Compute deterministic quality score (0-100) for a generated quiz
 */
function computeLocalQualityScore(questions: Question[], cnvData?: CNVData): number {
  let deductions = 0;
  for (const q of questions) {
    if (!q.explanation || q.explanation.trim().length < 8) deductions += 2;
    if ((q.type || "SINGLE") === "SINGLE" && Array.isArray(q.options) && q.options.length === 4) {
      const lengths = q.options.map((o) => o.length);
      const ansLen = q.correctAnswer.length;
      const avgOther =
        lengths.reduce((a, b) => a + b, 0) / 4;
      if (ansLen > avgOther * 1.9 && ansLen > 24) deductions += 2;
    }
    if (q.type === "TYPE_ANSWER" && (!q.acceptedAnswers || q.acceptedAnswers.length === 0)) {
      deductions += 1;
    }
    if (q.type === "RANGE" && (!q.rangeTiers || q.rangeTiers.length === 0)) {
      deductions += 1;
    }
  }
  if (cnvData) {
    const kwTokens = normalizeDedupText(cnvData.mainKeyword).split(" ").filter((t) => t.length >= 2);
    for (const row of cnvData.rows) {
      const normRow = normalizeDedupText(row.answer);
      if (kwTokens.some((tok) => normRow.includes(tok))) deductions += 6;
    }
  }
  return Math.max(60, Math.min(100, 100 - deductions));
}

/**
 * Stage 2: Ban Cố Vấn Self-Critique & Polish Pass
 * Reviews generated questions & VCNV for accuracy, distractor balance, VCNV spoiler leaks, and acceptedAnswers.
 */
async function reviewAndPolishWithCritic(
  questions: Question[],
  cnvData: CNVData | undefined,
  provider: AIProvider,
  apiKey?: string,
  model?: string
): Promise<{ questions: Question[]; cnvData?: CNVData; fixesCount: number; highlights: string[] }> {
  try {
    const compactQs = questions.map((q, index) => ({
      index,
      round: q.round,
      type: q.type || "SINGLE",
      prompt: q.prompt,
      options: q.options,
      correctAnswer: q.correctAnswer,
      acceptedAnswers: q.acceptedAnswers,
      explanation: q.explanation,
    }));

    const criticSystemPrompt = `Bạn là Ban Cố Vấn thẩm định đề thi Đường Lên Đỉnh Olympia.
Nhiệm vụ: rà soát nhanh bộ đề JSON bên dưới và CHỈ trả về danh sách các điểm cần chỉnh sửa để nâng chất lượng đề lên mức xuất sắc:
1. Sửa câu hỏi có lỗi sự thật, câu chữ mơ hồ, hoặc đáp án đúng dài/lộ hơn hẳn 3 đáp án nhiễu (viết lại options cân bằng hơn và giữ đúng correctAnswer trùng khớp 100% trong options).
2. Bổ sung "acceptedAnswers" cho các câu TYPE_ANSWER còn thiếu biến thể phổ biến.
3. Nâng cấp "explanation" nếu còn sơ sài thành 1-2 câu "À há!" thú vị.
4. Nếu có VCNV ("cnv"), kiểm tra xem có hàng ngang nào trùng từ với "mainKeyword" hoặc lộ quá sớm ở hàng 1-2 không — nếu có, sửa lại câu hỏi/đáp án hàng ngang đó.
5. Nếu câu nào đã rất tốt, KHÔNG cần đưa vào mảng "fixes".

Trả về JSON thuần túy theo cấu trúc:
{
  "fixes": [
    {
      "index": 0,
      "prompt": "(tùy chọn, chỉ ghi nếu sửa)",
      "options": ["...", "...", "...", "..."],
      "correctAnswer": "(bắt buộc nếu sửa options)",
      "acceptedAnswers": ["..."],
      "explanation": "(tùy chọn)"
    }
  ],
  "cnvRowFixes": [
    { "rowNumber": 1, "question": "...", "answer": "ĐÁP ÁN VIẾT HOA" }
  ],
  "highlights": ["Tóm tắt ngắn 1-2 điểm Ban cố vấn đã tối ưu"]
}`;

    const criticUserPrompt = JSON.stringify({
      questions: compactQs,
      cnv: cnvData
        ? {
            mainKeyword: cnvData.mainKeyword,
            rows: cnvData.rows.map((r) => ({
              rowNumber: r.rowNumber,
              question: r.question,
              answer: r.answer,
            })),
          }
        : undefined,
    });

    const { raw } = await callAIProvider(criticUserPrompt, criticSystemPrompt, provider, apiKey, model);
    const parsed = cleanAndParseJSON<{
      fixes?: Array<{
        index: number;
        prompt?: string;
        options?: string[];
        correctAnswer?: string;
        acceptedAnswers?: string[];
        explanation?: string;
      }>;
      cnvRowFixes?: Array<{ rowNumber: number; question?: string; answer?: string }>;
      highlights?: string[];
    }>(raw);

    let fixesCount = 0;
    const updatedQuestions = [...questions];

    if (Array.isArray(parsed?.fixes)) {
      for (const fix of parsed.fixes) {
        const idx = Number(fix.index);
        if (!Number.isInteger(idx) || idx < 0 || idx >= updatedQuestions.length) continue;
        const orig = updatedQuestions[idx];
        const next: Question = { ...orig };
        let touched = false;

        if (typeof fix.prompt === "string" && fix.prompt.trim().length > 5) {
          next.prompt = fix.prompt.trim();
          touched = true;
        }
        if (Array.isArray(fix.options) && fix.options.length >= 2) {
          const cleanOpts = fix.options.map((o) => String(o ?? "").trim()).filter(Boolean);
          const nextAns =
            typeof fix.correctAnswer === "string" && fix.correctAnswer.trim()
              ? fix.correctAnswer.trim()
              : orig.correctAnswer;
          // Only apply option patch if SINGLE/MULTIPLE invariant holds
          if ((orig.type || "SINGLE") !== "SINGLE" || cleanOpts.includes(nextAns)) {
            next.options = cleanOpts;
            next.correctAnswer = nextAns;
            touched = true;
          }
        } else if (typeof fix.correctAnswer === "string" && fix.correctAnswer.trim()) {
          if ((orig.type || "SINGLE") !== "SINGLE" || orig.options?.includes(fix.correctAnswer.trim())) {
            next.correctAnswer = fix.correctAnswer.trim();
            touched = true;
          }
        }
        if (Array.isArray(fix.acceptedAnswers) && fix.acceptedAnswers.length > 0) {
          next.acceptedAnswers = Array.from(
            new Set([...(orig.acceptedAnswers || []), ...fix.acceptedAnswers.map((a) => String(a).trim()).filter(Boolean)])
          );
          touched = true;
        }
        if (typeof fix.explanation === "string" && fix.explanation.trim().length > 5) {
          next.explanation = fix.explanation.trim();
          touched = true;
        }

        if (touched) {
          updatedQuestions[idx] = next;
          fixesCount++;
        }
      }
    }

    let updatedCnv = cnvData;
    if (updatedCnv && Array.isArray(parsed?.cnvRowFixes) && parsed.cnvRowFixes.length > 0) {
      const nextRows = updatedCnv.rows.map((row) => {
        const match = parsed.cnvRowFixes?.find((f) => Number(f.rowNumber) === row.rowNumber);
        if (!match) return row;
        fixesCount++;
        return {
          ...row,
          question: match.question?.trim() || row.question,
          answer: match.answer?.trim().toUpperCase() || row.answer,
        };
      });
      updatedCnv = { ...updatedCnv, rows: nextRows };
    }

    const highlights = Array.isArray(parsed?.highlights)
      ? parsed.highlights.map((h) => String(h).trim()).filter(Boolean).slice(0, 3)
      : [];

    return {
      questions: updatedQuestions,
      cnvData: updatedCnv,
      fixesCount,
      highlights,
    };
  } catch (err: any) {
    console.warn("Critic pass skipped due to error:", err?.message || err);
    return { questions, cnvData, fixesCount: 0, highlights: [] };
  }
}

/**
 * Generate questions using DeepSeek API, Google Gemini API, or smart local fallback
 */
export async function generateQuizQuestionsWithAI(
  req: AIGenerateRequest
): Promise<AIGenerateResponse> {
  const rawPrompt = req.prompt?.trim() || req.userPrompt?.trim() || req.topic?.trim() || "Kiến thức tổng hợp";
  const vibe: QuizVibe = req.vibe || "OLYMPIA_PRO";
  const vibeInstruction = VIBE_GUIDELINES[vibe] || VIBE_GUIDELINES.OLYMPIA_PRO;
  const enableCritic = req.enableCritic !== false;

  // Detect format: respect explicit req.format when provided, otherwise auto-detect from prompt
  const isOlympiaPrompt =
    /\bolympia\b|vòng thi olympia|4 vòng thi|chướng ngại vật|vượt chướng ngại vật|\bvcnv\b|khởi động.*về đích|tăng tốc.*về đích/i.test(
      rawPrompt
    );
  const format: "STANDARD" | "OLYMPIA" =
    req.format === "OLYMPIA"
      ? "OLYMPIA"
      : req.format === "STANDARD"
      ? "STANDARD"
      : isOlympiaPrompt
      ? "OLYMPIA"
      : "STANDARD";

  // Auto-detect question count from prompt: e.g. "10 câu", "15 câu", "5 câu"
  let questionCount = req.questionCount;
  if (!questionCount) {
    const match = rawPrompt.match(/(\d+)\s*(câu|bài|question)/i);
    if (match) {
      questionCount = Math.max(4, Math.min(30, parseInt(match[1], 10)));
    } else {
      questionCount = format === "OLYMPIA" ? 18 : 10;
    }
  }

  // Auto-detect difficulty from prompt
  let difficulty = req.difficulty || "Trung bình";
  if (/(chuyên sâu|cực khó|nâng cao|olympic|học sinh giỏi)/i.test(rawPrompt)) {
    difficulty = "Chuyên sâu";
  } else if (/(khó|hóc búa|thách thức)/i.test(rawPrompt)) {
    difficulty = "Khó";
  } else if (/(dễ|cơ bản|nhẹ nhàng|thiếu nhi|tiểu học|mới bắt đầu)/i.test(rawPrompt)) {
    difficulty = "Dễ";
  }

  const topic = req.topic?.trim() || rawPrompt;
  const { provider = "DEEPSEEK", apiKey, model } = req;

  // Try calling real DeepSeek or Gemini API first (never short-circuit before calling AI)
  try {
    if (format === "STANDARD") {
      const systemPrompt = `Bạn là chuyên gia biên soạn đề thi đố vui và game show trực tiếp số 1 Việt Nam (chuẩn Quiz.com / Kahoot / Ai Là Triệu Phú / Olympia).
Người dùng cung cấp 1 câu PROMPT yêu cầu tạo đề. Hãy phân tích câu prompt này và tự động sáng tạo ra trọn bộ đề thi theo đúng chuẩn của hệ thống:

YÊU CẦU ĐỘC ĐÁO & CHUẨN XÁC:
1. "title": Tiêu đề đề thi hấp dẫn, đúng phong cách game show (VD: "Đố Vui Âm Nhạc: Điền Tiếp Lời Bài Hát V-Pop", "Hào Khí Điện Biên Phủ: 56 Ngày Đêm Lịch Sử").
2. "topic": Tên chủ đề ngắn gọn xúc tích (VD: "Âm nhạc V-Pop", "Lịch sử Việt Nam").

3. BẮT BUỘC ĐA DẠNG HÓA 5 DẠNG CÂU HỎI CHUẨN CỦA TRANG:
Trang web có 5 dạng câu hỏi đặc sắc sau, BẮT BUỘC phân bổ đan xen để tạo sự kịch tính cho người chơi:
- "SINGLE": Trắc nghiệm 1 đáp án đúng (4 options: A, B, C, D)
- "MULTIPLE": Chọn nhiều đáp án đúng (4 options, cung cấp mảng "correctAnswers" gồm 2-3 đáp án đúng, "correctAnswer" là chuỗi nối bằng dấu phẩy)
- "TYPE_ANSWER": Điền từ / gõ đáp án ngắn (cung cấp "correctAnswer" và mảng "acceptedAnswers" gồm các biến thể không dấu, viết hoa/thường)
- "REORDER": Sắp xếp theo thứ tự chính xác (thời gian, diễn biến, độ lớn...). Cung cấp "options" (mảng xáo trộn) và "correctOrder" (mảng thứ tự đúng từ trước đến sau)
- "RANGE": Ước lượng con số / mốc năm / thanh trượt. Cung cấp "rangeMin", "rangeMax", "rangeCorrect", "rangeTolerance" (sai số tối đa) và "rangeTiers" (1 đến 3 mức điểm tùy độ khó, VD: [{"tolerance": 1, "ratio": 0.8}, {"tolerance": 2, "ratio": 0.6}, {"tolerance": 3, "ratio": 0.4}]; đúng chuẩn được 100% điểm).

4. QUY TẮC CHẤT LƯỢNG NỘI DUNG, NGÔN NGỮ & CHỐNG TRÙNG LẶP:
- CHỐNG TRÙNG LẶP: Mỗi câu hỏi phải khai thác một sự kiện, nhân vật, tác phẩm, khái niệm hoặc bài hát HOÀN TOÀN KHÁC NHAU. Tuyệt đối không lặp ý hoặc hỏi lại cùng một đáp án dưới dạng khác.
- KIỂM CHỨNG ĐÁP ÁN 100%: Chỉ sử dụng kiến thức xác thực, có nguồn gốc rõ ràng (mốc năm, định luật, tác giả, lời bài hát). Tuyệt đối không tự bịa số liệu hoặc đặt câu hỏi mơ hồ gây tranh cãi.
- Với "SINGLE": "correctAnswer" BẮT BUỘC là chuỗi trùng khớp 100% với 1 trong 4 phần tử trong "options" (KHÔNG chỉ ghi chữ cái "A"/"B").
- Với "MULTIPLE": mọi phần tử trong "correctAnswers" BẮT BUỘC phải có mặt trong "options".
- Với "REORDER": "options" (mảng đã xáo trộn) và "correctOrder" (mảng thứ tự đúng) phải chứa CÙNG MỘT TẬP phần tử.
- Với "RANGE": bắt buộc rangeMin <= rangeCorrect <= rangeMax.
- NGÔN NGỮ TỰ NHIÊN & GIỮ TÊN RIÊNG CHUẨN:
  + Viết Tiếng Việt tự nhiên, súc tích, rõ nghĩa như MC game show.
  + GIỮ NGUYÊN tên riêng tiếng Anh / quốc tế cho tên phim (VD: Inception, Interstellar, Parasite, Avengers: Endgame), tên bài hát quốc tế, tên ban nhạc, tên game, và thuật ngữ khoa học/CNTT phổ biến (VD: Machine Learning, Blockchain, HTML, CPU, DNA, Qubit...).
  + TUYỆT ĐỐI KHÔNG dịch word-by-word / dịch thô tên riêng nước ngoài sang Tiếng Việt tối nghĩa.

5. QUY TẮC ĐẶC BIỆT KHI CÂU HỎI LÀ ÂM NHẠC:
- Nếu là câu hỏi ĐIỀN TIẾP LỜI BÀI HÁT ("prompt" có trích lời gốc và chỗ trống [ ? ]):
  + "prompt": Trích dẫn chính xác 100% câu hát gốc dẫn dắt và chỗ trống [ ? ].
  + "mediaType": "YOUTUBE", "musicQuery": "[Tên bài hát] [Tên ca sĩ] official audio".
  + Đặt "youtubeStart" (giây bắt đầu đoạn dẫn), "youtubeEnd" (giây ngắt ngay trước câu cần đoán), và "explanationMediaType": "YOUTUBE", "explanationYoutubeStart": youtubeEnd - 4, "explanationYoutubeEnd": youtubeEnd + 14.
- Nếu là câu hỏi Âm nhạc THÔNG THƯỜNG (đoán tên bài hát, đoán ca sĩ, nhạc sĩ, nhạc cụ, OST phim — KHÔNG phải điền tiếp lời):
  + KHÔNG đặt "youtubeEnd" và KHÔNG đặt "explanationMediaType": "YOUTUBE" (để video/nhạc phát bình thường, không cần dừng giữa chừng).
  + "musicQuery": "[Tên bài hát] [Tên ca sĩ] official audio" (tránh lyric video để không lộ đáp án).

6. QUY TẮC GIẢI THÍCH CHI TIẾT ("explanation"):
Mọi câu hỏi BẮT BUỘC có trường "explanation" giải thích cặn kẽ vì sao đáp án đúng, nguồn gốc bối cảnh hoặc kiến thức mở rộng thú vị.
- Điểm số "points": 1000 - 1500đ.
- Thời gian "timeLimit": 20 - 30 giây.

${vibeInstruction}

${ANTI_BIAS_CRAFT_RULES}

Đầu ra BẮT BUỘC là 1 đối tượng JSON có cấu trúc chính xác sau:
{
  "title": "Tiêu đề bộ đề",
  "topic": "Chủ đề",
  "difficulty": "Dễ / Trung bình / Khó / Chuyên sâu",
  "questions": [
    {
      "prompt": "Nội dung câu hỏi rõ ràng, hấp dẫn",
      "category": "Âm nhạc / Phim ảnh / Lịch sử / Khoa học / Địa lý / Thể thao...",
      "type": "SINGLE" hoặc "MULTIPLE" hoặc "TYPE_ANSWER" hoặc "REORDER" hoặc "RANGE",
      "options": ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      "correctAnswer": "Đáp án đúng",
      "correctAnswers": ["Phương án A", "Phương án B"],
      "acceptedAnswers": ["từ đồng nghĩa 1", "từ đồng nghĩa 2"],
      "correctOrder": ["Mục 1", "Mục 2", "Mục 3", "Mục 4"],
      "rangeMin": 1900,
      "rangeMax": 2000,
      "rangeCorrect": 1954,
      "rangeTolerance": 3,
      "rangeTiers": [{"tolerance": 1, "ratio": 0.8}, {"tolerance": 2, "ratio": 0.6}, {"tolerance": 3, "ratio": 0.4}],
      "mediaType": "NONE" hoặc "YOUTUBE",
      "musicQuery": "Tên bài hát - Nhạc sĩ/Ca sĩ (nếu là câu hỏi Âm nhạc)",
      "youtubeStart": 15,
      "youtubeEnd": 30,
      "explanationMediaType": "NONE" hoặc "YOUTUBE",
      "explanationYoutubeStart": 30,
      "explanationYoutubeEnd": 45,
      "timeLimit": 20,
      "points": 1000,
      "explanation": "Giải thích chi tiết đáp án"
    }
  ]
}
Chỉ trả về JSON thuần túy, không có văn bản giải thích nào khác ngoài JSON.`;

      const sessionNonce = `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
      const userPrompt = `Yêu cầu tạo đề từ người dùng: "${rawPrompt}".
Hãy phân tích yêu cầu này và tạo chính xác ${questionCount} câu hỏi (số lượng: ${questionCount}) đa dạng, kịch tính, chuẩn format trang web.
Độ khó: ${difficulty}. Mã sinh đề mới: [Session #${sessionNonce}].
Tuân thủ đầy đủ quy tắc đa dạng dạng câu hỏi (Single, Multiple, Reorder, Range, Type Answer) và quy tắc câu hỏi Âm nhạc / Lời bài hát nếu có liên quan.`;

      const { raw: aiRaw, usedProvider } = await callAIProvider(
        userPrompt,
        systemPrompt,
        provider,
        apiKey,
        model
      );
      const parsed = cleanAndParseJSON<{ title?: string; topic?: string; difficulty?: string; questions: any[] }>(aiRaw);

      if (parsed && Array.isArray(parsed.questions) && parsed.questions.length > 0) {
        const finalTitle = parsed.title || topic;
        const finalTopic = parsed.topic || topic;
        const finalDifficulty = parsed.difficulty || difficulty;

        const rawQuestions: Question[] = parsed.questions.map((q, idx) => {
          const type =
            q.type === "MULTIPLE"
              ? "MULTIPLE"
              : q.type === "TYPE_ANSWER"
              ? "TYPE_ANSWER"
              : q.type === "REORDER"
              ? "REORDER"
              : q.type === "RANGE"
              ? "RANGE"
              : "SINGLE";

          let options: string[] | undefined =
            type === "SINGLE" || type === "MULTIPLE" || type === "REORDER"
              ? Array.isArray(q.options)
                ? q.options.map((o: any) => String(o ?? "").trim()).filter(Boolean)
                : ["A", "B", "C", "D"]
              : undefined;

          let correctAnswer = String(q.correctAnswer ?? "").trim();
          let correctAnswers: string[] | undefined;
          let correctOrder: string[] | undefined;
          let rangeMin: number | undefined;
          let rangeMax: number | undefined;
          let rangeCorrect: number | undefined;
          let rangeTolerance: number | undefined;
          let rangeTiers: { tolerance: number; ratio: number }[] | undefined;

          if (type === "SINGLE" && options && options.length > 0) {
            const letterMatch = correctAnswer.match(/^([A-D])(?:\.|\))?$/i);
            if (letterMatch) {
              const lIdx = letterMatch[1].toUpperCase().charCodeAt(0) - 65;
              if (options[lIdx]) correctAnswer = options[lIdx];
            } else {
              const matchIdx = options.findIndex(
                (o) => o.toLowerCase() === correctAnswer.toLowerCase()
              );
              if (matchIdx !== -1) {
                correctAnswer = options[matchIdx];
              } else if (correctAnswer) {
                options[0] = correctAnswer;
              } else {
                correctAnswer = options[0];
              }
            }
          } else if (type === "MULTIPLE" && options && options.length > 0) {
            const rawMulti = Array.isArray(q.correctAnswers)
              ? q.correctAnswers.map((a: any) => String(a ?? "").trim()).filter(Boolean)
              : [];
            const matched = rawMulti.filter((a: string) =>
              options!.some((o) => o.toLowerCase() === a.toLowerCase())
            );
            const resolvedMulti = matched.length > 0 ? matched : [options[0]];
            correctAnswers = resolvedMulti;
            correctAnswer = resolvedMulti.join(", ");
          } else if (type === "REORDER") {
            const order =
              Array.isArray(q.correctOrder) && q.correctOrder.length > 0
                ? q.correctOrder.map((o: any) => String(o ?? "").trim()).filter(Boolean)
                : options || [];
            correctOrder = order;
            // Ensure options has the exact same set of items as correctOrder
            options =
              options &&
              options.length === order.length &&
              order.every((it: string) => options!.some((o) => o.toLowerCase() === it.toLowerCase()))
                ? options
                : [...order].sort(() => Math.random() - 0.5);
            correctAnswer = order.join(" ➔ ");
          } else if (type === "RANGE") {
            const rawCorrect = Number(q.rangeCorrect ?? q.correctAnswer ?? 50);
            rangeCorrect = Number.isFinite(rawCorrect) ? rawCorrect : 50;
            const rawMin = Number(q.rangeMin ?? Math.floor(rangeCorrect * 0.5));
            const rawMax = Number(q.rangeMax ?? Math.ceil(rangeCorrect * 1.5));
            rangeMin = Math.min(rawMin, rangeCorrect);
            rangeMax = Math.max(rawMax, rangeCorrect);
            if (rangeMin === rangeMax) rangeMax = rangeMin + 10;

            if (Array.isArray(q.rangeTiers) && q.rangeTiers.length > 0) {
              const resolvedTiers = q.rangeTiers
                .map((t: any) => ({
                  tolerance: Math.max(1, Number(t.tolerance) || 1),
                  ratio: Math.min(0.95, Math.max(0.1, Number(t.ratio) || 0.5)),
                }))
                .sort((a: any, b: any) => a.tolerance - b.tolerance);
              rangeTiers = resolvedTiers;
              rangeTolerance = Math.max(
                Number(q.rangeTolerance ?? 0),
                resolvedTiers[resolvedTiers.length - 1].tolerance
              );
            } else {
              rangeTolerance = Math.max(0, Number(q.rangeTolerance ?? 2));
            }
            correctAnswer = String(rangeCorrect);
          } else if (!correctAnswer && options?.length) {
            correctAnswer = options[0];
          }

          const isLyricsFill = isLyricsFillPrompt(q.prompt, q.explanationYoutubeStart);

          return {
            id: `ai-std-${Date.now()}-${idx}`,
            round: "STANDARD" as any,
            type,
            prompt: String(q.prompt || "").trim(),
            category: q.category || finalTopic,
            options,
            correctAnswer,
            correctAnswers,
            acceptedAnswers:
              type === "TYPE_ANSWER"
                ? Array.isArray(q.acceptedAnswers)
                  ? q.acceptedAnswers
                  : [correctAnswer]
                : undefined,
            correctOrder,
            rangeMin,
            rangeMax,
            rangeCorrect,
            rangeTolerance: type === "RANGE" ? rangeTolerance : undefined,
            rangeTiers: type === "RANGE" ? rangeTiers : undefined,
            ...(q.imageQuery ? { imageQuery: String(q.imageQuery).trim() } : {}),
            mediaType: q.mediaType === "YOUTUBE" ? "YOUTUBE" : "NONE",
            musicQuery: q.musicQuery,
            imageUrl: q.imageUrl,
            youtubeUrl: q.youtubeUrl,
            youtubeStart: q.youtubeStart || 15,
            youtubeEnd: isLyricsFill ? q.youtubeEnd || 30 : undefined,
            youtubeAutoplay: true,
            explanationMediaType: isLyricsFill
              ? q.explanationMediaType || (q.mediaType === "YOUTUBE" ? "YOUTUBE" : undefined)
              : undefined,
            explanationImageUrl: q.explanationImageUrl,
            explanationYoutubeUrl: isLyricsFill ? q.explanationYoutubeUrl : undefined,
            explanationYoutubeStart: isLyricsFill ? q.explanationYoutubeStart : undefined,
            explanationYoutubeEnd: isLyricsFill ? q.explanationYoutubeEnd : undefined,
            timeLimit: q.timeLimit || 20,
            points: q.points || 1000,
            explanation: q.explanation || "",
          };
        });

        let questions = deduplicateQuestions(rawQuestions, req.excludeAnswers);

        let fixesCount = 0;
        let highlights: string[] = [];
        if (enableCritic) {
          const reviewed = await reviewAndPolishWithCritic(questions, undefined, provider, apiKey, model);
          questions = reviewed.questions;
          fixesCount = reviewed.fixesCount;
          highlights = reviewed.highlights;
        }

        questions = shuffleQuestionOptions(questions);

        // 1. Automatically fetch and attach real YouTube links for music questions
        await enrichMusicQuestionsWithYouTube(questions);

        // 2. Automatically attach subject-matched images for all non-video questions
        await enrichQuestionsWithImages(questions);

        const providerName = usedProvider === "GEMINI_AI" ? "Google Gemini AI" : "DeepSeek AI";
        const qualityScore = computeLocalQualityScore(questions);

        return {
          success: true,
          format: "STANDARD",
          title: finalTitle,
          topic: finalTopic,
          difficulty: finalDifficulty as any,
          questions,
          source: usedProvider,
          qualityReport: {
            score: qualityScore,
            criticApplied: enableCritic,
            fixesCount,
            highlights,
          },
          message: `${providerName} đã biên soạn ${questions.length} câu hỏi${enableCritic ? ` (Ban cố vấn đã rà soát & tinh chỉnh ${fixesCount} điểm)` : ""}.`,
        };
      }
    } else {
      // Format OLYMPIA (Trọn bộ 4 vòng thi: Khởi động, Vượt chướng ngại vật, Tăng tốc, Về đích)
      const kdCount = Math.max(1, req.olympiaCounts?.khoiDong ?? Math.max(6, Math.round((Math.max(20, questionCount) - 4) * 0.4)));
      const cnvRowCount = Math.max(1, req.olympiaCounts?.cnvRows ?? 4);
      const ttCount = Math.max(1, req.olympiaCounts?.tangToc ?? Math.max(4, Math.round((Math.max(20, questionCount) - 4) * 0.2)));
      const vdConfig = resolveVeDichGenerationCount(req.olympiaCounts);
      const vdCount = vdConfig.totalQuestions;

      const systemPrompt = `Bạn là ban cố vấn sáng tạo của chương trình Đường Lên Đỉnh Olympia phiên bản giải trí & kiến thức đa dạng.
Hãy biên soạn TRỌN BỘ đề thi Olympia 4 vòng hoàn chỉnh bằng Tiếng Việt theo đúng chủ đề/phong cách mà người dùng yêu cầu (có thể là kiến thức tổng hợp, HOẶC đố vui, đố mẹo, đoán tên bài hát, âm nhạc V-Pop/US-UK/K-Pop, phim ảnh, game, ẩm thực, văn hóa đại chúng — KHÔNG nhất thiết phải là kiến thức hàn lâm nếu prompt yêu cầu giải trí!).
Đầu ra BẮT BUỘC là 1 đối tượng JSON hợp lệ có cấu trúc chính xác sau:
{
  "title": "Tên bộ đề Olympia hấp dẫn (VD: Olympia Giải Trí: Đoán Hit V-Pop, Đường Lên Đỉnh Olympia: Đố Mẹo Cười Xỉu)",
  "topic": "Chủ đề chính ngắn gọn",
  "difficulty": "${difficulty}",
  "khoiDong": [
    {
      "prompt": "Câu hỏi Khởi động ngắn gọn, súc tích, phản xạ nhanh (đa dạng dạng: chọn 1, chọn nhiều, điền từ, sắp xếp, khoảng số)",
      "category": "Lĩnh vực (Âm nhạc / Đố mẹo / Phim ảnh / Game / Lịch sử / Khoa học / Đời sống...)",
      "type": "SINGLE" hoặc "MULTIPLE" hoặc "TYPE_ANSWER" hoặc "REORDER" hoặc "RANGE",
      "mediaType": "NONE" hoặc "YOUTUBE",
      "musicQuery": "Tên bài hát - Ca sĩ official audio (nếu là câu hỏi Âm nhạc)",
      "imageQuery": "Từ khóa ngắn (2-3 từ) để tìm ảnh minh họa đúng chủ đề câu hỏi (KHÔNG lộ đáp án)",
      "options": ["Đáp án 1", "Đáp án 2", "Đáp án 3", "Đáp án 4"],
      "correctAnswer": "Đáp án 1 (hoặc chuỗi đáp án đúng)",
      "correctAnswers": ["Đáp án 1", "Đáp án 2"],
      "acceptedAnswers": ["từ đồng nghĩa"],
      "correctOrder": ["Mục 1", "Mục 2", "Mục 3", "Mục 4"],
      "rangeMin": 1900,
      "rangeMax": 2000,
      "rangeCorrect": 1954,
      "rangeTolerance": 3,
      "timeLimit": 15 (SINGLE) hoặc 20 (MULTIPLE/TYPE_ANSWER/RANGE) hoặc 25 (REORDER),
      "points": 10,
      "explanation": "Giải thích ngắn gọn, thú vị (1-2 câu)"
    }
  ],
  "cnv": {
    "mainKeyword": "TỪ KHÓA CHƯỚNG NGẠI VẬT VIẾT HOA (2-4 từ, không dấu câu)",
    "imageQuery": "Từ khóa tiếng Anh ngắn (2-4 từ) mô tả bối cảnh/biểu tượng GIÁN TIẾP liên quan đến Từ khóa CNV trên Wikimedia/Wikipedia (không quá lộ đáp án ngay lập tức, không dùng từ trừu tượng chung chung)",
    "rows": [
      {
        "rowNumber": 1,
        "question": "Câu hỏi hàng ngang gợi ý GIÁN TIẾP, KHÔNG quá lộ, KHÔNG nhắc từ khóa chính",
        "answer": "ĐÁP ÁN NGẮN VIẾT HOA (1-3 từ, KHÔNG chứa từ nào trùng với Từ khóa chính)",
        "isRevealed": false
      }
    ]
  },
  "tangToc": [
    {
      "prompt": "Câu hỏi Tăng tốc (trắc nghiệm, chọn nhiều, sắp xếp thứ tự, ước lượng số, gõ đáp án, hoặc đoán nhạc)",
      "category": "Lĩnh vực",
      "type": "SINGLE" hoặc "MULTIPLE" hoặc "REORDER" hoặc "RANGE" hoặc "TYPE_ANSWER",
      "mediaType": "NONE" hoặc "YOUTUBE" hoặc "CLUE_VIDEO",
      "videoClues": ["Dữ kiện 1 (trừu tượng/khó)", "Dữ kiện 2", "Dữ kiện 3", "Dữ kiện 4 (gợi ý rõ hơn)"],
      "musicQuery": "Tên bài hát - Ca sĩ official audio (nếu là câu hỏi Âm nhạc)",
      "imageQuery": "Từ khóa ngắn (2-3 từ) để tìm ảnh minh họa đúng chủ đề câu hỏi (KHÔNG lộ đáp án)",
      "options": ["Đáp án 1", "Đáp án 2", "Đáp án 3", "Đáp án 4"],
      "correctAnswer": "Đáp án 1 (hoặc chuỗi đáp án đúng)",
      "correctAnswers": ["Đáp án 1", "Đáp án 2"],
      "acceptedAnswers": ["từ đồng nghĩa"],
      "correctOrder": ["Mục 1", "Mục 2", "Mục 3", "Mục 4"],
      "rangeMin": 1900,
      "rangeMax": 2000,
      "rangeCorrect": 1954,
      "rangeTolerance": 3,
      "timeLimit": 30,
      "points": 40,
      "explanation": "Giải thích thú vị, chính xác (1-2 câu)"
    }
  ],
  "veDich": [
    {
      "prompt": "Câu hỏi Về đích (cũng dùng chung 5 dạng câu hỏi: SINGLE, MULTIPLE, REORDER, RANGE, TYPE_ANSWER + có thể gắn nhạc YouTube)",
      "category": "Lĩnh vực",
      "type": "SINGLE" hoặc "MULTIPLE" hoặc "REORDER" hoặc "RANGE" hoặc "TYPE_ANSWER",
      "mediaType": "NONE" hoặc "YOUTUBE" hoặc "CLUE_VIDEO",
      "videoClues": ["Dữ kiện 1 (trừu tượng/khó)", "Dữ kiện 2", "Dữ kiện 3", "Dữ kiện 4 (gợi ý rõ hơn)"],
      "musicQuery": "Tên bài hát - Ca sĩ official audio (nếu là câu hỏi Âm nhạc)",
      "imageQuery": "Từ khóa ngắn (2-3 từ) để tìm ảnh minh họa đúng chủ đề câu hỏi (KHÔNG lộ đáp án)",
      "options": ["Đáp án 1", "Đáp án 2", "Đáp án 3", "Đáp án 4"],
      "correctAnswer": "Đáp án 1 (hoặc chuỗi đáp án đúng)",
      "correctAnswers": ["Đáp án 1", "Đáp án 2"],
      "acceptedAnswers": ["từ đồng nghĩa"],
      "correctOrder": ["Mục 1", "Mục 2", "Mục 3", "Mục 4"],
      "rangeMin": 1900,
      "rangeMax": 2000,
      "rangeCorrect": 1954,
      "rangeTolerance": 3,
      "timeLimit": 20,
      "points": 20 hoặc 30,
      "explanation": "Giải thích sâu sắc/thú vị (1-2 câu)",
      "starQuestion": {
        "prompt": "Câu hỏi KHÓ / CHUYÊN SÂU hơn (cùng gói điểm) dùng khi thí sinh đặt NGÔI SAO HY VỌNG",
        "type": "SINGLE" hoặc "MULTIPLE" hoặc "REORDER" hoặc "RANGE" hoặc "TYPE_ANSWER",
        "options": ["Đáp án 1", "Đáp án 2", "Đáp án 3", "Đáp án 4"],
        "correctAnswer": "Đáp án đúng",
        "correctAnswers": ["Đáp án 1", "Đáp án 2"],
        "acceptedAnswers": ["từ đồng nghĩa"],
        "correctOrder": ["Mục 1", "Mục 2", "Mục 3", "Mục 4"],
        "rangeMin": 1900,
        "rangeMax": 2000,
        "rangeCorrect": 1954,
        "rangeTolerance": 3,
        "explanation": "Giải thích sâu sắc (1-2 câu)"
      }
    }
  ]
}

QUY TẮC BẮT BUỘC:
1. TẤT CẢ 4 vòng đều phải bám sát phong cách & chủ đề trong yêu cầu của người dùng (nếu là đố vui / đố mẹo / đoán tên bài hát / game / phim ảnh thì làm thật vui, dí dỏm, bắt trend, KHÔNG ép sang kiến thức sách giáo khoa!).
2. Vòng Vượt Chướng Ngại Vật ("cnv") — QUY TẮC ĐỘC LẬP & SUY LUẬN ĐA TẦNG (ĐỘ KHÓ OLYMPIA THẬT):
   - TRÁNH các từ khóa quá hiển nhiên/sáo rỗng (như "HỒ CHÍ MINH", "HÀ NỘI", "VIỆT NAM", "TRÁI ĐẤT", "MẶT TRỜI", "CÀ PHÊ") trừ khi chủ đề người dùng ép buộc. Hãy chọn khái niệm/sự kiện/tác phẩm/nhân vật/hiện tượng có chiều sâu tương xứng với độ khó "${difficulty}".
   - Mỗi câu hỏi hàng ngang PHẢI LÀ 1 CÂU HỎI ĐỘC LẬP để tìm ra đáp án của riêng hàng ngang đó — TUYỆT ĐỐI KHÔNG nhắc tới bối cảnh của "mainKeyword" (như "ở vùng biển này", "gắn với nhân vật này", "liên quan đến từ khóa...") bên trong câu hỏi hàng ngang!
   - SUY LUẬN 2-3 TẦNG (KHÔNG LỘ SỚM): Hàng ngang 1 và 2 TUYỆT ĐỐI KHÔNG dùng dấu hiệu nổi tiếng nhất của "mainKeyword" (VD: mainKeyword = "NGUYỄN DU" thì CẤM cho hàng ngang 1 là "TRUYỆN KIỀU"; thay vào đó dùng các chi tiết vệ tinh đa lĩnh vực: "NGHI XUÂN", "LỤC BÁT", "THANH HIÊN", "1765"). Người chơi phải ghép từ 3-4 hàng ngang + mảnh ghép ảnh mới suy luận ra được "mainKeyword".
   - TUYỆT ĐỐI CẤM đáp án hàng ngang chứa bất kỳ từ cốt lõi nào của "mainKeyword" (VD: mainKeyword = "CÀ PHÊ" thì CẤM đáp án "CÀ PHÊ SỮA", "HẠT CÀ PHÊ"; thay vào đó dùng: "BUÔN MA THUỘT", "ROBUSTA", "PHIN", "TÂY NGUYÊN").
   - Bắt buộc cung cấp "imageQuery" bằng tiếng Anh (2-4 từ) mô tả một hình ảnh GỢI Ý GIÁN TIẾP / BỐI CẢNH / BIỂU TƯỢNG liên quan chặt chẽ tới "mainKeyword" (VD: mainKeyword = "NGUYỄN DU" -> "Vietnamese calligraphy brush ink"; mainKeyword = "QUANG HỢP" -> "sunlight green leaf forest"; mainKeyword = "ĐIỆN BIÊN PHỦ" -> "Muong Thanh valley mountains"). Tuyệt đối tránh từ khóa chung chung không liên quan và tránh ảnh có chữ lộ đáp án!
   - Với các câu hỏi Khởi động / Tăng tốc / Về đích: CHỈ điền "imageQuery" (bằng tiếng Anh, 2-4 từ cụ thể, không lộ đáp án) cho câu cần minh họa trực quan (địa danh, tác phẩm, hiện tượng, "CLUE_VIDEO"); câu hỏi chữ/toán/logic thuần túy thì để "imageQuery": "" để không chèn ảnh linh tinh.
3. Vòng Khởi Động ("khoiDong"), Tăng Tốc ("tangToc") và Về Đích ("veDich"): ĐA DẠNG HÓA 5 dạng câu hỏi ("SINGLE", "MULTIPLE", "REORDER", "RANGE", "TYPE_ANSWER"), đảm bảo "options" / "correctOrder" / "correctAnswers" / "rangeCorrect" khớp chuẩn xác.
   - ĐẶC BIỆT CHO KHỞI ĐỘNG ("khoiDong"): Giữ câu hỏi ngắn gọn, nhịp nhanh nhưng vẫn phân bổ đều các dạng (SINGLE, TYPE_ANSWER, MULTIPLE, RANGE, REORDER), tự cân đối thời gian: SINGLE = 15s, MULTIPLE/TYPE_ANSWER/RANGE = 20s, REORDER = 25s.
   - ĐẶC BIỆT CHO TĂNG TỐC ("tangToc"):
     + BẮT BUỘC có ít nhất 1 câu dạng "ĐÂY LÀ GÌ?" kiểu video gợi ý tuần tự: đặt "mediaType": "CLUE_VIDEO", "type": "TYPE_ANSWER", kèm mảng "videoClues" gồm 4-5 dữ kiện ngắn xếp từ khó/trừu tượng đến rõ dần (mỗi dữ kiện mở ra theo thời gian 30s) và "imageQuery" chính xác để làm ảnh nền mờ dần!
     + BẮT BUỘC có ít nhất 1 câu HỎI ĐOÁN QUY LUẬT (tìm số tiếp theo của dãy số, quy luật chữ cái, quy luật logic/biến đổi, đặt "type": "TYPE_ANSWER" hoặc "SINGLE" kèm giải thích quy luật rõ ràng).
4. Vòng Về Đích ("veDich"): mỗi câu PHẢI có 2 phiên bản:
   - Câu chính (mức độ bình thường/vừa phải) dùng khi thí sinh KHÔNG đặt Ngôi sao hy vọng.
   - "starQuestion" (mức độ KHÓ, suy luận sâu hoặc kiến thức chuyên sâu ít người biết) dùng khi thí sinh ĐẶT Ngôi sao hy vọng.
   - Phân bổ gói 20 điểm (timeLimit: 20) và 30 điểm (timeLimit: 30) đều cho mỗi người chơi.
5. CHỐNG TRÙNG LẶP & KIỂM CHỨNG: Mỗi câu hỏi ở cả 4 vòng phải khai thác ý khác nhau hoàn toàn, đáp án chính xác 100%.
6. NGÔN NGỮ TỰ NHIÊN & TÊN RIÊNG CHUẨN: Giữ nguyên tên gốc tiếng Anh/quốc tế cho tên phim, bài hát quốc tế, thuật ngữ quen thuộc; KHÔNG dịch word-by-word tối nghĩa.
7. ${vibeInstruction}
8. ${ANTI_BIAS_CRAFT_RULES}
9. Chỉ trả về JSON thuần túy, không kèm markdown hay bình luận.`;

      const sessionNonce = `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
      const sampledAngles = pickRandomAngles(6);
      const blacklistAns = (req.excludeAnswers || []).slice(0, 60).join(", ");
      const blacklistKw = (req.excludeKeywords || []).slice(0, 15).join(", ");
      const roundTopicsText = req.roundTopics
        ? [
            req.roundTopics.khoiDong ? `- Chủ đề/yêu cầu riêng Vòng 1 (Khởi động): ${req.roundTopics.khoiDong}` : "",
            req.roundTopics.vcnv ? `- Chủ đề/yêu cầu riêng Vòng 2 (VCNV): ${req.roundTopics.vcnv}` : "",
            req.roundTopics.tangToc ? `- Chủ đề/yêu cầu riêng Vòng 3 (Tăng tốc): ${req.roundTopics.tangToc}` : "",
            req.roundTopics.veDich ? `- Chủ đề/yêu cầu riêng Vòng 4 (Về đích): ${req.roundTopics.veDich}` : "",
          ]
            .filter(Boolean)
            .join("\n")
        : "";

      const firstBatchVd = vdCount > 10 ? 6 : vdCount;
      const userPrompt = `Hãy tạo trọn bộ đề thi Đường Lên Đỉnh Olympia 4 vòng hoàn chỉnh cho chủ đề/yêu cầu: "${topic}".
Độ khó: ${difficulty}. Mã phiên tạo đề mới: [Session #${sessionNonce}].

SỐ LƯỢNG CHÍNH XÁC CHO TỪNG VÒNG:
- Vòng 1 (khoiDong): ĐÚNG ${kdCount} câu hỏi phản xạ nhanh, ĐA DẠNG 5 dạng (SINGLE, TYPE_ANSWER, MULTIPLE, RANGE, REORDER), 10 điểm/câu (thời gian tự cân đối: 15s SINGLE, 20s MULTIPLE/TYPE_ANSWER/RANGE, 25s REORDER).
- Vòng 2 (cnv): 1 từ khóa chính (mainKeyword) và ĐÚNG ${cnvRowCount} hàng ngang gợi ý (rows).
- Vòng 3 (tangToc): ĐÚNG ${ttCount} câu hỏi tư duy, sắp xếp, logic, đoán quy luật hoặc video "Đây là gì?" (30 giây/câu, 40 điểm/câu).
- Vòng 4 (veDich): ĐÚNG ${firstBatchVd} câu hỏi chuyên sâu (xen kẽ gói 20 điểm/20 giây và 30 điểm/30 giây).
${roundTopicsText ? `\nCHỦ ĐỀ RIÊNG TỪNG VÒNG:\n${roundTopicsText}\n` : ""}

HƯỚNG KHAI THÁC MỚI CHO PHIÊN NÀY (Ưu tiên các góc nhìn này để KHÔNG lặp câu hỏi cũ):
- Gợi ý mảng kiến thức trọng tâm: ${sampledAngles.join(" • ")}.
- Từ khóa CNV mới lạ, KHÔNG trùng với các từ khóa đã dùng gần đây${blacklistKw ? `: [${blacklistKw}]` : ""}.
${blacklistAns ? `- TUYỆT ĐỐI CẤM lặp lại các đáp án/chủ thể đã xuất hiện ở các đề trước: [${blacklistAns}].\n` : ""}- Tránh các câu hỏi kinh điển quá quen thuộc (Fansipan 3143m, Chiếu dời đô 1010, Sông Nile, Tiến quân ca, Bình Ngô đại cáo...).
- Nếu có câu hỏi Âm nhạc, đặt "mediaType": "YOUTUBE" và cung cấp "musicQuery" dạng "[Tên bài hát] [Ca sĩ] official audio".`;

      // If vdCount > 10, split remaining Về Đích into parallel batch calls (max 12 per call) so token limits never truncate!
      const extraVdBatches: number[] = [];
      let remVd = vdCount - firstBatchVd;
      while (remVd > 0) {
        const batchSize = Math.min(12, remVd);
        extraVdBatches.push(batchSize);
        remVd -= batchSize;
      }

      const mainPromise = callAIProvider(userPrompt, systemPrompt, provider, apiKey, model);
      const extraVdPromises = extraVdBatches.map((batchSize, bIdx) => {
        const vdTopic = req.roundTopics?.veDich || topic;
        const batchAngles = pickRandomAngles(4).join(", ");
        const vdSys = `Bạn là ban cố vấn Olympia. Hãy tạo ĐÚNG ${batchSize} câu hỏi Vòng 4 (Về Đích) hoàn toàn khác nhau, bằng Tiếng Việt, trả về JSON thuần túy dạng: { "veDich": [ ... ] } với cấu trúc mỗi phần tử giống hệt schema veDich (prompt, category, type, mediaType, imageQuery, options, correctAnswer, correctAnswers, acceptedAnswers, correctOrder, rangeMin, rangeMax, rangeCorrect, rangeTolerance, timeLimit: 20 hoặc 30, points: 20 hoặc 30, explanation, VÀ "starQuestion": { prompt, type, options, correctAnswer, correctAnswers, acceptedAnswers, correctOrder, rangeMin, rangeMax, rangeCorrect, rangeTolerance, explanation } là phiên bản câu KHÓ khi đặt Ngôi sao hy vọng).`;
        const vdPrompt = `Tạo ĐÚNG ${batchSize} câu hỏi Về Đích mới lạ (lô #${bIdx + 2}, Session #${sessionNonce}-${bIdx}) cho chủ đề: "${vdTopic}". Độ khó: ${difficulty}. Ưu tiên góc tiếp cận: ${batchAngles}. Đa dạng dạng câu hỏi.${blacklistAns ? ` CẤM lặp lại các đáp án: [${blacklistAns}].` : ""}`;
        return callAIProvider(vdPrompt, vdSys, provider, apiKey, model).catch(() => null);
      });

      const [{ raw: aiRaw, usedProvider }, ...extraVdResults] = await Promise.all([
        mainPromise,
        ...extraVdPromises,
      ]);
      const parsed = cleanAndParseJSON<any>(aiRaw);
      const extraVdItems: any[] = [];
      for (const res of extraVdResults) {
        if (!res?.raw) continue;
        try {
          const p = cleanAndParseJSON<any>(res.raw);
          if (Array.isArray(p?.veDich)) extraVdItems.push(...p.veDich);
          else if (Array.isArray(p?.questions)) extraVdItems.push(...p.questions);
        } catch {}
      }

      if (parsed) {
        const normalizeOlympiaQuestion = (
          q: any,
          round: OlympiaRoundType,
          idPrefix: string,
          idx: number,
          defaultTime: number,
          defaultPoints: number,
          allowStarNested: boolean = true
        ): Question => {
          const qType =
            (round === "KHOI_DONG" || round === "TANG_TOC" || round === "VE_DICH") &&
            (q.type === "MULTIPLE" ||
              q.type === "TYPE_ANSWER" ||
              q.type === "REORDER" ||
              q.type === "RANGE")
              ? q.type
              : "SINGLE";

          const rawOptions: string[] = Array.isArray(q.options)
            ? q.options.map((o: any) => String(o ?? "").trim()).filter(Boolean)
            : [];
          let options: string[] | undefined =
            qType === "SINGLE" || qType === "MULTIPLE" || qType === "REORDER"
              ? rawOptions.slice(0, 4)
              : undefined;

          if (options && (qType === "SINGLE" || qType === "MULTIPLE")) {
            while (options.length < 4) {
              options.push(`Phương án ${options.length + 1}`);
            }
          }

          let correctAnswer = String(q.correctAnswer ?? "").trim();
          let correctAnswers: string[] | undefined;
          let correctOrder: string[] | undefined;
          let rangeMin: number | undefined;
          let rangeMax: number | undefined;
          let rangeCorrect: number | undefined;
          let rangeTolerance: number | undefined;

          if (qType === "SINGLE" && options) {
            const letterMatch = correctAnswer.match(/^([A-D])(?:\.|\))?$/i);
            if (letterMatch) {
              const letterIdx = letterMatch[1].toUpperCase().charCodeAt(0) - 65;
              if (options[letterIdx]) {
                correctAnswer = options[letterIdx];
              }
            } else {
              const exactIdx = options.findIndex(
                (opt) => opt.toLowerCase() === correctAnswer.toLowerCase()
              );
              if (exactIdx !== -1) {
                correctAnswer = options[exactIdx];
              } else if (correctAnswer) {
                options[0] = correctAnswer;
              } else {
                correctAnswer = options[0];
              }
            }
          } else if (qType === "MULTIPLE" && options) {
            const rawMulti = Array.isArray(q.correctAnswers)
              ? q.correctAnswers.map((a: any) => String(a ?? "").trim()).filter(Boolean)
              : [];
            const matched = rawMulti.filter((a: string) =>
              options!.some((o) => o.toLowerCase() === a.toLowerCase())
            );
            const resolvedMulti = matched.length > 0 ? matched : [options[0]];
            correctAnswers = resolvedMulti;
            correctAnswer = resolvedMulti.join(", ");
          } else if (qType === "REORDER") {
            const rawOrder =
              Array.isArray(q.correctOrder) && q.correctOrder.length > 0
                ? q.correctOrder.map((o: any) => String(o ?? "").trim()).filter(Boolean)
                : rawOptions;
            const order = stripReorderSpoilers(rawOrder);
            correctOrder = order;
            options = [...order].sort(() => Math.random() - 0.5);
            correctAnswer = order.join(" ➔ ");
          } else if (qType === "RANGE") {
            const rawCorrect = Number(q.rangeCorrect ?? q.correctAnswer ?? 50);
            rangeCorrect = Number.isFinite(rawCorrect) ? rawCorrect : 50;
            const rawMin = Number(q.rangeMin ?? Math.floor(rangeCorrect * 0.5));
            const rawMax = Number(q.rangeMax ?? Math.ceil(rangeCorrect * 1.5));
            rangeMin = Math.min(rawMin, rangeCorrect);
            rangeMax = Math.max(rawMax, rangeCorrect);
            if (rangeMin === rangeMax) rangeMax = rangeMin + 10;
            rangeTolerance = Math.max(0, Number(q.rangeTolerance ?? 2));
            correctAnswer = String(rangeCorrect);
          }

          const points =
            round === "VE_DICH"
              ? Number(q.points) === 30
                ? 30
                : Number(q.points) === 20
                ? 20
                : defaultPoints
              : defaultPoints;
          const timeLimit =
            round === "VE_DICH"
              ? points === 30
                ? 30
                : 20
              : round === "KHOI_DONG"
              ? getKhoiDongTimeConfig(qType).mainTime
              : defaultTime;

          const cleanClues = Array.isArray(q.videoClues)
            ? q.videoClues.map((c: any) => String(c ?? "").trim()).filter(Boolean)
            : undefined;
          const resolvedMediaType =
            q.mediaType === "YOUTUBE"
              ? "YOUTUBE"
              : q.mediaType === "CLUE_VIDEO" || (cleanClues && cleanClues.length > 0)
              ? "CLUE_VIDEO"
              : "NONE";

          let normalizedStarQuestion: Question["starQuestion"] | undefined;
          if (allowStarNested && round === "VE_DICH" && q.starQuestion && typeof q.starQuestion === "object" && q.starQuestion.prompt) {
            const normStar = normalizeOlympiaQuestion(
              { ...q.starQuestion, category: q.starQuestion.category || q.category },
              "VE_DICH",
              `${idPrefix}-star`,
              idx,
              timeLimit,
              points,
              false
            );
            const { id: _id, round: _r, starQuestion: _sq, ...starRest } = normStar;
            normalizedStarQuestion = starRest;
          }

          return {
            id: `${idPrefix}-${Date.now()}-${idx}`,
            round,
            type: qType,
            prompt: String(q.prompt || `Câu hỏi ${round} #${idx + 1}`).trim(),
            category: String(q.category || topic).trim(),
            options,
            correctAnswer,
            correctAnswers,
            acceptedAnswers:
              qType === "TYPE_ANSWER"
                ? Array.isArray(q.acceptedAnswers)
                  ? q.acceptedAnswers
                  : [correctAnswer]
                : undefined,
            correctOrder,
            rangeMin,
            rangeMax,
            rangeCorrect,
            rangeTolerance,
            ...(q.imageQuery ? { imageQuery: String(q.imageQuery).trim() } : {}),
            ...(cleanClues && cleanClues.length > 0 ? { videoClues: cleanClues } : {}),
            mediaType: resolvedMediaType,
            musicQuery: q.musicQuery,
            youtubeUrl: q.youtubeUrl,
            youtubeStart: q.youtubeStart || 0,
            youtubeEnd: q.youtubeEnd || 30,
            youtubeAutoplay: true,
            timeLimit,
            points,
            explanation: String(q.explanation || "").trim(),
            ...(normalizedStarQuestion ? { starQuestion: normalizedStarQuestion } : {}),
          };
        };

        const kdQuestions: Question[] = Array.isArray(parsed.khoiDong)
          ? parsed.khoiDong.map((q: any, i: number) =>
              normalizeOlympiaQuestion(q, "KHOI_DONG", "ai-kd", i, 10, 10)
            )
          : [];

        const ttQuestions: Question[] = Array.isArray(parsed.tangToc)
          ? parsed.tangToc.map((q: any, i: number) =>
              normalizeOlympiaQuestion(q, "TANG_TOC", "ai-tt", i, 30, 40)
            )
          : [];

        const rawVdList = [
          ...(Array.isArray(parsed.veDich) ? parsed.veDich : []),
          ...extraVdItems,
        ];
        const vdQuestions: Question[] = rawVdList.map((q: any, i: number) =>
          normalizeOlympiaQuestion(q, "VE_DICH", "ai-vd", i, i % 2 === 0 ? 20 : 30, i % 2 === 0 ? 20 : 30)
        );

        // Deduplicate across all rounds AND against recent DB history
        let questions: Question[] = deduplicateQuestions(
          [...kdQuestions, ...ttQuestions, ...vdQuestions],
          req.excludeAnswers
        );

        const countRound = (r: string) => questions.filter((q) => q.round === r).length;
        const missingKd = Math.max(0, kdCount - countRound("KHOI_DONG"));
        const missingTt = Math.max(0, ttCount - countRound("TANG_TOC"));
        const missingVd = Math.max(0, vdCount - countRound("VE_DICH"));

        // If any round is short after deduplication, do 1 focused AI top-up call excluding existing answers
        if (missingKd > 0 || missingTt > 0 || missingVd > 0) {
          try {
            const existingAnswers = [
              ...questions.map((q) => q.correctAnswer),
              ...(req.excludeAnswers || []),
            ]
              .slice(0, 80)
              .join(", ");
            const topUpSys = `Tạo bổ sung câu hỏi Olympia còn thiếu bằng Tiếng Việt, trả về JSON thuần túy { "khoiDong": [...], "tangToc": [...], "veDich": [...] }. TUYỆT ĐỐI KHÔNG lặp lại các đáp án sau: ${existingAnswers}`;
            const topUpPrompt = `Chủ đề: "${topic}", độ khó: ${difficulty}. Tạo bổ sung ĐÚNG: khoiDong=${missingKd} câu, tangToc=${missingTt} câu, veDich=${missingVd} câu.`;
            const { raw: topUpRaw } = await callAIProvider(topUpPrompt, topUpSys, provider, apiKey, model);
            const topUpParsed = cleanAndParseJSON<any>(topUpRaw);
            const extraAll: Question[] = [
              ...(Array.isArray(topUpParsed?.khoiDong)
                ? topUpParsed.khoiDong.map((q: any, i: number) =>
                    normalizeOlympiaQuestion(q, "KHOI_DONG", "ai-kd-top", i, 10, 10)
                  )
                : []),
              ...(Array.isArray(topUpParsed?.tangToc)
                ? topUpParsed.tangToc.map((q: any, i: number) =>
                    normalizeOlympiaQuestion(q, "TANG_TOC", "ai-tt-top", i, 30, 40)
                  )
                : []),
              ...(Array.isArray(topUpParsed?.veDich)
                ? topUpParsed.veDich.map((q: any, i: number) =>
                    normalizeOlympiaQuestion(q, "VE_DICH", "ai-vd-top", i, i % 2 === 0 ? 20 : 30, i % 2 === 0 ? 20 : 30)
                  )
                : []),
            ];
            questions = deduplicateQuestions([...questions, ...extraAll], req.excludeAnswers);
          } catch {}
        }

        // Enforce exact requested counts per round (trim excess or backfill remaining from Smart Fallback)
        if (countRound("KHOI_DONG") < kdCount || countRound("TANG_TOC") < ttCount || countRound("VE_DICH") < vdCount) {
          const fallback = generateSmartFallback(topic, "OLYMPIA", kdCount + cnvRowCount + ttCount + vdCount + 8, difficulty, req.olympiaCounts);
          const addMissing = (round: "KHOI_DONG" | "TANG_TOC" | "VE_DICH", target: number) => {
            const pool = fallback.questions.filter((q) => q.round === round);
            for (const cand of pool) {
              if (countRound(round) >= target) break;
              const merged = deduplicateQuestions([...questions, cand]);
              if (merged.length > questions.length) {
                questions = merged;
              }
            }
          };
          addMissing("KHOI_DONG", kdCount);
          addMissing("TANG_TOC", ttCount);
          addMissing("VE_DICH", vdCount);
        }

        const finalKd = questions.filter((q) => q.round === "KHOI_DONG").slice(0, kdCount);
        const finalTt = questions.filter((q) => q.round === "TANG_TOC").slice(0, ttCount);
        const finalVd = questions
          .filter((q) => q.round === "VE_DICH")
          .slice(0, vdCount)
          .map((q, idx) => {
            const pts = getVeDichSlotPoints(idx % vdConfig.perPlayer, vdConfig.perPlayer);
            return { ...q, points: pts, timeLimit: pts };
          });
        questions = shuffleQuestionOptions([...finalKd, ...finalTt, ...finalVd]);

        // Automatically fetch and attach real YouTube links for music questions in Olympia rounds
        await enrichMusicQuestionsWithYouTube(questions);

        // Automatically attach subject-matched images for all non-video questions in Olympia
        await enrichQuestionsWithImages(questions);

        const finalTitle = String(parsed.title || `Olympia: ${topic}`).trim();
        const finalTopic = String(parsed.topic || topic).trim();
        const finalDifficulty = String(parsed.difficulty || difficulty).trim();
        const mainKeyword = String(parsed.cnv?.mainKeyword || finalTopic)
          .trim()
          .toUpperCase();

        const rawCnvRows = Array.isArray(parsed.cnv?.rows) ? parsed.cnv.rows : [];
        const cnvRows =
          rawCnvRows.length > 0
            ? rawCnvRows.slice(0, cnvRowCount).map((r: any, idx: number) => ({
                rowNumber: idx + 1,
                question: String(r.question || `Gợi ý hàng ngang số ${idx + 1}`).trim(),
                answer: String(r.answer || `GỢI Ý ${idx + 1}`)
                  .trim()
                  .toUpperCase(),
                isRevealed: false,
              }))
            : generateSmartFallback(topic, "OLYMPIA", 18, difficulty, req.olympiaCounts).cnvData!.rows;

        const piecesCount = Math.min(10, Math.max(5, cnvRows.length + 1));
        const cnvImageQuery = String(parsed.cnv?.imageQuery || mainKeyword).trim();
        const cnvImageUrl =
          parsed.cnv?.imageUrl && isValidImageUrl(parsed.cnv.imageUrl)
            ? parsed.cnv.imageUrl
            : await searchImageForKeyword(cnvImageQuery, finalTopic);

        const cnvData: CNVData = {
          mainKeyword,
          imageUrl: cnvImageUrl,
          piecesCount,
          imagePieces: [
            cnvImageUrl,
            getUnsplashImageForQuestion(finalTopic, mainKeyword, 1),
            getUnsplashImageForQuestion(finalTopic, mainKeyword, 2),
            getUnsplashImageForQuestion(finalTopic, mainKeyword, 3),
          ],
          revealedPieces: Array(piecesCount).fill(false),
          rows: cnvRows,
        };

        let finalQuestions = questions;
        let finalCnvData: CNVData = cnvData;
        let fixesCount = 0;
        let highlights: string[] = [];

        if (enableCritic) {
          const reviewed = await reviewAndPolishWithCritic(
            finalQuestions,
            finalCnvData,
            provider,
            apiKey,
            model
          );
          finalQuestions = shuffleQuestionOptions(reviewed.questions);
          if (reviewed.cnvData) finalCnvData = reviewed.cnvData;
          fixesCount = reviewed.fixesCount;
          highlights = reviewed.highlights;
        }

        const providerName = usedProvider === "GEMINI_AI" ? "Google Gemini AI" : "DeepSeek AI";
        const qualityScore = computeLocalQualityScore(finalQuestions, finalCnvData);

        return {
          success: true,
          format: "OLYMPIA",
          title: finalTitle,
          topic: finalTopic,
          difficulty: finalDifficulty as any,
          questions: finalQuestions,
          cnvData: finalCnvData,
          source: usedProvider,
          qualityReport: {
            score: qualityScore,
            criticApplied: enableCritic,
            fixesCount,
            highlights,
          },
          message: `${providerName} đã tạo trọn bộ 4 vòng thi Olympia (${finalKd.length} Khởi động, ${finalCnvData.rows.length} hàng ngang CNV "${finalCnvData.mainKeyword}", ${finalTt.length} Tăng tốc, ${finalVd.length} Về đích)${enableCritic ? ` • Ban cố vấn tinh chỉnh ${fixesCount} điểm` : ""}.`,
        };
      }
    }
  } catch (err: any) {
    console.warn("AI API call failed or no API key, using smart fallback:", err?.message);
  }

  // Smart Fallback Generator (only used when AI API fails or no API key is configured)
  const isLyricsQuiz = /(lời bài hát|điền lời|điền tiếp.*bài hát|đoán.*lời|đoán.*bài hát|v-pop.*lời|vpop.*lời|nhạc.*điền|hát tiếp)/i.test(rawPrompt);
  if (isLyricsQuiz && format === "STANDARD") {
    const verifiedQuestions = getVerifiedMusicQuizQuestions(questionCount);
    return {
      success: true,
      format: "STANDARD",
      title: "Đố Vui Âm Nhạc V-Pop: Điền Tiếp Lời Bài Hát",
      topic: "Âm nhạc V-Pop",
      difficulty,
      questions: verifiedQuestions,
      source: "SMART_FALLBACK",
      message: "AI tạm thời không phản hồi, đã dùng bộ câu hỏi điền lời bài hát dự phòng chuẩn xác.",
    };
  }

  return generateSmartFallback(topic, format, questionCount, difficulty, req.olympiaCounts);
}

function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * Procedural generator with multiple question types (Single, Multiple, Type answer) and images
 * Generates rich mixed knowledge questions (Music, Movies, History, Science, Geography, Sports, Pop culture)
 */
function generateSmartFallback(
  topic: string,
  format: "STANDARD" | "OLYMPIA",
  count: number = 20,
  difficulty: string = "Trung bình",
  olympiaCounts?: OlympiaRoundCounts
): AIGenerateResponse {
  if (format === "STANDARD") {
    const templates: Question[] = [
      {
        id: "fb-m-1",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: "Ca khúc 'Tiến quân ca' - Quốc ca của nước Cộng hòa Xã hội Chủ nghĩa Việt Nam do nhạc sĩ tài hoa nào sáng tác?",
        category: "Âm nhạc",
        mediaType: "YOUTUBE",
        youtubeUrl: "https://www.youtube.com/watch?v=gy7_kS8PJHo",
        youtubeStart: 0,
        youtubeEnd: 30,
        youtubeAutoplay: true,
        imageUrl: "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80",
        options: ["Văn Cao", "Trịnh Công Sơn", "Phạm Tuyên", "Hoàng Vân"],
        correctAnswer: "Văn Cao",
        timeLimit: 20,
        points: 1000,
        explanation: "Nhạc sĩ Văn Cao sáng tác ca khúc 'Tiến quân ca' vào năm 1944.",
      },
      {
        id: "fb-f-1",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: "Bộ phim nào của đạo diễn Christopher Nolan đã xuất sắc giành 7 giải Oscar, bao gồm Phim hay nhất năm 2024?",
        category: "Phim ảnh",
        imageUrl: "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80",
        options: ["Oppenheimer", "Interstellar", "Barbie", "Inception"],
        correctAnswer: "Oppenheimer",
        timeLimit: 20,
        points: 1000,
        explanation: "Oppenheimer tái hiện cuộc đời của nhà vật lý J. Robert Oppenheimer và đại thắng tại Oscar 2024.",
      },
      {
        id: "fb-h-1",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: "Chiến dịch Điện Biên Phủ 'lừng lẫy năm châu, chấn động địa cầu' toàn thắng vào ngày tháng năm nào?",
        category: "Lịch sử",
        imageUrl: "https://images.unsplash.com/photo-1461360370896-922624d12aa1?w=800&auto=format&fit=crop&q=80",
        options: ["07/05/1954", "30/04/1975", "02/09/1945", "19/12/1946"],
        correctAnswer: "07/05/1954",
        timeLimit: 20,
        points: 1000,
        explanation: "Lá cờ Quyết chiến Quyết thắng tung bay trên nóc hầm De Castries vào chiều ngày 07/05/1954.",
      },
      {
        id: "fb-s-1",
        round: "STANDARD" as any,
        type: "MULTIPLE",
        prompt: "Những công nghệ đột phá nào sau đây là trụ cột của cuộc Cách mạng công nghiệp lần thứ tư (4.0)? (Chọn nhiều đáp án)",
        category: "Khoa học & Công nghệ",
        imageUrl: "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800&auto=format&fit=crop&q=80",
        options: [
          "Trí tuệ nhân tạo (AI) và Học máy",
          "Công nghệ chuỗi khối (Blockchain)",
          "Động cơ hơi nước áp suất cao",
          "Internet vạn vật (IoT) và Điện toán đám mây",
        ],
        correctAnswer: "Trí tuệ nhân tạo (AI) và Học máy, Công nghệ chuỗi khối (Blockchain), Internet vạn vật (IoT) và Điện toán đám mây",
        correctAnswers: [
          "Trí tuệ nhân tạo (AI) và Học máy",
          "Công nghệ chuỗi khối (Blockchain)",
          "Internet vạn vật (IoT) và Điện toán đám mây",
        ],
        timeLimit: 25,
        points: 1500,
        explanation: "AI, Blockchain, IoT và Cloud Computing là trụ cột của 4.0; động cơ hơi nước thuộc cách mạng công nghiệp lần thứ nhất.",
      },
      {
        id: "fb-g-1",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: "Dòng sông nào dài nhất thế giới chảy qua khu vực Đông Bắc Châu Phi?",
        category: "Địa lý",
        imageUrl: "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80",
        options: ["Sông Nile", "Sông Amazon", "Sông Dương Tử", "Sông Mississippi"],
        correctAnswer: "Sông Nile",
        timeLimit: 20,
        points: 1000,
        explanation: "Sông Nile có chiều dài xấp xỉ 6.650 km, là cái nôi của nền văn minh Ai Cập cổ đại.",
      },
      {
        id: "fb-sp-1",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: "Đội tuyển bóng đá nam quốc gia nào nắm giữ kỷ lục vô địch FIFA World Cup nhiều lần nhất trong lịch sử?",
        category: "Thể thao",
        imageUrl: "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800&auto=format&fit=crop&q=80",
        options: ["Brazil (5 lần)", "Đức (4 lần)", "Ý (4 lần)", "Argentina (3 lần)"],
        correctAnswer: "Brazil (5 lần)",
        timeLimit: 20,
        points: 1000,
        explanation: "Đội tuyển Brazil (Seleção) đã 5 lần nâng cao cúp vàng World Cup vào các năm 1958, 1962, 1970, 1994 và 2002.",
      },
      {
        id: "fb-t-1",
        round: "STANDARD" as any,
        type: "TYPE_ANSWER",
        prompt: "Ngọn núi cao nhất Việt Nam và toàn bán đảo Đông Dương (3.143m) có tên là gì?",
        category: "Địa lý",
        correctAnswer: "Fansipan",
        acceptedAnswers: ["Fansipan", "Phan Xi Păng", "Phanxipang", "Phan-xi-păng"],
        timeLimit: 25,
        points: 1200,
        explanation: "Đỉnh Fansipan được tôn vinh là 'Nóc nhà Đông Dương', nằm tại Sa Pa, Lào Cai.",
      },
      {
        id: "fb-m-2",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: "Nhạc cụ truyền thống thuần Việt độc đáo chỉ sử dụng duy nhất một dây đàn và cần uốn nốt linh hoạt là?",
        category: "Âm nhạc",
        mediaType: "YOUTUBE",
        youtubeUrl: "https://www.youtube.com/watch?v=kYc5a5Zt2XU",
        youtubeStart: 10,
        youtubeEnd: 40,
        youtubeAutoplay: true,
        options: ["Đàn bầu (Độc huyền cầm)", "Đàn tranh", "Đàn tỳ bà", "Đàn nhị"],
        correctAnswer: "Đàn bầu (Độc huyền cầm)",
        timeLimit: 20,
        points: 1000,
        explanation: "Đàn bầu là nhạc cụ độc đáo của dân tộc Việt Nam, thanh âm ngân vang, da diết.",
      },
      {
        id: "fb-f-2",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: "Tác phẩm điện ảnh nào của đạo diễn James Cameron hiện giữ kỷ lục doanh thu phòng vé toàn cầu cao nhất mọi thời đại?",
        category: "Phim ảnh",
        options: ["Avatar (2009)", "Avengers: Endgame", "Titanic", "Star Wars: The Force Awakens"],
        correctAnswer: "Avatar (2009)",
        timeLimit: 20,
        points: 1000,
        explanation: "Avatar (2009) đã thu về hơn 2,92 tỷ USD trên toàn cầu.",
      },
      {
        id: "fb-s-2",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: "Hành tinh nào trong Hệ Mặt Trời được mệnh danh là 'Hành tinh Đỏ' do bề mặt giàu oxit sắt?",
        category: "Khoa học & Vũ trụ",
        options: ["Sao Hỏa", "Sao Kim", "Sao Mộc", "Sao Thủy"],
        correctAnswer: "Sao Hỏa",
        timeLimit: 15,
        points: 1000,
        explanation: "Sao Hỏa (Mars) có bề mặt phủ đầy bụi oxit sắt rỉ sét, tạo màu đỏ cam đặc trưng.",
      },
      {
        id: "fb-h-2",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: "Triều đại phong kiến nào đã lãnh đạo nhân dân Đại Việt 3 lần đánh thắng quân xâm lược Mông - Nguyên?",
        category: "Lịch sử",
        options: ["Nhà Trần", "Nhà Lý", "Nhà Hậu Lê", "Nhà Tiền Lê"],
        correctAnswer: "Nhà Trần",
        timeLimit: 20,
        points: 1000,
        explanation: "Triều đại nhà Trần với các danh tướng Trần Hưng Đạo, Trần Quang Khải... đã 3 lần đánh bại quân Nguyên Mông (1258, 1285, 1288).",
      },
      {
        id: "fb-sp-2",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: "Thế vận hội Mùa hè hiện đại đầu tiên được tổ chức tại thành phố nào vào năm 1896?",
        category: "Thể thao",
        options: ["Athens (Hy Lạp)", "Paris (Pháp)", "London (Anh)", "Rome (Ý)"],
        correctAnswer: "Athens (Hy Lạp)",
        timeLimit: 20,
        points: 1000,
        explanation: "Athens, Hy Lạp là nơi khai sinh của Thế vận hội hiện đại năm 1896.",
      },
      {
        id: "fb-t-2",
        round: "STANDARD" as any,
        type: "TYPE_ANSWER",
        prompt: "Tên vị vua sáng lập triều Lý và ban hành 'Chiếu dời đô' về Thăng Long năm 1010 là gì?",
        category: "Lịch sử",
        correctAnswer: "Lý Công Uẩn",
        acceptedAnswers: ["Lý Công Uẩn", "Lý Thái Tổ", "Vua Lý Thái Tổ"],
        timeLimit: 25,
        points: 1200,
        explanation: "Vua Lý Thái Tổ (Lý Công Uẩn) dời đô từ Hoa Lư về Đại La và đổi tên thành Thăng Long năm 1010.",
      },
      {
        id: "fb-m-3",
        round: "STANDARD" as any,
        type: "MULTIPLE",
        prompt: "Những tác phẩm âm nhạc bất hủ nào sau đây là của thiên tài soạn nhạc người Đức Ludwig van Beethoven? (Chọn nhiều đáp án)",
        category: "Âm nhạc",
        mediaType: "YOUTUBE",
        youtubeUrl: "https://www.youtube.com/watch?v=jv2W2cZH96g",
        youtubeStart: 0,
        youtubeEnd: 30,
        youtubeAutoplay: true,
        options: [
          "Bản giao hưởng số 5 (Định mệnh)",
          "Bản sonata Ánh trăng (Moonlight Sonata)",
          "Bản Giao hưởng số 9 (Khúc hoan ca)",
          "Hành khúc Thổ Nhĩ Kỳ (Rondo Alla Turca)",
        ],
        correctAnswer: "Bản giao hưởng số 5 (Định mệnh), Bản sonata Ánh trăng (Moonlight Sonata), Bản Giao hưởng số 9 (Khúc hoan ca)",
        correctAnswers: [
          "Bản giao hưởng số 5 (Định mệnh)",
          "Bản sonata Ánh trăng (Moonlight Sonata)",
          "Bản Giao hưởng số 9 (Khúc hoan ca)",
        ],
        timeLimit: 25,
        points: 1500,
        explanation: "Bản giao hưởng số 5, số 9 và Moonlight Sonata là kiệt tác của Beethoven; Hành khúc Thổ Nhĩ Kỳ của Mozart.",
      },
      {
        id: "fb-f-3",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: "Loạt phim hoạt hình nào đạt danh hiệu phim hoạt hình có doanh thu phòng vé toàn cầu cao nhất lịch sử (hơn 1,69 tỷ USD) vào năm 2024?",
        category: "Phim ảnh",
        options: ["Inside Out 2 (Những Mảnh Ghép Cảm Xúc 2)", "Frozen 2", "The Lion King", "Minions"],
        correctAnswer: "Inside Out 2 (Những Mảnh Ghép Cảm Xúc 2)",
        timeLimit: 20,
        points: 1000,
        explanation: "Inside Out 2 của Pixar/Disney đã thiết lập kỷ lục phòng vé lịch sử cho dòng phim hoạt hình trong năm 2024.",
      },
      {
        id: "fb-s-3",
        round: "STANDARD" as any,
        type: "SINGLE",
        prompt: "Ai là nhà khoa học vĩ đại phát minh ra Thuyết tương đối hẹp và Thuyết tương đối rộng với phương trình kinh điển E = mc²?",
        category: "Khoa học",
        options: ["Albert Einstein", "Isaac Newton", "Galileo Galilei", "Stephen Hawking"],
        correctAnswer: "Albert Einstein",
        timeLimit: 20,
        points: 1000,
        explanation: "Albert Einstein công bố Thuyết tương đối, mở ra kỷ nguyên mới cho nền vật lý hiện đại.",
      },
      {
        id: "fb-ro-1",
        round: "STANDARD" as any,
        type: "REORDER",
        prompt: "Sắp xếp thứ tự thời gian xuất hiện của các cuộc Cách mạng công nghiệp từ sớm nhất đến gần đây nhất:",
        category: "Khoa học & Công nghệ",
        imageUrl: "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=800&auto=format&fit=crop&q=80",
        options: [
          "CMCN 4.0: Trí tuệ nhân tạo (AI) & IoT",
          "CMCN 1.0: Cơ khí hóa bằng hơi nước",
          "CMCN 3.0: Máy vi tính & Tự động hóa",
          "CMCN 2.0: Điện năng & Dây chuyền sản xuất",
        ],
        correctOrder: [
          "CMCN 1.0: Cơ khí hóa bằng hơi nước",
          "CMCN 2.0: Điện năng & Dây chuyền sản xuất",
          "CMCN 3.0: Máy vi tính & Tự động hóa",
          "CMCN 4.0: Trí tuệ nhân tạo (AI) & IoT",
        ],
        correctAnswer: "CMCN 1.0 ➔ CMCN 2.0 ➔ CMCN 3.0 ➔ CMCN 4.0",
        timeLimit: 30,
        points: 1500,
        explanation: "Thứ tự 4 cuộc cách mạng công nghiệp: 1.0 (hơi nước 1784) ➔ 2.0 (điện lực 1870) ➔ 3.0 (máy tính 1969) ➔ 4.0 (AI & IoT).",
      },
      {
        id: "fb-rg-1",
        round: "STANDARD" as any,
        type: "RANGE",
        prompt: "Chiến dịch Hồ Chí Minh lịch sử giải phóng hoàn toàn miền Nam thống nhất đất nước diễn ra vào năm nào?",
        category: "Lịch sử",
        imageUrl: "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&auto=format&fit=crop&q=80",
        rangeMin: 1960,
        rangeMax: 1990,
        rangeCorrect: 1975,
        rangeTolerance: 1,
        correctAnswer: "1975",
        timeLimit: 25,
        points: 1200,
        explanation: "Ngày 30/4/1975, Chiến dịch Hồ Chí Minh toàn thắng, giải phóng hoàn toàn miền Nam.",
      },
      {
        id: "fb-rg-2",
        round: "STANDARD" as any,
        type: "RANGE",
        prompt: "Độ cao chuẩn của đỉnh núi Fansipan ('Nóc nhà Đông Dương') là bao nhiêu mét?",
        category: "Địa lý",
        imageUrl: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&auto=format&fit=crop&q=80",
        rangeMin: 2800,
        rangeMax: 3500,
        rangeCorrect: 3143,
        rangeTolerance: 20,
        correctAnswer: "3143",
        timeLimit: 25,
        points: 1200,
        explanation: "Đỉnh Fansipan có độ cao chính xác là 3.143m trên mực nước biển.",
      },
    ];

    const targetCount = Math.min(Math.max(count || 10, 5), 40);
    const questions: Question[] = [];
    const shuffledTemplates = shuffleArray(templates);

    for (let i = 0; i < targetCount; i++) {
      const template = shuffledTemplates[i % shuffledTemplates.length];
      questions.push({
        ...template,
        id: `fb-std-${Date.now()}-${i}`,
        prompt: i >= shuffledTemplates.length ? `[Bổ sung ${i + 1}] ${template.prompt}` : template.prompt,
      });
    }

    // Attach Unsplash images for any fallback question that is not a video
    enrichQuestionsWithImages(questions);

    return {
      success: true,
      format: "STANDARD",
      title: topic ? `Đề Thi: ${topic}` : "Bộ Đề Thi Trí Tuệ Tổng Hợp",
      topic: topic || "Kiến thức tổng hợp",
      difficulty: difficulty || "Trung bình",
      questions,
      source: "SMART_FALLBACK",
      message: `Đã chuẩn bị ${questions.length} câu hỏi kiến thức phong phú đa dạng (Trắc nghiệm, Nhiều đáp án, Điền từ, Sắp xếp, Đoán số).`,
    };
  }

  // Olympia Format Fallback
  const totalCount = Math.max(12, count || 16);
  const kdCount = Math.max(1, olympiaCounts?.khoiDong ?? Math.round((totalCount - 4) * 0.45));
  const ttCount = Math.max(1, olympiaCounts?.tangToc ?? Math.round((totalCount - 4) * 0.28));
  const vdConfig = resolveVeDichGenerationCount(olympiaCounts);
  const vdCount = vdConfig.totalQuestions;

  const kdPool = [
    {
      prompt: "Ca khúc 'Tiến quân ca' do nhạc sĩ nào sáng tác vào năm 1944?",
      category: "Âm nhạc",
      mediaType: "YOUTUBE" as const,
      youtubeUrl: "https://www.youtube.com/watch?v=gy7_kS8PJHo",
      youtubeStart: 0,
      youtubeEnd: 30,
      options: ["Văn Cao", "Trịnh Công Sơn", "Phạm Tuyên", "Hoàng Việt"],
      correctAnswer: "Văn Cao",
    },
    {
      prompt: "Dòng sông nào dài nhất thế giới theo hầu hết tài liệu địa lý hiện nay?",
      category: "Địa lý",
      options: ["Sông Nile", "Sông Amazon", "Sông Dương Tử", "Sông Mê Kông"],
      correctAnswer: "Sông Nile",
    },
    {
      prompt: "Hành tinh nào gần Mặt Trời nhất trong Hệ Mặt Trời?",
      category: "Khoa học & Vũ trụ",
      options: ["Sao Thủy", "Sao Kim", "Sao Hỏa", "Trái Đất"],
      correctAnswer: "Sao Thủy",
    },
    {
      prompt: "Vua Lý Thái Tổ ban Chiếu dời đô về Thăng Long vào năm nào?",
      category: "Lịch sử",
      options: ["Năm 1010", "Năm 938", "Năm 1288", "Năm 1428"],
      correctAnswer: "Năm 1010",
    },
    {
      prompt: "Giải thưởng điện ảnh danh giá bậc nhất thế giới do Viện Hàn lâm Hoa Kỳ trao tặng hàng năm là giải gì?",
      category: "Phim ảnh",
      options: ["Oscar", "Cành cọ Vàng", "Quả cầu Vàng", "BAFTA"],
      correctAnswer: "Oscar",
    },
    {
      prompt: "Đội tuyển bóng đá nào đã 5 lần vô địch FIFA World Cup?",
      category: "Thể thao",
      options: ["Brazil", "Đức", "Ý", "Argentina"],
      correctAnswer: "Brazil",
    },
  ];

  const ttPool = [
    {
      prompt: "Sắp xếp thứ tự ra đời của các phát minh: 1. Động cơ hơi nước, 2. Bóng đèn điện, 3. Máy vi tính cá nhân, 4. Trí tuệ nhân tạo LLM.",
      category: "Khoa học",
      options: ["1 - 2 - 3 - 4", "2 - 1 - 3 - 4", "1 - 3 - 2 - 4", "4 - 3 - 2 - 1"],
      correctAnswer: "1 - 2 - 3 - 4",
    },
    {
      prompt: "Sắp xếp các triều đại phong kiến Việt Nam theo dòng thời gian: 1. Nhà Ngô, 2. Nhà Đinh, 3. Nhà Tiền Lê, 4. Nhà Lý.",
      category: "Lịch sử",
      options: ["1 - 2 - 3 - 4", "2 - 1 - 3 - 4", "1 - 3 - 2 - 4", "4 - 3 - 2 - 1"],
      correctAnswer: "1 - 2 - 3 - 4",
    },
    {
      prompt: "Trong âm nhạc, thứ tự cao độ chuẩn của 7 nốt nhạc cơ bản từ thấp đến cao là gì?",
      category: "Âm nhạc",
      mediaType: "YOUTUBE" as const,
      youtubeUrl: "https://www.youtube.com/watch?v=kYc5a5Zt2XU",
      youtubeStart: 10,
      youtubeEnd: 40,
      options: ["Đồ - Rê - Mi - Pha - Son - La - Si", "Đồ - Mi - Rê - Pha - Son - Si - La", "Rê - Đồ - Mi - Son - Pha - La - Si", "Đồ - Pha - Rê - Mi - Son - La - Si"],
      correctAnswer: "Đồ - Rê - Mi - Pha - Son - La - Si",
    },
    {
      prompt: "Sắp xếp theo thứ tự doanh thu phòng vé toàn cầu từ cao đến thấp: 1. Avatar (2009), 2. Avengers: Endgame, 3. Titanic.",
      category: "Phim ảnh",
      options: ["1 - 2 - 3", "2 - 1 - 3", "3 - 1 - 2", "1 - 3 - 2"],
      correctAnswer: "1 - 2 - 3",
    },
  ];

  const vdPool = [
    {
      prompt: "Chiến dịch Điện Biên Phủ kéo dài trong bao nhiêu ngày đêm cho đến khi toàn thắng?",
      category: "Lịch sử",
      options: ["56 ngày đêm", "50 ngày đêm", "60 ngày đêm", "45 ngày đêm"],
      correctAnswer: "56 ngày đêm",
    },
    {
      prompt: "Thuyết tương đối của Albert Einstein bao gồm hai phần chính: Thuyết tương đối hẹp (1905) và Thuyết tương đối gì vào năm 1915?",
      category: "Khoa học",
      options: ["Thuyết tương đối rộng", "Thuyết tương đối lượng tử", "Thuyết tương đối trường", "Thuyết vũ trụ mở"],
      correctAnswer: "Thuyết tương đối rộng",
    },
    {
      prompt: "Bộ phim nào đoạt giải Phim hay nhất tại Oscar 2024 của đạo diễn Christopher Nolan?",
      category: "Phim ảnh",
      options: ["Oppenheimer", "Dune", "Barbie", "Poor Things"],
      correctAnswer: "Oppenheimer",
    },
    {
      prompt: "Tác phẩm 'Bình Ngô đại cáo' được coi là bản tuyên ngôn độc lập thứ hai của dân tộc do ai sáng tác?",
      category: "Văn hóa & Lịch sử",
      options: ["Nguyễn Trãi", "Lý Thường Kiệt", "Trần Hưng Đạo", "Quang Trung"],
      correctAnswer: "Nguyễn Trãi",
    },
  ];

  const questions: Question[] = [];
  const shuffledKd = shuffleArray(kdPool);
  const shuffledTt = shuffleArray(ttPool);
  const shuffledVd = shuffleArray(vdPool);

  for (let i = 0; i < kdCount; i++) {
    const item = shuffledKd[i % shuffledKd.length];
    questions.push({
      id: `fb-kd-${Date.now()}-${i}`,
      round: "KHOI_DONG",
      prompt: i >= shuffledKd.length ? `[Khởi động ${i + 1}] ${item.prompt}` : item.prompt,
      category: item.category,
      options: item.options,
      correctAnswer: item.correctAnswer,
      mediaType: (item as any).mediaType || "NONE",
      youtubeUrl: (item as any).youtubeUrl,
      youtubeStart: (item as any).youtubeStart || 0,
      youtubeEnd: (item as any).youtubeEnd || 30,
      youtubeAutoplay: true,
      timeLimit: 10,
      points: 10,
      explanation: "Câu hỏi Khởi động kiểm tra phản xạ nhanh.",
    });
  }

  for (let i = 0; i < ttCount; i++) {
    const item = shuffledTt[i % shuffledTt.length];
    questions.push({
      id: `fb-tt-${Date.now()}-${i}`,
      round: "TANG_TOC",
      prompt: i >= shuffledTt.length ? `[Tăng tốc ${i + 1}] ${item.prompt}` : item.prompt,
      category: item.category,
      options: item.options,
      correctAnswer: item.correctAnswer,
      mediaType: (item as any).mediaType || "NONE",
      youtubeUrl: (item as any).youtubeUrl,
      youtubeStart: (item as any).youtubeStart || 0,
      youtubeEnd: (item as any).youtubeEnd || 30,
      youtubeAutoplay: true,
      timeLimit: 30,
      points: 40,
      explanation: "Câu hỏi Tăng tốc thử thách tư duy sắp xếp và quan sát logic.",
    });
  }

  for (let i = 0; i < vdCount; i++) {
    const item = shuffledVd[i % shuffledVd.length];
    const starItem = shuffledVd[(i + 1) % shuffledVd.length];
    const pts = getVeDichSlotPoints(i % vdConfig.perPlayer, vdConfig.perPlayer);
    questions.push({
      id: `fb-vd-${Date.now()}-${i}`,
      round: "VE_DICH",
      prompt: i >= shuffledVd.length ? `[Về đích ${i + 1}] ${item.prompt}` : item.prompt,
      category: item.category,
      options: item.options,
      correctAnswer: item.correctAnswer,
      mediaType: (item as any).mediaType || "NONE",
      youtubeUrl: (item as any).youtubeUrl,
      youtubeStart: (item as any).youtubeStart || 0,
      youtubeEnd: (item as any).youtubeEnd || 30,
      youtubeAutoplay: true,
      timeLimit: pts,
      points: pts,
      explanation: "Câu hỏi Về đích mang tính chất quyết định cục diện trận đấu.",
      starQuestion: {
        type: "SINGLE",
        prompt: `[Ngôi sao hy vọng] ${starItem.prompt}`,
        category: starItem.category,
        options: starItem.options,
        correctAnswer: starItem.correctAnswer,
        timeLimit: pts,
        points: pts,
        explanation: "Câu hỏi Ngôi sao hy vọng nâng cao (nhân đôi điểm số nếu trả lời đúng).",
      },
    });
  }

  const cnvData: CNVData = {
    mainKeyword: topic.toUpperCase() || "ĐƯỜNG LÊN ĐỈNH VINH QUANG",
    imageUrl: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80",
    piecesCount: 5,
    imagePieces: [
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&auto=format&fit=crop&q=80",
      "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=600&auto=format&fit=crop&q=80",
    ],
    revealedPieces: [false, false, false, false, false],
    rows: [
      { rowNumber: 1, question: `Gợi ý 1: Ca khúc Quốc ca Việt Nam là tác phẩm của nhạc sĩ...?`, answer: "VĂN CAO", isRevealed: false },
      { rowNumber: 2, question: `Gợi ý 2: Bộ phim đoạt 7 giải Oscar 2024 mang tên nhà vật lý...?`, answer: "OPPENHEIMER", isRevealed: false },
      { rowNumber: 3, question: `Gợi ý 3: Triều đại lãnh đạo 3 lần đại phá quân Nguyên Mông?`, answer: "NHÀ TRẦN", isRevealed: false },
      { rowNumber: 4, question: `Gợi ý 4: Đội bóng 5 lần chạm tay vào cúp vàng World Cup?`, answer: "BRAZIL", isRevealed: false },
    ],
  };

  // Attach Unsplash images for any Olympia fallback question that is not a video
  enrichQuestionsWithImages(questions);

  return {
    success: true,
    format: "OLYMPIA",
    title: topic ? `Olympia: ${topic}` : "Đường Lên Đỉnh Olympia Trí Tuệ",
    topic: topic || "Đường Lên Đỉnh Olympia",
    difficulty: difficulty || "Trung bình",
    questions,
    cnvData,
    source: "SMART_FALLBACK",
    message: `Đã tạo bộ đề 4 vòng Olympia (${questions.length} câu) với kiến thức hỗn hợp phong phú.`,
  };
}
