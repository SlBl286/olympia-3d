export type OlympiaRoundType = "KHOI_DONG" | "VUOT_CNV" | "TANG_TOC" | "VE_DICH" | "STANDARD";

export type QuestionType = "SINGLE" | "MULTIPLE" | "TYPE_ANSWER" | "REORDER" | "RANGE";
export type MediaType = "NONE" | "IMAGE" | "YOUTUBE" | "CLUE_VIDEO";
export type ImageEffectType = "NONE" | "BLUR" | "PIXEL";

export interface Question {
  id: string;
  round: OlympiaRoundType;
  prompt: string;
  type?: QuestionType; // SINGLE | MULTIPLE | TYPE_ANSWER | REORDER | RANGE
  explanation?: string;

  // Options for SINGLE, MULTIPLE, REORDER
  options?: string[];
  correctAnswer: string; // Primary answer string / text representation
  correctAnswers?: string[]; // Array of correct options for MULTIPLE
  acceptedAnswers?: string[]; // Additional accepted variants for TYPE_ANSWER
  correctOrder?: string[]; // Correct ordered items for REORDER

  // RANGE type specific fields
  rangeMin?: number;
  rangeMax?: number;
  rangeCorrect?: number;
  rangeTolerance?: number; // e.g. ±1 or ±0 (max tolerance)
  rangeTiers?: { tolerance: number; ratio: number }[]; // Tiered scoring: e.g. ±1 -> 0.8 (800đ), ±2 -> 0.6 (600đ)

  timeLimit: number; // in seconds
  points: number;
  category?: string;

  // Question Media
  mediaType?: MediaType;
  imageUrl?: string;
  imageEffect?: ImageEffectType; // "NONE" | "BLUR" | "PIXEL"
  imageQuery?: string;
  videoClues?: string[]; // 4-5 progressive clue frames for Tăng Tốc "Đây là gì?" CLUE_VIDEO

  // Question YouTube
  youtubeUrl?: string;
  youtubeStart?: number; // start seconds (default 0)
  youtubeEnd?: number; // end seconds (max 30s duration)
  youtubeAutoplay?: boolean; // default true
  youtubeSpoilerMask?: boolean; // true if video/title may reveal answer: starts dark and gradually reveals
  musicQuery?: string; // Search query for music video retrieval

  // Explanation Media (Hiển thị sau khi công bố đáp án / Điền tiếp lời bài hát)
  explanationMediaType?: MediaType; // "NONE" | "IMAGE" | "YOUTUBE"
  explanationImageUrl?: string;
  explanationYoutubeUrl?: string;
  explanationYoutubeStart?: number;
  explanationYoutubeEnd?: number;

  // Specific to VCNV
  rowNumber?: number;
  rowKeyword?: string;
  // Specific to Tang Toc
  speedAnswers?: {
    playerId: string;
    answer: string;
    responseTime: number;
    isCorrect: boolean;
  }[];

  // Specific to Ve Dich: harder variant used when player activates Ngôi sao hy vọng
  starQuestion?: Omit<Question, "id" | "round" | "starQuestion">;
}

export interface CNVData {
  mainKeyword: string;
  imageUrl?: string; // 1 big master image covered by 5 to 10 pieces
  piecesCount?: number; // 5 to 10 pieces (default 5: 4 rows + center)
  imagePieces: string[]; // 4 quadrant pieces (backward compatibility)
  revealedPieces: boolean[];
  rows: {
    rowNumber: number;
    question: string;
    answer: string;
    isRevealed: boolean;
  }[];
}
