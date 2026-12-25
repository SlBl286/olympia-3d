import { query } from "./db";
import { McpAuthUser } from "./mcp-auth";
import { Question, CNVData } from "@/features/questions/types";
import { searchYouTubeVideo, verifyYouTubeEmbeddable } from "./youtube";
import { searchStrictImageForKeyword, searchImageForKeyword } from "./unsplash";
import { extractYouTubeId } from "./media";
import { normalizeQuizText, normalizeCnvAnswer, shuffleQuestionOptions, getKhoiDongTimeConfig } from "./utils";
import { SAMPLE_ROOM_IDS } from "@/data/defaultRooms";

const SUPPORTED_PROTOCOL_VERSIONS = ["2025-03-26", "2024-11-05"];
const DEFAULT_PROTOCOL_VERSION = "2025-03-26";

interface JsonRpcRequest {
  jsonrpc: "2.0";
  id?: string | number | null;
  method: string;
  params?: Record<string, any>;
}

interface JsonRpcResponse {
  jsonrpc: "2.0";
  id: string | number | null;
  result?: any;
  error?: {
    code: number;
    message: string;
    data?: any;
  };
}

const SERVER_INSTRUCTIONS = `You are connected to the Olympia 3D Quiz Platform MCP Server for a specific user account.
Workflow for creating high-quality quizzes without touching code:
1. Call 'get_used_content' first to avoid duplicating existing answers or VCNV main keywords in the database.
2. When adding YouTube music/video questions, call 'search_youtube' to get a REAL, verified embeddable YouTube URL (never invent video IDs).
3. When adding visual questions (IMAGE / CLUE_VIDEO / VCNV master image), call 'search_image' to obtain a real working photo URL.
4. Optionally call 'validate_quiz' to lint the draft (checks schema, duplicate answers, VCNV consistency, option balance).
5. Call 'create_quiz' (or 'update_quiz') to save directly to the user's account in PostgreSQL.

Formats:
- OLYMPIA: 4 rounds -> KHOI_DONG (10-12 fast questions, 10pts), VUOT_CNV (defined in cnvData: 4-5 rows + 1 mainKeyword + master imageUrl), TANG_TOC (4 questions: logic/pattern, REORDER, BLUR/PIXEL image, CLUE_VIDEO with 4-5 progressive videoClues, 40pts), VE_DICH (default 14 questions for 4-7 players × 2 questions/player; or maxPlayers × veDichPerPlayer if specified; IDENTICAL point package per player: 2/player -> [20pt/20s, 30pt/30s] alternating, 3/player -> [20pt/20s, 20pt/20s, 30pt/30s]; each question should include a harder starQuestion for Ngôi sao hy vọng; TYPE_ANSWER / SINGLE / RANGE / MULTIPLE).
- STANDARD: Kahoot-style mixed rounds (round: "STANDARD") with rich question types: SINGLE, MULTIPLE, TYPE_ANSWER, REORDER, RANGE, plus IMAGE (NONE/BLUR/PIXEL) and YOUTUBE media.`;

const QUIZ_SCHEMA_DOC = `# Olympia 3D Quiz Schema Reference

## Quiz Object (create_quiz / update_quiz)
- title: string (required)
- topic: string (required)
- format: "STANDARD" | "OLYMPIA" (default: "STANDARD")
- difficulty: "Dễ" | "Trung bình" | "Khó" | "Chuyên sâu" (default: "Trung bình")
- timePerQuestion: number (seconds, default: 20)
- isPublic: boolean (default: true; set false for private quiz in user's account)
- questions: Question[] (required, non-empty)
- cnvData?: CNVData (required when format === "OLYMPIA")

## Question Object
- id?: string (auto-generated if omitted)
- round: "KHOI_DONG" | "VUOT_CNV" | "TANG_TOC" | "VE_DICH" | "STANDARD"
- type: "SINGLE" | "MULTIPLE" | "TYPE_ANSWER" | "REORDER" | "RANGE" (default: "SINGLE")
- category?: string (e.g., "Khoa học", "Lịch sử", "Địa lý", "Âm nhạc", "Văn học", "Toán học", "Đời sống")
- prompt: string (required)
- options?: string[] (required for SINGLE [4 items], MULTIPLE [4 items], REORDER [3-5 items])
- correctAnswer: string (required; for MULTIPLE, comma-separated or primary; for REORDER, "A -> B -> C"; for RANGE, string of rangeCorrect)
- correctAnswers?: string[] (required for MULTIPLE: 2-3 exact items from options)
- acceptedAnswers?: string[] (helpful variants/synonyms for TYPE_ANSWER, e.g., ["TP HCM", "Sài Gòn"])
- correctOrder?: string[] (required for REORDER: exact ordered items matching options)
- rangeMin?: number, rangeMax?: number, rangeCorrect?: number, rangeTolerance?: number (required for RANGE)
- rangeTiers?: { tolerance: number; ratio: number }[] (optional tiered scoring for RANGE)
- timeLimit: number (seconds: Khởi động 15-20s, Tăng tốc 30s, Về đích matches points: 20s for 20pt & 30s for 30pt, Standard 15-30s)
- points: number (Khởi động 10, Tăng tốc 40, Về đích strictly 20 or 30 with identical package per player: 2/player -> [20, 30] repeating, 3/player -> [20, 20, 30] repeating; Standard 1000)
- explanation?: string (concise, insightful 1-2 sentence explanation)
- mediaType?: "NONE" | "IMAGE" | "YOUTUBE" | "CLUE_VIDEO"
- imageUrl?: string (for IMAGE)
- imageEffect?: "NONE" | "BLUR" | "PIXEL" (great for Tăng Tốc / visual guessing)
- videoClues?: string[] (4-5 progressive image URLs for CLUE_VIDEO "Đây là gì?", from vague to clear)
- youtubeUrl?: string, youtubeStart?: number, youtubeEnd?: number, youtubeAutoplay?: boolean, youtubeSpoilerMask?: boolean
- starQuestion?: Omit<Question, "id" | "round" | "starQuestion"> (for VE_DICH: harder question variant shown when player activates Ngôi sao hy vọng)
- explanationMediaType?: "NONE" | "IMAGE" | "YOUTUBE"
- explanationImageUrl?: string, explanationYoutubeUrl?: string, explanationYoutubeStart?: number, explanationYoutubeEnd?: number

## CNVData Object (for OLYMPIA Vượt Chướng Ngại Vật)
- mainKeyword: string (UPPERCASE Vietnamese keyword, e.g., "CON ĐƯỜNG TƠ LỤA")
- imageUrl: string (1 master photo URL revealed piece-by-piece)
- piecesCount: number (usually rows.length + 1, e.g. 5 or 6)
- imagePieces?: string[] (auto-filled from [imageUrl] if omitted)
- revealedPieces?: boolean[] (auto-filled with false[] of length piecesCount if omitted)
- rows: Array<{ rowNumber: number; question: string; answer: string; isRevealed?: boolean }> (4-5 clue rows whose answers logically connect to mainKeyword)
`;

