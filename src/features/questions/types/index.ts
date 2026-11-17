export type OlympiaRoundType = "KHOI_DONG" | "VUOT_CNV" | "TANG_TOC" | "VE_DICH" | "STANDARD";

export type QuestionType = "SINGLE" | "MULTIPLE" | "TYPE_ANSWER";
export type MediaType = "NONE" | "IMAGE" | "YOUTUBE";

export interface Question {
  id: string;
  round: OlympiaRoundType;
  prompt: string;
  type?: QuestionType; // SINGLE (1 đáp án) | MULTIPLE (chọn nhiều) | TYPE_ANSWER (gõ từ)
  explanation?: string;
  options?: string[];
  correctAnswer: string; // Primary answer (or text for TYPE_ANSWER)
  correctAnswers?: string[]; // Array of correct options for MULTIPLE
  acceptedAnswers?: string[]; // Additional accepted variants for TYPE_ANSWER
  timeLimit: number; // in seconds
  points: number;
  category?: string;
  mediaType?: MediaType;
  imageUrl?: string;
  youtubeUrl?: string;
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
}

export interface CNVData {
  mainKeyword: string;
  imagePieces: string[]; // 4 quadrant pieces
  revealedPieces: boolean[];
  rows: {
    rowNumber: number;
    question: string;
    answer: string;
    isRevealed: boolean;
  }[];
}
