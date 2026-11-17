export type OlympiaRoundType = "KHOI_DONG" | "VUOT_CNV" | "TANG_TOC" | "VE_DICH";

export interface Question {
  id: string;
  round: OlympiaRoundType;
  prompt: string;
  explanation?: string;
  options?: string[];
  correctAnswer: string;
  timeLimit: number; // in seconds
  points: number;
  category?: string;
  imageUrl?: string;
  // Specific to VCNV
  rowNumber?: number;
  rowKeyword?: string;
  // Specific to Tang Toc
  speedAnswers?: {
    playerId: string;
    answer: string;
    responseTime: number; // in seconds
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

