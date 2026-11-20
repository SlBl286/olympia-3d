import { Question, CNVData, OlympiaRoundType } from "@/features/questions/types";
import { searchYouTubeVideo } from "./youtube";
import { extractYouTubeId, isValidImageUrl } from "./media";
import { getUnsplashImageForQuestion } from "./unsplash";
import { getVerifiedMusicQuizQuestions } from "./vpop-music-database";

export type AIProvider = "DEEPSEEK" | "GEMINI";

export interface AIGenerateRequest {
  prompt?: string;
  userPrompt?: string;
  topic?: string;
  format?: "STANDARD" | "OLYMPIA";
  questionCount?: number;
  difficulty?: "Dễ" | "Trung bình" | "Khó" | "Chuyên sâu";
  provider?: AIProvider;
  apiKey?: string;
  model?: string;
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
      // If already has a valid youtubeUrl with 11-char ID, keep it
      if (q.youtubeUrl && extractYouTubeId(q.youtubeUrl)) {
        q.mediaType = "YOUTUBE";
        q.youtubeAutoplay = true;
        q.youtubeStart = q.youtubeStart ?? 20;
        q.youtubeEnd = q.youtubeEnd ?? (q.youtubeStart + 18);
        if (
          q.explanationMediaType === "YOUTUBE" ||
          q.explanationYoutubeStart !== undefined ||
          /(lời bài hát|điền tiếp|hát tiếp)/i.test(q.prompt)
        ) {
          q.explanationMediaType = "YOUTUBE";
          q.explanationYoutubeUrl = q.youtubeUrl;
          if (q.explanationYoutubeStart === undefined) {
            // Chiếu lại từ trước điểm cắt 4 giây để có đà hát tiếp câu bị khuyết
            q.explanationYoutubeStart = Math.max(0, q.youtubeEnd - 4);
            q.explanationYoutubeEnd = q.youtubeEnd + 14;
          }
        }
        return;
      }

      // Query from AI musicQuery or question prompt
      let query = q.musicQuery || q.prompt;
      // Clean query: remove prompt framing words so search finds clean music videos
      query = query
        .replace(/(Lắng nghe đoạn nhạc sau và|chọn câu hát tiếp theo|điền tiếp lời bài hát|trong bài|của|Điền từ còn thiếu vào chỗ trống:?)/gi, " ")
        .replace(/lyric\s*video|lyrics|vietsub|karaoke/gi, " ")
        .replace(/[?":\[\]]/g, " ")
        .trim();

      // TUYỆT ĐỐI KHÔNG TÌM LYRIC VIDEO (tránh lộ lời trên màn hình)!
      // Ưu tiên bản "official audio" để người chơi chỉ nghe nhạc, không chép chữ
      if (!/audio/i.test(query)) {
        query = `${query} official audio`;
      }

      try {
        const yt = await searchYouTubeVideo(query);
        if (yt && yt.url) {
          q.mediaType = "YOUTUBE";
          q.youtubeUrl = yt.url;
          q.youtubeStart = q.youtubeStart ?? 20;
          q.youtubeEnd = q.youtubeEnd ?? (q.youtubeStart + 18);
          q.youtubeAutoplay = true;

          // Connect explanation continuation video for lyrics guessing
          if (
            q.explanationMediaType === "YOUTUBE" ||
            q.explanationYoutubeStart !== undefined ||
            /(lời bài hát|điền tiếp|hát tiếp)/i.test(q.prompt)
          ) {
            q.explanationMediaType = "YOUTUBE";
            q.explanationYoutubeUrl = yt.url;
            if (q.explanationYoutubeStart === undefined) {
              // Chiếu lại từ trước điểm cắt 4 giây để có trớn nhạc và đối chiếu đáp án
              q.explanationYoutubeStart = Math.max(0, q.youtubeEnd - 4);
              q.explanationYoutubeEnd = q.youtubeEnd + 14;
            }
          }
        }
      } catch (err) {
        console.warn("Could not enrich question with YouTube:", query, err);
      }
    })
  );
}

/**
 * Automatically attach high-quality Unsplash images for any question that is not a video
 */