const MCP_TOOLS = [
  {
    name: "get_account_info",
    description:
      "Get the authenticated Olympia 3D user account profile (userId, username, email) and quiz counts.",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "list_quizzes",
    description:
      "List quiz sets from the Olympia 3D database. Use scope='my' for quizzes owned by this account, 'public' for public quizzes, or 'all' for public + this account's private quizzes.",
    inputSchema: {
      type: "object",
      properties: {
        scope: {
          type: "string",
          enum: ["my", "public", "all"],
          description: "Filter scope (default: 'my')",
        },
        limit: {
          type: "number",
          description: "Maximum number of quizzes to return (1-50, default: 20)",
        },
      },
    },
  },
  {
    name: "get_quiz",
    description:
      "Fetch the full details (metadata, all questions, and cnvData) of a specific quiz by its ID.",
    inputSchema: {
      type: "object",
      properties: {
        quizId: {
          type: "string",
          description: "The ID of the quiz to retrieve",
        },
      },
      required: ["quizId"],
    },
  },
  {
    name: "get_used_content",
    description:
      "Get recently used correct answers and VCNV main keywords from the database so you never repeat old questions or keywords when generating a new quiz.",
    inputSchema: {
      type: "object",
      properties: {
        quizLimit: {
          type: "number",
          description: "Number of recent quizzes to scan (default: 20, max: 50)",
        },
      },
    },
  },
  {
    name: "search_youtube",
    description:
      "Search YouTube for a real, public, embeddable video (verified via oEmbed) for music or video quiz questions. Filters out lyric/karaoke/cover videos when possible.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Search query (e.g., 'Sơn Tùng M-TP Lạc Trôi official MV')",
        },
        answerHint: {
          type: "string",
          description: "Optional answer text to detect if the video title spoils the answer",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "search_image",
    description:
      "Search Wikipedia / Wikimedia Commons for a real high-resolution photo URL (filtering out SVGs, flags, maps, icons). Useful for IMAGE questions, CLUE_VIDEO frames, and VCNV master images.",
    inputSchema: {
      type: "object",
      properties: {
        query: {
          type: "string",
          description: "Descriptive image search query (English or Vietnamese, e.g., 'Silk Road desert caravan' or 'Vịnh Hạ Long')",
        },
        strict: {
          type: "boolean",
          description: "If true, returns null when no exact photo is found instead of falling back to curated Unsplash (default: true)",
        },
        fallbackCategory: {
          type: "string",
          description: "Fallback category if strict=false (e.g., 'Khoa học', 'Lịch sử', 'Địa lý')",
        },
      },
      required: ["query"],
    },
  },
  {
    name: "validate_quiz",
    description:
      "Dry-run quality check & schema linter for a draft quiz before saving. Checks schema validity, duplicate answers against DB, VCNV consistency, question type requirements, and missing explanations.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string" },
        topic: { type: "string" },
        format: { type: "string", enum: ["STANDARD", "OLYMPIA"] },
        difficulty: { type: "string" },
        questions: { type: "array", items: { type: "object" } },
        cnvData: { type: "object" },
        veDichPerPlayer: {
          type: "number",
          description: "Questions per player in Về Đích for point-package validation (default: 2 -> [20, 30] per player)",
        },
      },
      required: ["title", "topic", "questions"],
    },
  },
  {
    name: "create_quiz",
    description:
      "Create and save a new quiz directly to the authenticated user's Olympia 3D account in PostgreSQL. Supports both OLYMPIA (4 rounds + VCNV) and STANDARD formats.",
    inputSchema: {
      type: "object",
      properties: {
        title: { type: "string", description: "Quiz title" },
        topic: { type: "string", description: "Quiz topic / subtitle" },
        format: {
          type: "string",
          enum: ["STANDARD", "OLYMPIA"],
          description: "Quiz format (default: 'STANDARD')",
        },
        difficulty: {
          type: "string",
          enum: ["Dễ", "Trung bình", "Khó", "Chuyên sâu"],
          description: "Difficulty level (default: 'Trung bình')",
        },
        timePerQuestion: {
          type: "number",
          description: "Default time limit per question in seconds (default: 20)",
        },
        isPublic: {
          type: "boolean",
          description: "True for public quiz visible to everyone, false for private quiz only in this account (default: true)",
        },
        questions: {
          type: "array",
          description: "Array of Question objects (see olympia://schema/quiz resource for full field details)",
          items: { type: "object" },
        },
        cnvData: {
          type: "object",
          description: "Required for OLYMPIA format: { mainKeyword, imageUrl, piecesCount, rows: [{ rowNumber, question, answer }] }",
        },
        veDichPerPlayer: {
          type: "number",
          description: "Questions per player in Về Đích (default: 2). Enforces identical per-player point packages (2 -> [20, 30], 3 -> [20, 20, 30]) with timeLimit matching points.",
        },
        autoShuffleOptions: {
          type: "boolean",
          description: "Automatically shuffle multiple-choice options to avoid answer-position bias (default: true)",
        },
        verifyMedia: {
          type: "boolean",
          description: "Verify YouTube links via oEmbed before saving and warn on any broken links (default: false)",
        },
      },
      required: ["title", "topic", "questions"],
    },
  },
  {
    name: "update_quiz",
    description:
      "Update an existing quiz owned by the authenticated user. Only quizzes belonging to this account can be modified.",
    inputSchema: {
      type: "object",
      properties: {
        quizId: { type: "string", description: "ID of the quiz to update" },
        title: { type: "string" },
        topic: { type: "string" },
        format: { type: "string", enum: ["STANDARD", "OLYMPIA"] },
        difficulty: { type: "string", enum: ["Dễ", "Trung bình", "Khó", "Chuyên sâu"] },
        timePerQuestion: { type: "number" },
        isPublic: { type: "boolean" },
        questions: { type: "array", items: { type: "object" } },
        cnvData: { type: "object" },
        veDichPerPlayer: {
          type: "number",
          description: "Questions per player in Về Đích (default: 2) for equal per-player point normalization",
        },
        autoShuffleOptions: { type: "boolean", description: "Default: false on update to preserve intentional ordering unless requested" },
      },
      required: ["quizId"],
    },
  },
  {
    name: "delete_quiz",
    description:
      "Permanently delete a quiz owned by the authenticated user.",
    inputSchema: {
      type: "object",
      properties: {
        quizId: { type: "string", description: "ID of the quiz to delete" },
      },
      required: ["quizId"],
    },
  },
];

