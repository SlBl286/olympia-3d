import { Question, CNVData } from "@/features/questions/types";
import { Player } from "@/features/players/types";

export type QuizFormat = "STANDARD" | "OLYMPIA";

export interface QuizRoom {
  id: string;
  code: string; // 6-digit game PIN code like Quizizz
  title: string;
  topic: string;
  format: QuizFormat;
  difficulty: "Dễ" | "Trung bình" | "Khó" | "Chuyên sâu";
  timePerQuestion: number; // in seconds
  questions: Question[];
  cnvData?: CNVData;
  players: Player[];
  status: "WAITING" | "PLAYING" | "FINISHED";
  createdAt: string;
  isAiGenerated?: boolean;
}