function enrichQuestionsWithImages(questions: Question[]): void {
  questions.forEach((q, idx) => {
    // If it's already a YouTube video or has youtubeUrl, leave as YOUTUBE
    if (q.mediaType === "YOUTUBE" || q.youtubeUrl) {
      return;
    }

    // If it doesn't have a valid image URL, attach an Unsplash image matching category & prompt
    if (!q.imageUrl || !isValidImageUrl(q.imageUrl)) {
      q.mediaType = "IMAGE";
      q.imageUrl = getUnsplashImageForQuestion(q.category, q.prompt, idx);
      q.imageEffect = "NONE";
    }
  });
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
 * Generate questions using DeepSeek API, Google Gemini API, or smart local fallback
 */
export async function generateQuizQuestionsWithAI(
  req: AIGenerateRequest
): Promise<AIGenerateResponse> {
  const rawPrompt = req.prompt?.trim() || req.userPrompt?.trim() || req.topic?.trim() || "Kiến thức tổng hợp";

  // Auto-detect format from prompt if not explicitly specified
  const isOlympiaRequested =
    req.format === "OLYMPIA" ||
    /(đường lên đỉnh olympia|vòng thi olympia|4 vòng thi|chướng ngại vật|vượt chướng ngại vật|vcnv|khởi động.*về đích)/i.test(rawPrompt);
  const format: "STANDARD" | "OLYMPIA" = isOlympiaRequested ? "OLYMPIA" : (req.format || "STANDARD");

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

  // Check if prompt specifically asks for "Điền tiếp lời bài hát" / "Đoán lời bài hát"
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
      message: "Đã tạo bộ câu hỏi điền lời bài hát từ kho dữ liệu chuẩn xác 100% lời gốc & bản Official Audio không lộ lyrics",
    };
  }

  // Try calling real DeepSeek or Gemini API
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
- "RANGE": Ước lượng con số / mốc năm / thanh trượt. Cung cấp "rangeMin", "rangeMax", "rangeCorrect", "rangeTolerance" (sai số cho phép ±1 hoặc ±2)

4. QUY TẮC ĐẶC BIỆT KHI CÂU HỎI LÀ ÂM NHẠC HOẶC ĐIỀN TIẾP LỜI BÀI HÁT:
Nếu prompt hoặc câu hỏi liên quan đến Âm nhạc, đoán bài hát, điền tiếp lời bài hát:
- "prompt": BẮT BUỘC trích dẫn CHÍNH XÁC 100% từng từ câu hát gốc dẫn dắt và chỗ trống [ ? ] (TUYỆT ĐỐI KHÔNG TỰ BỊA LỜI BÀI HÁT HOẶC TRÍCH LỆCH LỜI):
  Ví dụ: "Lắng nghe đoạn nhạc và chọn câu hát tiếp theo vào chỗ trống [ ? ] trong bài 'Nơi Này Có Anh' của Sơn Tùng M-TP:\n\"Cầm tay anh, dựa vai anh, kề bên anh nơi này có anh / Gió mang câu tình ca, ngàn ánh sao vụt qua / Nhẹ ôm lấy em... [ ? ]\""
- "type": "SINGLE" hoặc "TYPE_ANSWER"
- "category": "Âm nhạc"
- "mediaType": "YOUTUBE"
- "musicQuery": "[Tên bài hát] [Tên ca sĩ] official audio" (BẮT BUỘC TÌM BẢN OFFICIAL AUDIO, TUYỆT ĐỐI KHÔNG DÙNG LYRIC VIDEO VÌ SẼ LỘ CHỮ TRÊN MÀN HÌNH!)
- "youtubeStart": Giây bắt đầu câu hát dẫn dắt (thường 20 - 45s hoặc đoạn điệp khúc nổi tiếng)
- "youtubeEnd": Giây CHÍNH XÁC ngắt tạm dừng bài hát ngay trước từ/câu cần đoán! (Thời lượng clip từ 12 - 20 giây để người chơi nghe vừa vặn)
- "explanationMediaType": "YOUTUBE"
- "explanationYoutubeStart": Giây phát lại đoạn giải thích (bắt đầu từ trước điểm ngắt 4 giây: youtubeEnd - 4 để có đà nhạc bắt tai)
- "explanationYoutubeEnd": Giây kết thúc sau khi ca sĩ đã hát xong câu đáp án đúng (thường là youtubeEnd + 14)
- "correctAnswer": Câu hát tiếp theo CHUẨN XÁC 100% theo bản gốc của ca sĩ, không được tự ý sửa chữ.
- "explanation": "Lời bài hát chính xác tiếp theo: '...' - Trích ca khúc [Tên bài hát] sáng tác bởi [Nhạc sĩ]..."