const MCP_PROMPTS = [
  {
    name: "create_olympia_quiz",
    description:
      "Step-by-step blueprint for crafting a TV-broadcast quality 4-round Đường Lên Đỉnh Olympia quiz and saving it directly to your account.",
    arguments: [
      {
        name: "theme",
        description: "Optional theme or focus (e.g., 'Tổng hợp', 'Khoa học & Vũ trụ', 'Lịch sử & Văn hóa Việt Nam')",
        required: false,
      },
      {
        name: "difficulty",
        description: "Difficulty level: Dễ | Trung bình | Khó | Chuyên sâu",
        required: false,
      },
      {
        name: "vibe",
        description: "Style vibe: OLYMPIA_PRO | TECH_OFFICE | GENZ_POP | PARTY_FUN | DEEP_EXPERT",
        required: false,
      },
      {
        name: "isPublic",
        description: "true for Public, false for Private",
        required: false,
      },
    ],
  },
  {
    name: "create_standard_quiz",
    description:
      "Blueprint for crafting a fun, interactive Kahoot-style Standard quiz with mixed question mechanics (SINGLE, MULTIPLE, TYPE_ANSWER, REORDER, RANGE, YouTube, Blurred Image).",
    arguments: [
      {
        name: "topic",
        description: "Main topic of the quiz",
        required: true,
      },
      {
        name: "questionCount",
        description: "Number of questions (e.g., 12 or 15)",
        required: false,
      },
    ],
  },
];

const MCP_RESOURCES = [
  {
    uri: "olympia://schema/quiz",
    name: "Olympia 3D Quiz & Question Schema",
    description: "Complete specification of Question types, media fields, and VCNV data structure.",
    mimeType: "text/markdown",
  },
  {
    uri: "olympia://account/me",
    name: "Authenticated Account Profile",
    description: "Current user account details connected via this MCP token.",
    mimeType: "application/json",
  },
];