5. QUY TẮC GIẢI THÍCH CHI TIẾT ("explanation"):
Mọi câu hỏi BẮT BUỘC có trường "explanation" giải thích cặn kẽ vì sao đáp án đúng, nguồn gốc bối cảnh hoặc kiến thức mở rộng thú vị.
- Điểm số "points": 1000 - 1500đ.
- Thời gian "timeLimit": 20 - 30 giây.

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
      "rangeTolerance": 2,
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

        const questions: Question[] = parsed.questions.map((q, idx) => {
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

          let correctAnswer = q.correctAnswer || "";
          if (type === "REORDER") {
            const order = Array.isArray(q.correctOrder) && q.correctOrder.length > 0 ? q.correctOrder : q.options || [];
            correctAnswer = order.join(" ➔ ");
          } else if (type === "RANGE") {
            correctAnswer = String(q.rangeCorrect ?? q.correctAnswer ?? 50);
          } else if (!correctAnswer && q.options) {
            correctAnswer = q.options[0];
          }

          return {
            id: `ai-std-${Date.now()}-${idx}`,
            round: "STANDARD" as any,
            type,
            prompt: q.prompt,
            category: q.category || finalTopic,
            options: (type === "SINGLE" || type === "MULTIPLE" || type === "REORDER")
              ? (Array.isArray(q.options) ? q.options : ["A", "B", "C", "D"])
              : undefined,
            correctAnswer,
            correctAnswers: type === "MULTIPLE"
              ? (Array.isArray(q.correctAnswers) ? q.correctAnswers : [correctAnswer])
              : undefined,
            acceptedAnswers: type === "TYPE_ANSWER"
              ? (Array.isArray(q.acceptedAnswers) ? q.acceptedAnswers : [correctAnswer])
              : undefined,
            correctOrder: type === "REORDER"
              ? (Array.isArray(q.correctOrder) ? q.correctOrder : q.options)
              : undefined,
            rangeMin: type === "RANGE" ? (q.rangeMin ?? 0) : undefined,
            rangeMax: type === "RANGE" ? (q.rangeMax ?? 100) : undefined,
            rangeCorrect: type === "RANGE" ? (q.rangeCorrect ?? Number(correctAnswer) ?? 50) : undefined,
            rangeTolerance: type === "RANGE" ? (q.rangeTolerance ?? 1) : undefined,
            mediaType: q.mediaType === "YOUTUBE" ? "YOUTUBE" : "NONE",
            musicQuery: q.musicQuery,
            imageUrl: q.imageUrl,
            youtubeUrl: q.youtubeUrl,
            youtubeStart: q.youtubeStart || 15,
            youtubeEnd: q.youtubeEnd || 30,
            youtubeAutoplay: true,
            explanationMediaType: q.explanationMediaType || (q.mediaType === "YOUTUBE" ? "YOUTUBE" : undefined),
            explanationImageUrl: q.explanationImageUrl,
            explanationYoutubeUrl: q.explanationYoutubeUrl,
            explanationYoutubeStart: q.explanationYoutubeStart,
            explanationYoutubeEnd: q.explanationYoutubeEnd,
            timeLimit: q.timeLimit || 20,
            points: q.points || 1000,
            explanation: q.explanation || "",
          };
        });

        // 1. Automatically fetch and attach real YouTube links for music questions
        await enrichMusicQuestionsWithYouTube(questions);

        // 2. Automatically attach high-quality Unsplash images for all non-video questions
        enrichQuestionsWithImages(questions);

        const providerName = usedProvider === "GEMINI_AI" ? "Google Gemini AI" : "DeepSeek AI";

        return {
          success: true,
          format: "STANDARD",
          title: finalTitle,
          topic: finalTopic,
          difficulty: finalDifficulty as any,
          questions,
          source: usedProvider,
          message: `${providerName} đã tự động biên soạn thành công ${questions.length} câu hỏi theo yêu cầu: "${rawPrompt}".`,
        };
      }
    } else {
      // Format OLYMPIA
      const systemPrompt = `Bạn là ban cố vấn của chương trình Đường Lên Đỉnh Olympia.
Hãy biên soạn một gói thi Olympia hoàn chỉnh bằng Tiếng Việt theo chủ đề được yêu cầu.
Đầu ra BẮT BUỘC là 1 đối tượng JSON có cấu trúc chính xác sau:
{
  "khoiDong": [
    {
      "prompt": "Câu hỏi Khởi động nhanh",
      "category": "Lĩnh vực",
      "mediaType": "NONE" hoặc "YOUTUBE",
      "musicQuery": "Tên bài hát - Nghệ sĩ (nếu là câu hỏi Âm nhạc)",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "A",
      "timeLimit": 10,
      "points": 10,
      "explanation": "Giải thích"
    }
  ],
  "cnv": {
    "mainKeyword": "TỪ KHÓA CHƯỚNG NGẠI VẬT VIẾT HOA",
    "rows": [
      {
        "rowNumber": 1,
        "question": "Câu hỏi hàng ngang 1",
        "answer": "TỪ ĐÁP ÁN 1",
        "isRevealed": false
      }
    ]
  },
  "tangToc": [
    {
      "prompt": "Câu hỏi Tăng tốc quan sát tư duy",
      "category": "Lĩnh vực",
      "mediaType": "NONE" hoặc "YOUTUBE",
      "musicQuery": "Tên bài hát - Nghệ sĩ (nếu là câu hỏi Âm nhạc)",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "A",
      "timeLimit": 30,
      "points": 40,
      "explanation": "Giải thích"
    }
  ],
  "veDich": [
    {
      "prompt": "Câu hỏi Về đích sâu sắc",
      "category": "Lĩnh vực",
      "mediaType": "NONE" hoặc "YOUTUBE",
      "musicQuery": "Tên bài hát - Nghệ sĩ (nếu là câu hỏi Âm nhạc)",
      "options": ["A", "B", "C", "D"],
      "correctAnswer": "A",
      "timeLimit": 20,
      "points": 20,
      "explanation": "Giải thích"
    }
  ]
}
Chỉ trả về JSON thuần túy.`;

      const totalCount = Math.max(15, questionCount);
      const kdCount = Math.max(6, Math.round((totalCount - 4) * 0.45));
      const ttCount = Math.max(4, Math.round((totalCount - 4) * 0.28));
      const vdCount = Math.max(4, totalCount - 4 - kdCount - ttCount);

      const sessionNonce = `${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
      const userPrompt = `Hãy tạo gói thi Đường Lên Đỉnh Olympia hoàn chỉnh cho chủ đề: "${topic}".
Tổng cộng khoảng ${totalCount} câu hỏi. Độ khó: ${difficulty}. Mã phiên tạo đề mới: [Session #${sessionNonce}].

YÊU CẦU ĐỘC ĐÁO & TRÁNH TRÙNG LẶP:
- Đây là một gói đề hoàn toàn mới. TUYỆT ĐỐI KHÔNG lặp lại các câu hỏi hoặc từ khóa chướng ngại vật phổ biến đã từng tạo trước đây.
- Khai thác các câu hỏi mới mẻ, mở rộng kiến thức thú vị, kịch tính, chuẩn format Olympia.

Bao gồm:
- ${kdCount} câu Khởi Động
- 1 Chướng Ngại Vật với 4 hàng ngang và 1 từ khóa chính
- ${ttCount} câu Tăng Tốc
- ${vdCount} câu Về Đích (gồm các câu 20 điểm và 30 điểm).
LƯU Ý VỀ KIẾN THỨC HỖN HỢP:
- Phân bổ đa dạng các lĩnh vực: Âm nhạc (bài hát, ca sĩ, nhạc cụ), Phim ảnh & Điện ảnh (phim kinh điển, diễn viên, Oscar), Lịch sử, Khoa học & Vũ trụ, Địa lý, Thể thao và Văn hóa đời sống!
- Đối với các câu hỏi Âm nhạc, BẮT BUỘC đặt "mediaType": "YOUTUBE" và cung cấp trường "musicQuery" chứa tên bài hát để hệ thống tự động gắn video YouTube!`;

      const { raw: aiRaw, usedProvider } = await callAIProvider(
        userPrompt,
        systemPrompt,
        provider,
        apiKey,
        model
      );
      const parsed = cleanAndParseJSON<any>(aiRaw);

      if (parsed) {
        const questions: Question[] = [];

        // Add Khoi Dong
        if (Array.isArray(parsed.khoiDong)) {
          parsed.khoiDong.forEach((q: any, i: number) => {
            questions.push({
              id: `ai-kd-${Date.now()}-${i}`,
              round: "KHOI_DONG",
              prompt: q.prompt,
              category: q.category || topic,
              options: Array.isArray(q.options) ? q.options : ["A", "B", "C", "D"],
              correctAnswer: q.correctAnswer || (q.options ? q.options[0] : ""),
              mediaType: q.mediaType === "YOUTUBE" ? "YOUTUBE" : "NONE",
              musicQuery: q.musicQuery,
              youtubeUrl: q.youtubeUrl,
              youtubeStart: q.youtubeStart || 0,
              youtubeEnd: q.youtubeEnd || 30,
              youtubeAutoplay: true,
              timeLimit: 10,
              points: 10,
              explanation: q.explanation || "",
            });
          });
        }

        // Add Tang Toc
        if (Array.isArray(parsed.tangToc)) {
          parsed.tangToc.forEach((q: any, i: number) => {
            questions.push({
              id: `ai-tt-${Date.now()}-${i}`,
              round: "TANG_TOC",
              prompt: q.prompt,
              category: q.category || topic,
              options: Array.isArray(q.options) ? q.options : ["A", "B", "C", "D"],
              correctAnswer: q.correctAnswer || (q.options ? q.options[0] : ""),
              mediaType: q.mediaType === "YOUTUBE" ? "YOUTUBE" : "NONE",
              musicQuery: q.musicQuery,
              youtubeUrl: q.youtubeUrl,
              youtubeStart: q.youtubeStart || 0,
              youtubeEnd: q.youtubeEnd || 30,
              youtubeAutoplay: true,
              timeLimit: 30,
              points: 40,
              explanation: q.explanation || "",
            });
          });
        }

        // Add Ve Dich
        if (Array.isArray(parsed.veDich)) {
          parsed.veDich.forEach((q: any, i: number) => {
            questions.push({
              id: `ai-vd-${Date.now()}-${i}`,
              round: "VE_DICH",
              prompt: q.prompt,
              category: q.category || topic,
              options: Array.isArray(q.options) ? q.options : ["A", "B", "C", "D"],
              correctAnswer: q.correctAnswer || (q.options ? q.options[0] : ""),
              mediaType: q.mediaType === "YOUTUBE" ? "YOUTUBE" : "NONE",
              musicQuery: q.musicQuery,
              youtubeUrl: q.youtubeUrl,
              youtubeStart: q.youtubeStart || 0,
              youtubeEnd: q.youtubeEnd || 30,
              youtubeAutoplay: true,
              timeLimit: q.timeLimit || 20,
              points: q.points || (i % 2 === 0 ? 20 : 30),
              explanation: q.explanation || "",
            });
          });
        }

        // Automatically fetch and attach real YouTube links for music questions in Olympia rounds
        await enrichMusicQuestionsWithYouTube(questions);

        // Automatically attach high-quality Unsplash images for all non-video questions in Olympia
        enrichQuestionsWithImages(questions);

        const cnvData: CNVData = {
          mainKeyword: parsed.cnv?.mainKeyword || topic.toUpperCase(),
          imageUrl:
            parsed.cnv?.imageUrl ||
            "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80",
          piecesCount: parsed.cnv?.piecesCount || 5,
          imagePieces: [
            "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=600&auto=format&fit=crop&q=80",
            "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=600&auto=format&fit=crop&q=80",
          ],
          revealedPieces: [false, false, false, false, false],
          rows:
            parsed.cnv?.rows?.map((r: any, idx: number) => ({
              rowNumber: idx + 1,
              question: r.question || `Gợi ý số ${idx + 1}`,
              answer: r.answer || `GỢI Ý ${idx + 1}`,
              isRevealed: false,
            })) || [],
        };

        const providerName = usedProvider === "GEMINI_AI" ? "Google Gemini AI" : "DeepSeek AI";

        const finalTitle = parsed.title || topic;
        const finalTopic = parsed.topic || topic;
        const finalDifficulty = parsed.difficulty || difficulty;

        return {
          success: true,
          format: "OLYMPIA",
          title: finalTitle,
          topic: finalTopic,
          difficulty: finalDifficulty as any,
          questions,
          cnvData,
          source: usedProvider,
          message: `${providerName} đã tạo trọn bộ 4 vòng thi Olympia cho chủ đề "${finalTopic}".`,
        };
      }
    }
  } catch (err: any) {
    console.warn("AI API call failed or no API key, using smart fallback:", err?.message);
  }

  // Smart Fallback Generator
  return generateSmartFallback(topic, format, questionCount, difficulty);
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
  difficulty: string = "Trung bình"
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
  const totalCount = Math.min(40, Math.max(12, count || 16));
  const kdCount = Math.max(4, Math.round((totalCount - 4) * 0.45));
  const ttCount = Math.max(3, Math.round((totalCount - 4) * 0.28));
  const vdCount = Math.max(3, totalCount - 4 - kdCount - ttCount);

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
      timeLimit: 20,
      points: i % 2 === 0 ? 20 : 30,
      explanation: "Câu hỏi Về đích mang tính chất quyết định cục diện trận đấu.",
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