function sanitizeCnvData(rawCnv: any): CNVData | undefined {
  if (!rawCnv || typeof rawCnv !== "object") return undefined;
  const rows = Array.isArray(rawCnv.rows)
    ? rawCnv.rows.map((r: any, idx: number) => ({
        rowNumber: Number(r.rowNumber) || idx + 1,
        question: String(r.question || "").trim(),
        answer: String(r.answer || "").trim().toUpperCase(),
        isRevealed: false,
      }))
    : [];

  const piecesCount = Number(rawCnv.piecesCount) || Math.max(5, rows.length + 1);
  const imageUrl = typeof rawCnv.imageUrl === "string" ? rawCnv.imageUrl.trim() : undefined;
  const imagePieces =
    Array.isArray(rawCnv.imagePieces) && rawCnv.imagePieces.length > 0
      ? rawCnv.imagePieces
      : imageUrl
        ? [imageUrl]
        : [];

  return {
    mainKeyword: String(rawCnv.mainKeyword || "").trim().toUpperCase(),
    imageUrl,
    piecesCount,
    imagePieces,
    revealedPieces: Array(piecesCount).fill(false),
    rows,
  };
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

function sanitizeQuestions(
  rawQuestions: any[],
  format: string,
  defaultTime: number,
  veDichPerPlayer = 2,
  isNestedStar = false
): Question[] {
  const safePerPlayer = Math.max(1, Math.floor(Number(veDichPerPlayer) || 2));
  let veDichIdx = 0;

  return rawQuestions.map((q, idx) => {
    const round =
      q.round ||
      (format === "STANDARD" ? "STANDARD" : "KHOI_DONG");
    const type = q.type || "SINGLE";
    const defaultPoints =
      round === "TANG_TOC" ? 40 : round === "VE_DICH" ? 20 : round === "STANDARD" ? 1000 : 10;

    let resolvedPoints = Number(q.points) > 0 ? Number(q.points) : defaultPoints;
    let resolvedTimeLimit =
      Number(q.timeLimit) > 0
        ? Number(q.timeLimit)
        : round === "KHOI_DONG"
        ? getKhoiDongTimeConfig(type).mainTime
        : defaultTime;

    if (round === "VE_DICH" && !isNestedStar) {
      const slotPts = getVeDichSlotPoints(veDichIdx % safePerPlayer, safePerPlayer);
      veDichIdx += 1;
      resolvedPoints = slotPts;
      resolvedTimeLimit = slotPts;
    }

    const clean: Question = {
      id: typeof q.id === "string" && q.id.trim() ? q.id.trim() : `mcp-q-${Date.now()}-${idx + 1}`,
      round,
      type,
      prompt: String(q.prompt || "").trim(),
      correctAnswer: String(q.correctAnswer ?? "").trim(),
      timeLimit: resolvedTimeLimit,
      points: resolvedPoints,
      category: q.category ? String(q.category).trim() : "Tổng hợp",
      explanation: q.explanation ? String(q.explanation).trim() : "",
      mediaType: q.mediaType || "NONE",
    };

    if (Array.isArray(q.options)) clean.options = q.options.map((o: any) => String(o));
    if (Array.isArray(q.correctAnswers)) clean.correctAnswers = q.correctAnswers.map((o: any) => String(o));
    if (Array.isArray(q.acceptedAnswers)) clean.acceptedAnswers = q.acceptedAnswers.map((o: any) => String(o));
    if (Array.isArray(q.correctOrder)) clean.correctOrder = q.correctOrder.map((o: any) => String(o));

    if (q.rangeMin !== undefined) clean.rangeMin = Number(q.rangeMin);
    if (q.rangeMax !== undefined) clean.rangeMax = Number(q.rangeMax);
    if (q.rangeCorrect !== undefined) clean.rangeCorrect = Number(q.rangeCorrect);
    if (q.rangeTolerance !== undefined) clean.rangeTolerance = Number(q.rangeTolerance);
    if (Array.isArray(q.rangeTiers)) clean.rangeTiers = q.rangeTiers;

    if (q.imageUrl) clean.imageUrl = String(q.imageUrl).trim();
    if (q.imageEffect) clean.imageEffect = q.imageEffect;
    if (q.imageQuery) clean.imageQuery = String(q.imageQuery).trim();
    if (Array.isArray(q.videoClues)) clean.videoClues = q.videoClues.map((u: any) => String(u).trim()).filter(Boolean);

    if (q.youtubeUrl) clean.youtubeUrl = String(q.youtubeUrl).trim();
    if (q.youtubeStart !== undefined) clean.youtubeStart = Number(q.youtubeStart);
    if (q.youtubeEnd !== undefined) clean.youtubeEnd = Number(q.youtubeEnd);
    if (q.youtubeAutoplay !== undefined) clean.youtubeAutoplay = Boolean(q.youtubeAutoplay);
    if (q.youtubeSpoilerMask !== undefined) clean.youtubeSpoilerMask = Boolean(q.youtubeSpoilerMask);
    if (q.musicQuery) clean.musicQuery = String(q.musicQuery).trim();

    if (q.explanationMediaType) clean.explanationMediaType = q.explanationMediaType;
    if (q.explanationImageUrl) clean.explanationImageUrl = String(q.explanationImageUrl).trim();
    if (q.explanationYoutubeUrl) clean.explanationYoutubeUrl = String(q.explanationYoutubeUrl).trim();
    if (q.explanationYoutubeStart !== undefined) clean.explanationYoutubeStart = Number(q.explanationYoutubeStart);
    if (q.explanationYoutubeEnd !== undefined) clean.explanationYoutubeEnd = Number(q.explanationYoutubeEnd);

    // Ensure RANGE has correctAnswer stringified if omitted
    if (clean.type === "RANGE" && !clean.correctAnswer && clean.rangeCorrect !== undefined) {
      clean.correctAnswer = String(clean.rangeCorrect);
    }

    // Ensure REORDER has options if only correctOrder provided
    if (clean.type === "REORDER" && clean.correctOrder && (!clean.options || clean.options.length === 0)) {
      clean.options = [...clean.correctOrder].sort(() => Math.random() - 0.5);
    }

    if (!isNestedStar && round === "VE_DICH" && q.starQuestion && typeof q.starQuestion === "object" && q.starQuestion.prompt) {
      const [sanitizedStar] = sanitizeQuestions(
        [{ ...q.starQuestion, round: "VE_DICH", points: clean.points, timeLimit: clean.timeLimit }],
        "OLYMPIA",
        defaultTime,
        safePerPlayer,
        true
      );
      if (sanitizedStar) {
        const { id: _id, round: _r, ...starRest } = sanitizedStar;
        clean.starQuestion = starRest;
      }
    }

    return clean;
  });
}

async function fetchUsedContent(limit = 20): Promise<{ usedAnswers: Set<string>; usedKeywords: Set<string> }> {
  const safeLimit = Math.min(Math.max(1, Number(limit) || 20), 50);
  const res = await query("SELECT questions, cnv_data FROM quizzes ORDER BY created_at DESC LIMIT $1", [safeLimit]);
  const usedAnswers = new Set<string>();
  const usedKeywords = new Set<string>();

  for (const row of res.rows || []) {
    const cnv = typeof row.cnv_data === "string" ? JSON.parse(row.cnv_data) : row.cnv_data;
    if (cnv?.mainKeyword) usedKeywords.add(String(cnv.mainKeyword).trim());

    const qs = typeof row.questions === "string" ? JSON.parse(row.questions) : row.questions;
    if (Array.isArray(qs)) {
      for (const q of qs) {
        if (q?.correctAnswer && String(q.correctAnswer).trim().length > 1) {
          usedAnswers.add(String(q.correctAnswer).trim());
        }
      }
    }
  }

  return { usedAnswers, usedKeywords };
}

async function lintQuizDraft(args: {
  title?: string;
  topic?: string;
  format?: string;
  questions?: any[];
  cnvData?: any;
  verifyMedia?: boolean;
  veDichPerPlayer?: number;
}): Promise<{ valid: boolean; errors: string[]; warnings: string[]; score: number }> {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!args.title || !String(args.title).trim()) errors.push("Thiếu tiêu đề bộ đề (title).");
  if (!args.topic || !String(args.topic).trim()) errors.push("Thiếu chủ đề bộ đề (topic).");
  if (!Array.isArray(args.questions) || args.questions.length === 0) {
    errors.push("Danh sách câu hỏi (questions) phải là mảng không rỗng.");
    return { valid: false, errors, warnings, score: 0 };
  }

  const format = args.format || "STANDARD";
  const { usedAnswers, usedKeywords } = await fetchUsedContent(20);
  const normUsedAnswers = new Set(Array.from(usedAnswers).map((a) => normalizeQuizText(a)));
  const normUsedKeywords = new Set(Array.from(usedKeywords).map((k) => normalizeCnvAnswer(k)));

  const seenInDraft = new Set<string>();

  if (format === "OLYMPIA") {
    if (!args.cnvData || !args.cnvData.mainKeyword || !Array.isArray(args.cnvData.rows) || args.cnvData.rows.length < 3) {
      warnings.push("Bộ đề OLYMPIA nên có cnvData đầy đủ với mainKeyword và 4–5 hàng ngang.");
    } else {
      const normKw = normalizeCnvAnswer(String(args.cnvData.mainKeyword));
      if (normUsedKeywords.has(normKw)) {
        warnings.push(`Từ khóa VCNV "${args.cnvData.mainKeyword}" đã từng xuất hiện trong DB gần đây.`);
      }
      if (!args.cnvData.imageUrl) {
        warnings.push("VCNV chưa có imageUrl (ảnh nền chính cho 5–6 mảnh ghép).");
      }
      // Check VCNV spoiler leak: row answer sharing core words with mainKeyword
      const kwTokens = normalizeQuizText(String(args.cnvData.mainKeyword))
        .split(" ")
        .filter((t) => t.length >= 2);
      for (const row of args.cnvData.rows) {
        const normRowAns = normalizeQuizText(String(row?.answer || ""));
        const leaked = kwTokens.find((tok) => normRowAns.split(" ").includes(tok));
        if (leaked) {
          warnings.push(
            `VCNV hàng ngang #${row?.rowNumber}: đáp án "${row?.answer}" bị trùng từ "${leaked}" với từ khóa chính "${args.cnvData.mainKeyword}".`
          );
        }
      }
    }
  }

  for (let i = 0; i < args.questions.length; i++) {
    const q = args.questions[i];
    const label = `Câu #${i + 1}`;
    const qType = q.type || "SINGLE";

    if (!q.prompt || !String(q.prompt).trim()) {
      errors.push(`${label}: Thiếu nội dung câu hỏi (prompt).`);
    }

    if (qType === "SINGLE") {
      if (!Array.isArray(q.options) || q.options.length < 2) {
        errors.push(`${label} (SINGLE): Cần mảng options có ít nhất 2 phương án (khuyên dùng 4).`);
      } else if (!q.options.includes(q.correctAnswer)) {
        errors.push(`${label} (SINGLE): correctAnswer "${q.correctAnswer}" không khớp chính xác với bất kỳ phần tử nào trong options.`);
      } else if (q.options.length === 4) {
        const avgLen = q.options.reduce((s: number, o: string) => s + String(o).length, 0) / 4;
        const ansLen = String(q.correctAnswer).length;
        if (ansLen > avgLen * 1.9 && ansLen > 24) {
          warnings.push(`${label} (SINGLE): Đáp án đúng dài hơn hẳn các phương án nhiễu (dễ lộ đáp án), nên cân bằng độ dài 4 phương án.`);
        }
      }
    } else if (qType === "MULTIPLE") {
      if (!Array.isArray(q.options) || q.options.length < 3) {
        errors.push(`${label} (MULTIPLE): Cần mảng options có 4 phương án.`);
      }
      if (!Array.isArray(q.correctAnswers) || q.correctAnswers.length < 2) {
        errors.push(`${label} (MULTIPLE): Cần mảng correctAnswers có ít nhất 2 đáp án đúng.`);
      }
    } else if (qType === "REORDER") {
      if (!Array.isArray(q.correctOrder) || q.correctOrder.length < 3) {
        errors.push(`${label} (REORDER): Cần mảng correctOrder có ít nhất 3 mục.`);
      } else {
        const hasSpoiler = q.correctOrder.some((item: any) =>
          /[\(\[]\s*(?:năm\s*)?\d{2,4}[^\)\]]*[\)\]]|^\s*\d+\s*[.)]\s+/i.test(String(item || ""))
        );
        if (hasSpoiler) {
          warnings.push(
            `${label} (REORDER): Không ghi kèm năm, số thứ tự hoặc số liệu trong các mục sắp xếp (tránh lộ đáp án).`
          );
        }
      }
    } else if (qType === "RANGE") {
      if (q.rangeMin === undefined || q.rangeMax === undefined || q.rangeCorrect === undefined) {
        errors.push(`${label} (RANGE): Cần rangeMin, rangeMax và rangeCorrect.`);
      } else if (Number(q.rangeCorrect) < Number(q.rangeMin) || Number(q.rangeCorrect) > Number(q.rangeMax)) {
        errors.push(`${label} (RANGE): rangeCorrect (${q.rangeCorrect}) nằm ngoài khoảng [${q.rangeMin}, ${q.rangeMax}].`);
      }
    } else if (qType === "TYPE_ANSWER") {
      if (!q.correctAnswer || !String(q.correctAnswer).trim()) {
        errors.push(`${label} (TYPE_ANSWER): Thiếu correctAnswer.`);
      }
    }

    if (!q.explanation || String(q.explanation).trim().length < 5) {
      warnings.push(`${label}: Thiếu hoặc quá ngắn phần giải thích (explanation).`);
    }

    if (q.mediaType === "CLUE_VIDEO" && (!Array.isArray(q.videoClues) || q.videoClues.length < 3)) {
      warnings.push(`${label} (CLUE_VIDEO): Nên có 4–5 ảnh gợi ý trong videoClues.`);
    }

    if (args.verifyMedia && q.youtubeUrl) {
      const vid = extractYouTubeId(String(q.youtubeUrl));
      if (!vid || !(await verifyYouTubeEmbeddable(vid))) {
        warnings.push(`${label}: Link YouTube "${q.youtubeUrl}" không hợp lệ hoặc không cho phép nhúng (oEmbed failed).`);
      }
    }

    const normAns = normalizeQuizText(String(q.correctAnswer || ""));
    if (normAns.length >= 4) {
      if (seenInDraft.has(normAns)) {
        warnings.push(`${label}: Đáp án "${q.correctAnswer}" bị lặp lại ngay trong bộ đề này.`);
      }
      seenInDraft.add(normAns);
      if (normUsedAnswers.has(normAns)) {
        warnings.push(`${label}: Đáp án "${q.correctAnswer}" đã xuất hiện trong các bộ đề gần đây trong DB.`);
      }
    }

    if (q.round === "VE_DICH") {
      const pts = Number(q.points);
      if (pts !== 20 && pts !== 30) {
        warnings.push(
          `${label} (VE_DICH): Điểm Về Đích phải là 20 hoặc 30 (hiện tại: ${q.points ?? "chưa đặt"}); khi lưu sẽ tự động chuẩn hóa theo gói từng người chơi.`
        );
      } else if (q.timeLimit !== undefined && Number(q.timeLimit) !== pts) {
        warnings.push(
          `${label} (VE_DICH): Thời gian câu ${pts}đ nên là ${pts}s (hiện tại: ${q.timeLimit}s).`
        );
      }
      if (!q.starQuestion || typeof q.starQuestion !== "object" || !String(q.starQuestion.prompt || "").trim()) {
        warnings.push(
          `${label} (VE_DICH): Nên bổ sung starQuestion (câu hỏi khó hơn khi thí sinh đặt Ngôi sao hy vọng).`
        );
      }
    }
  }

  // Validate Về Đích per-player point package parity
  const vdQuestions = args.questions.filter((q) => q?.round === "VE_DICH");
  if (vdQuestions.length > 0) {
    const perPlayer = Math.max(1, Math.floor(Number(args.veDichPerPlayer) || 2));
    const expectedPattern = Array.from({ length: perPlayer }, (_, s) => getVeDichSlotPoints(s, perPlayer));
    const playerTotals: number[] = [];
    for (let start = 0; start + perPlayer <= vdQuestions.length; start += perPlayer) {
      const slice = vdQuestions.slice(start, start + perPlayer);
      const total = slice.reduce((sum, q) => sum + (Number(q?.points) || 20), 0);
      playerTotals.push(total);
    }
    if (playerTotals.length > 1 && new Set(playerTotals).size > 1) {
      warnings.push(
        `VE_DICH: Tổng điểm các lượt thí sinh chưa đều (${playerTotals.join("đ / ")}đ). Nên chia đều theo mẫu [${expectedPattern.join(", ")}] cho mỗi người chơi (${perPlayer} câu/người); khi lưu hệ thống sẽ tự chuẩn hóa.`
      );
    }
  }

  const penalty = errors.length * 25 + warnings.length * 4;
  const score = Math.max(0, Math.min(100, 100 - penalty));

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    score,
  };
}

async function executeTool(
  toolName: string,
  args: Record<string, any>,
  user: McpAuthUser
): Promise<{ text: string; isError?: boolean }> {
  switch (toolName) {
    case "get_account_info": {
      const statsRes = await query(
        `SELECT
           COUNT(*)::int AS total,
           COUNT(*) FILTER (WHERE is_public = true)::int AS public_count,
           COUNT(*) FILTER (WHERE is_public = false)::int AS private_count
         FROM quizzes
         WHERE user_id = $1`,
        [user.id]
      );
      const stats = statsRes.rows[0] || { total: 0, public_count: 0, private_count: 0 };
      return {
        text: JSON.stringify(
          {
            userId: user.id,
            username: user.username,
            email: user.email,
            avatar: user.avatar,
            quizzes: {
              totalOwned: stats.total,
              publicCount: stats.public_count,
              privateCount: stats.private_count,
            },
          },
          null,
          2
        ),
      };
    }

    case "list_quizzes": {
      const scope = args.scope || "my";
      const limit = Math.min(Math.max(1, Number(args.limit) || 20), 50);

      let sql =
        "SELECT id, user_id, title, topic, format, difficulty, time_per_question, is_public, questions, cnv_data, created_at FROM quizzes";
      const params: any[] = [];

      if (scope === "my") {
        sql += " WHERE user_id = $1";
        params.push(user.id);
      } else if (scope === "public") {
        sql += " WHERE is_public = true";
      } else {
        sql += " WHERE is_public = true OR user_id = $1";
        params.push(user.id);
      }

      sql += ` ORDER BY created_at DESC LIMIT $${params.length + 1}`;
      params.push(limit);

      const res = await query(sql, params);
      const items = res.rows
        .filter((row) => !SAMPLE_ROOM_IDS.includes(row.id))
        .map((row) => {
          const qs = typeof row.questions === "string" ? JSON.parse(row.questions) : row.questions;
          const cnv = row.cnv_data
            ? typeof row.cnv_data === "string"
              ? JSON.parse(row.cnv_data)
              : row.cnv_data
            : null;
          return {
            id: row.id,
            title: row.title,
            topic: row.topic,
            format: row.format,
            difficulty: row.difficulty,
            isPublic: row.is_public,
            isOwner: row.user_id === user.id,
            questionCount: Array.isArray(qs) ? qs.length : 0,
            cnvKeyword: cnv?.mainKeyword || null,
            createdAt: row.created_at,
          };
        });

      return {
        text: JSON.stringify({ count: items.length, scope, quizzes: items }, null, 2),
      };
    }

    case "get_quiz": {
      const quizId = String(args.quizId || "").trim();
      if (!quizId) return { text: "Thiếu tham số quizId.", isError: true };

      const res = await query("SELECT * FROM quizzes WHERE id = $1", [quizId]);
      if (!res.rowCount || res.rowCount === 0) {
        return { text: `Không tìm thấy bộ đề với id "${quizId}".`, isError: true };
      }

      const row = res.rows[0];
      if (!row.is_public && row.user_id !== user.id) {
        return { text: "Bạn không có quyền xem bộ đề riêng tư này.", isError: true };
      }

      return {
        text: JSON.stringify(
          {
            id: row.id,
            userId: row.user_id,
            isOwner: row.user_id === user.id,
            title: row.title,
            topic: row.topic,
            format: row.format,
            difficulty: row.difficulty,
            timePerQuestion: row.time_per_question,
            isPublic: row.is_public,
            questions: typeof row.questions === "string" ? JSON.parse(row.questions) : row.questions,
            cnvData: row.cnv_data
              ? typeof row.cnv_data === "string"
                ? JSON.parse(row.cnv_data)
                : row.cnv_data
              : undefined,
            createdAt: row.created_at,
          },
          null,
          2
        ),
      };
    }

    case "get_used_content": {
      const { usedAnswers, usedKeywords } = await fetchUsedContent(args.quizLimit || 20);
      return {
        text: JSON.stringify(
          {
            usedCnvKeywords: Array.from(usedKeywords),
            usedAnswersCount: usedAnswers.size,
            usedAnswersSample: Array.from(usedAnswers).slice(0, 150),
          },
          null,
          2
        ),
      };
    }

    case "search_youtube": {
      const q = String(args.query || "").trim();
      if (!q) return { text: "Thiếu tham số query.", isError: true };
      const result = await searchYouTubeVideo(q, args.answerHint ? String(args.answerHint) : undefined);
      if (!result) {
        return {
          text: JSON.stringify({
            found: false,
            message: `Không tìm thấy video YouTube công khai có thể nhúng cho từ khóa "${q}".`,
          }),
        };
      }
      return {
        text: JSON.stringify({ found: true, ...result }, null, 2),
      };
    }

    case "search_image": {
      const q = String(args.query || "").trim();
      if (!q) return { text: "Thiếu tham số query.", isError: true };
      const strict = args.strict !== false;
      const url = strict
        ? await searchStrictImageForKeyword(q)
        : await searchImageForKeyword(q, args.fallbackCategory ? String(args.fallbackCategory) : undefined);

      return {
        text: JSON.stringify(
          {
            found: Boolean(url),
            imageUrl: url,
            query: q,
          },
          null,
          2
        ),
      };
    }

    case "validate_quiz": {
      const lint = await lintQuizDraft({
        title: args.title,
        topic: args.topic,
        format: args.format,
        questions: args.questions,
        cnvData: args.cnvData,
        verifyMedia: false,
        veDichPerPlayer: args.veDichPerPlayer,
      });
      return {
        text: JSON.stringify(lint, null, 2),
      };
    }

    case "create_quiz": {
      const format = args.format === "OLYMPIA" ? "OLYMPIA" : "STANDARD";
      const timePerQuestion = Number(args.timePerQuestion) > 0 ? Number(args.timePerQuestion) : 20;
      const difficulty = args.difficulty ? String(args.difficulty) : "Trung bình";
      const isPublic = args.isPublic !== undefined ? Boolean(args.isPublic) : true;
      const autoShuffle = args.autoShuffleOptions !== false;
      const veDichPerPlayer = Math.max(1, Math.floor(Number(args.veDichPerPlayer) || 2));

      const lint = await lintQuizDraft({
        title: args.title,
        topic: args.topic,
        format,
        questions: args.questions,
        cnvData: args.cnvData,
        verifyMedia: Boolean(args.verifyMedia),
        veDichPerPlayer,
      });

      if (!lint.valid) {
        return {
          text: JSON.stringify(
            {
              success: false,
              message: "Bộ đề chưa hợp lệ, vui lòng sửa các lỗi sau trước khi lưu:",
              errors: lint.errors,
              warnings: lint.warnings,
            },
            null,
            2
          ),
          isError: true,
        };
      }

      let cleanQuestions = sanitizeQuestions(args.questions, format, timePerQuestion, veDichPerPlayer);
      if (autoShuffle) {
        cleanQuestions = shuffleQuestionOptions(cleanQuestions);
      }
      const cleanCnv = sanitizeCnvData(args.cnvData);

      const quizId = `quiz-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

      await query(
        `INSERT INTO quizzes (id, user_id, title, topic, format, difficulty, time_per_question, is_public, questions, cnv_data)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
        [
          quizId,
          user.id,
          String(args.title).trim(),
          String(args.topic).trim(),
          format,
          difficulty,
          timePerQuestion,
          isPublic,
          JSON.stringify(cleanQuestions),
          cleanCnv ? JSON.stringify(cleanCnv) : null,
        ]
      );

      return {
        text: JSON.stringify(
          {
            success: true,
            quizId,
            owner: user.username,
            title: String(args.title).trim(),
            format,
            difficulty,
            isPublic,
            questionCount: cleanQuestions.length,
            cnvKeyword: cleanCnv?.mainKeyword || null,
            qualityScore: lint.score,
            warnings: lint.warnings,
            message: `Đã lưu bộ đề "${String(args.title).trim()}" trực tiếp vào tài khoản ${user.username}!`,
          },
          null,
          2
        ),
      };
    }

    case "update_quiz": {
      const quizId = String(args.quizId || "").trim();
      if (!quizId) return { text: "Thiếu quizId.", isError: true };

      const existingRes = await query("SELECT * FROM quizzes WHERE id = $1", [quizId]);
      if (!existingRes.rowCount || existingRes.rowCount === 0) {
        return { text: `Không tìm thấy bộ đề "${quizId}".`, isError: true };
      }

      const existing = existingRes.rows[0];
      if (existing.user_id !== user.id) {
        return {
          text: `Từ chối quyền sửa: Bộ đề "${quizId}" không thuộc tài khoản ${user.username}.`,
          isError: true,
        };
      }

      const title = args.title !== undefined ? String(args.title).trim() : existing.title;
      const topic = args.topic !== undefined ? String(args.topic).trim() : existing.topic;
      const format = args.format !== undefined ? String(args.format) : existing.format;
      const difficulty = args.difficulty !== undefined ? String(args.difficulty) : existing.difficulty;
      const timePerQuestion =
        args.timePerQuestion !== undefined ? Number(args.timePerQuestion) : existing.time_per_question;
      const isPublic = args.isPublic !== undefined ? Boolean(args.isPublic) : existing.is_public;

      const existingQuestions =
        typeof existing.questions === "string" ? JSON.parse(existing.questions) : existing.questions;
      const existingCnv = existing.cnv_data
        ? typeof existing.cnv_data === "string"
          ? JSON.parse(existing.cnv_data)
          : existing.cnv_data
        : undefined;

      let finalQuestions = existingQuestions;
      if (args.questions !== undefined) {
        if (!Array.isArray(args.questions) || args.questions.length === 0) {
          return { text: "questions phải là mảng không rỗng.", isError: true };
        }
        const veDichPerPlayer = Math.max(1, Math.floor(Number(args.veDichPerPlayer) || 2));
        finalQuestions = sanitizeQuestions(args.questions, format, timePerQuestion, veDichPerPlayer);
        if (args.autoShuffleOptions === true) {
          finalQuestions = shuffleQuestionOptions(finalQuestions);
        }
      }

      const finalCnv = args.cnvData !== undefined ? sanitizeCnvData(args.cnvData) : existingCnv;

      await query(
        `UPDATE quizzes
         SET title = $1, topic = $2, format = $3, difficulty = $4, time_per_question = $5, is_public = $6, questions = $7, cnv_data = $8
         WHERE id = $9 AND user_id = $10`,
        [
          title,
          topic,
          format,
          difficulty,
          timePerQuestion,
          isPublic,
          JSON.stringify(finalQuestions),
          finalCnv ? JSON.stringify(finalCnv) : null,
          quizId,
          user.id,
        ]
      );

      return {
        text: JSON.stringify(
          {
            success: true,
            quizId,
            title,
            format,
            isPublic,
            questionCount: finalQuestions.length,
            message: `Đã cập nhật bộ đề "${title}" thành công!`,
          },
          null,
          2
        ),
      };
    }

    case "delete_quiz": {
      const quizId = String(args.quizId || "").trim();
      if (!quizId) return { text: "Thiếu quizId.", isError: true };

      const res = await query("DELETE FROM quizzes WHERE id = $1 AND user_id = $2 RETURNING title", [
        quizId,
        user.id,
      ]);

      if (!res.rowCount || res.rowCount === 0) {
        return {
          text: `Không tìm thấy bộ đề "${quizId}" thuộc tài khoản ${user.username} để xóa.`,
          isError: true,
        };
      }

      return {
        text: JSON.stringify({
          success: true,
          quizId,
          deletedTitle: res.rows[0].title,
          message: `Đã xóa bộ đề "${res.rows[0].title}".`,
        }),
      };
    }

    default:
      return { text: `Unknown tool: ${toolName}`, isError: true };
  }
}

async function handleSingleRpc(rpc: JsonRpcRequest, user: McpAuthUser): Promise<JsonRpcResponse | null> {
  const { id, method, params = {} } = rpc;

  // Notifications have no id -> no JSON-RPC response body
  const isNotification = id === undefined;

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }

  if (method === "initialize") {
    const clientVersion = typeof params.protocolVersion === "string" ? params.protocolVersion : DEFAULT_PROTOCOL_VERSION;
    const protocolVersion = SUPPORTED_PROTOCOL_VERSIONS.includes(clientVersion)
      ? clientVersion
      : DEFAULT_PROTOCOL_VERSION;

    return {
      jsonrpc: "2.0",
      id: id ?? null,
      result: {
        protocolVersion,
        capabilities: {
          tools: { listChanged: false },
          prompts: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
        },
        serverInfo: {
          name: "olympia-3d-mcp",
          version: "1.0.0",
        },
        instructions: SERVER_INSTRUCTIONS,
      },
    };
  }

  if (method === "ping") {
    return { jsonrpc: "2.0", id: id ?? null, result: {} };
  }

  if (method === "tools/list") {
    return {
      jsonrpc: "2.0",
      id: id ?? null,
      result: { tools: MCP_TOOLS },
    };
  }

  if (method === "tools/call") {
    const toolName = String(params.name || "");
    const toolArgs = (params.arguments && typeof params.arguments === "object" ? params.arguments : {}) as Record<
      string,
      any
    >;

    try {
      const outcome = await executeTool(toolName, toolArgs, user);
      return {
        jsonrpc: "2.0",
        id: id ?? null,
        result: {
          content: [{ type: "text", text: outcome.text }],
          isError: Boolean(outcome.isError),
        },
      };
    } catch (err: any) {
      return {
        jsonrpc: "2.0",
        id: id ?? null,
        result: {
          content: [{ type: "text", text: `Tool execution error: ${err?.message || String(err)}` }],
          isError: true,
        },
      };
    }
  }

  if (method === "prompts/list") {
    return {
      jsonrpc: "2.0",
      id: id ?? null,
      result: { prompts: MCP_PROMPTS },
    };
  }

  if (method === "prompts/get") {
    const promptName = String(params.name || "");
    const pArgs = (params.arguments || {}) as Record<string, string>;

    if (promptName === "create_olympia_quiz") {
      const theme = pArgs.theme || "Tổng hợp chuẩn Olympia (Khoa học, Lịch sử, Địa lý, Văn học, Âm nhạc, Tư duy)";
      const difficulty = pArgs.difficulty || "Khó";
      const vibe = pArgs.vibe || "OLYMPIA_PRO";
      const isPublic = pArgs.isPublic === "false" ? "false" : "true";

      return {
        jsonrpc: "2.0",
        id: id ?? null,
        result: {
          description: "Blueprint tạo bộ đề Đường Lên Đỉnh Olympia 4 vòng chất lượng cao",
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: `Hãy tạo một bộ đề Đường Lên Đỉnh Olympia (format: "OLYMPIA") xuất sắc với chủ đề "${theme}", phong cách (vibe): "${vibe}", độ khó "${difficulty}", isPublic: ${isPublic}.

Quy trình bắt buộc:
1. Gọi 'get_used_content' trước để KHÔNG trùng đáp án hay từ khóa VCNV cũ.
2. Thiết kế 4 vòng thi giàu tính bất ngờ, cân bằng độ dài 4 phương án nhiễu và tri thức "À há!":
   - Vòng 1 (KHOI_DONG): 12 câu nhanh gọn (10 điểm, 15–20s), đa dạng lĩnh vực, pha trộn câu SINGLE và 1–2 câu có ảnh/âm nhạc (dùng 'search_youtube' hoặc 'search_image' để lấy link thật).
   - Vòng 2 (VUOT_CNV / cnvData): 1 từ khóa chính ấn tượng (2–4 tiếng), 5 hàng ngang suy luận 3 tầng (hàng 1–2 gián tiếp, KHÔNG trùng bất kỳ từ nào với từ khóa chính) + 1 ảnh bối cảnh tìm qua 'search_image'.
   - Vòng 3 (TANG_TOC): 4 câu (40 điểm, 30s) gồm đủ 4 dạng đặc sản: (1) Tư duy/Quy luật TYPE_ANSWER, (2) Sắp xếp REORDER, (3) Ảnh mờ/pixel BLUR/PIXEL tìm qua 'search_image', (4) Video/Chuỗi gợi ý "Đây là gì?" CLUE_VIDEO (4–5 ảnh từ mờ đến rõ tìm qua 'search_image').
   - Vòng 4 (VE_DICH): Mặc định 14 câu (đủ cho 4–7 người chơi, mỗi người 2 câu; hoặc số người tối đa × số câu/người nếu người dùng yêu cầu riêng). Cấu trúc điểm PHẢI chia đều giống hệt nhau cho từng thí sinh: 2 câu/người theo mẫu lặp [20đ/20s, 30đ/30s] (nếu 3 câu/người thì [20đ/20s, 20đ/20s, 30đ/30s]), timeLimit luôn bằng points (20s cho 20đ, 30s cho 30đ). Đa dạng TYPE_ANSWER (kèm acceptedAnswers), MULTIPLE, RANGE (kèm rangeTiers), có giải thích "À há!" 1–2 câu. Mỗi câu Về Đích nên kèm thêm "starQuestion" (câu hỏi khó/chuyên sâu hơn cùng mức điểm/thời gian dùng khi thí sinh đặt Ngôi sao hy vọng, còn câu chính là mức bình thường).
3. Gọi 'validate_quiz' để đạt điểm chất lượng ≥ 90/100 trước khi lưu.
4. Gọi 'create_quiz' để lưu thẳng vào tài khoản của tôi!`,
              },
            },
          ],
        },
      };
    }

    if (promptName === "create_standard_quiz") {
      const topic = pArgs.topic || "Kiến thức tổng hợp thú vị";
      const count = pArgs.questionCount || "12";
      return {
        jsonrpc: "2.0",
        id: id ?? null,
        result: {
          description: "Blueprint tạo bộ đề Standard tương tác cao",
          messages: [
            {
              role: "user",
              content: {
                type: "text",
                text: `Hãy tạo một bộ đề Standard (format: "STANDARD") gồm ${count} câu về chủ đề "${topic}".

Quy trình:
1. Gọi 'get_used_content' để tránh trùng lặp.
2. Pha trộn tối thiểu 4 dạng câu hỏi để trận đấu cuốn hút: SINGLE (4 lựa chọn cân bằng độ dài), MULTIPLE (chọn nhiều đáp án đúng), TYPE_ANSWER (kèm acceptedAnswers), REORDER (sắp xếp thứ tự), RANGE (đoán con số/năm lịch sử).
3. Dùng 'search_youtube' (cho câu hỏi âm nhạc/MV) và 'search_image' (cho câu hỏi hình ảnh hoặc BLUR/PIXEL).
4. Mỗi câu đều có explanation thú vị (1–2 câu "À há!").
5. Gọi 'validate_quiz' rồi 'create_quiz' để lưu thẳng vào tài khoản của tôi.`,
              },
            },
          ],
        },
      };
    }

    return {
      jsonrpc: "2.0",
      id: id ?? null,
      error: { code: -32602, message: `Unknown prompt: ${promptName}` },
    };
  }

  if (method === "resources/list") {
    return {
      jsonrpc: "2.0",
      id: id ?? null,
      result: { resources: MCP_RESOURCES },
    };
  }

  if (method === "resources/read") {
    const uri = String(params.uri || "");
    if (uri === "olympia://schema/quiz") {
      return {
        jsonrpc: "2.0",
        id: id ?? null,
        result: {
          contents: [
            {
              uri,
              mimeType: "text/markdown",
              text: QUIZ_SCHEMA_DOC,
            },
          ],
        },
      };
    }
    if (uri === "olympia://account/me") {
      return {
        jsonrpc: "2.0",
        id: id ?? null,
        result: {
          contents: [
            {
              uri,
              mimeType: "application/json",
              text: JSON.stringify(
                { userId: user.id, username: user.username, email: user.email },
                null,
                2
              ),
            },
          ],
        },
      };
    }
    return {
      jsonrpc: "2.0",
      id: id ?? null,
      error: { code: -32602, message: `Resource not found: ${uri}` },
    };
  }

  if (isNotification) return null;

  return {
    jsonrpc: "2.0",
    id: id ?? null,
    error: { code: -32601, message: `Method not found: ${method}` },
  };
}

export function buildCorsHeaders(): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type, Authorization, X-API-Key, Mcp-Session-Id, MCP-Protocol-Version",
  };
}

export async function handleMcpHttpPost(request: Request, user: McpAuthUser): Promise<Response> {
  const corsHeaders = buildCorsHeaders();

  let body: any;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      {
        jsonrpc: "2.0",
        id: null,
        error: { code: -32700, message: "Parse error: Invalid JSON body" },
      },
      { status: 400, headers: corsHeaders }
    );
  }

  // Support JSON-RPC batch requests
  if (Array.isArray(body)) {
    const responses: JsonRpcResponse[] = [];
    for (const item of body) {
      if (item && typeof item === "object" && item.method) {
        const res = await handleSingleRpc(item, user);
        if (res) responses.push(res);
      }
    }
    if (responses.length === 0) {
      return new Response(null, { status: 202, headers: corsHeaders });
    }
    return Response.json(responses, { status: 200, headers: corsHeaders });
  }

  if (!body || typeof body !== "object" || typeof body.method !== "string") {
    return Response.json(
      {
        jsonrpc: "2.0",
        id: body?.id ?? null,
        error: { code: -32600, message: "Invalid Request: missing method" },
      },
      { status: 400, headers: corsHeaders }
    );
  }

  const response = await handleSingleRpc(body, user);
  if (!response) {
    return new Response(null, { status: 202, headers: corsHeaders });
  }

  return Response.json(response, { status: 200, headers: corsHeaders });
}
