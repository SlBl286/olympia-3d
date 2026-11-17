import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Player, DEFAULT_PLAYERS } from "@/features/players/types";
import { Question, OlympiaRoundType, CNVData } from "@/features/questions/types";
import { DEFAULT_QUESTIONS, DEFAULT_CNV } from "@/data/defaultQuestions";
import { sound } from "@/lib/sound";
import { playConfetti } from "@/lib/utils";

export type CameraStageMode = "OVERVIEW" | "SCREEN_FOCUS" | "PODIUM_FOCUS" | "WINNER_DRAMA";

export interface GameState {
  // Game Configuration
  gameId: string;
  gameTitle: string;
  is2DFallback: boolean;
  cameraMode: CameraStageMode;

  // Rounds & Progression
  currentRound: OlympiaRoundType | "FINISHED";
  players: Player[];
  activePlayerIndex: number; // 0..3

  // Questions
  questions: Question[];
  currentQuestionIndex: number;
  timeRemaining: number;
  isTimerRunning: boolean;
  selectedOption: string | null;
  isAnswerSubmitted: boolean;
  isCurrentAnswerCorrect: boolean | null;

  // VCNV (Obstacle Round)
  cnv: CNVData;
  activeCnvRowIndex: number;
  isCnvSolved: boolean;
  cnvWinnerPlayerId: string | null;

  // Tang Toc (Acceleration)
  tangTocQuestionIndex: number;
  tangTocResponses: {
    playerId: string;
    answer: string;
    timeTaken: number;
    pointsAwarded: number;
  }[];

  // Ve Dich (Finish Line)
  veDichActivePlayerIndex: number;
  veDichQuestionCount: number; // out of 3 questions per player
  isStarOfHopeActive: boolean;
  buzzerStealPlayerId: string | null;
  buzzerOpenForSteal: boolean;

  // Actions
  setGameId: (id: string) => void;
  set2DFallback: (fallback: boolean) => void;
  setCameraMode: (mode: CameraStageMode) => void;
  updatePlayerScore: (playerId: string, delta: number) => void;
  setPlayers: (players: Player[]) => void;
  setRound: (round: OlympiaRoundType | "FINISHED") => void;

  // Game Engine Actions
  startTimer: (duration: number) => void;
  tickTimer: () => void;
  pauseTimer: () => void;
  submitAnswer: (answer: string, playerId?: string) => void;
  nextQuestion: () => void;

  // VCNV Specific
  revealCnvRow: (rowIndex: number) => void;
  answerCnvRow: (answer: string, isCorrect: boolean) => void;
  solveCnvObstacle: (playerId: string, guess: string) => void;

  // Ve Dich Specific
  toggleStarOfHope: () => void;
  triggerBuzzerSteal: (playerId: string) => void;

  // Reset
  resetGame: () => void;
}

export const useGameStore = create<GameState>()(
  persist(
    (set, get) => ({
      gameId: "match-2026-chungket",
      gameTitle: "CHUNG KẾT NĂM - ĐƯỜNG LÊN ĐỈNH OLYMPIA 3D",
      is2DFallback: false,
      cameraMode: "OVERVIEW",

      currentRound: "KHOI_DONG",
      players: DEFAULT_PLAYERS,
      activePlayerIndex: 0,

      questions: DEFAULT_QUESTIONS,
      currentQuestionIndex: 0,
      timeRemaining: 10,
      isTimerRunning: false,
      selectedOption: null,
      isAnswerSubmitted: false,
      isCurrentAnswerCorrect: null,

      cnv: DEFAULT_CNV,
      activeCnvRowIndex: 0,
      isCnvSolved: false,
      cnvWinnerPlayerId: null,

      tangTocQuestionIndex: 0,
      tangTocResponses: [],

      veDichActivePlayerIndex: 0,
      veDichQuestionCount: 0,
      isStarOfHopeActive: false,
      buzzerStealPlayerId: null,
      buzzerOpenForSteal: false,

      setGameId: (id) => set({ gameId: id }),
      set2DFallback: (fallback) => set({ is2DFallback: fallback }),
      setCameraMode: (mode) => set({ cameraMode: mode }),

      updatePlayerScore: (playerId, delta) =>
        set((state) => ({
          players: state.players.map((p) =>
            p.id === playerId ? { ...p, score: Math.max(0, p.score + delta) } : p
          ),
        })),

      setPlayers: (players) => set({ players }),

      setRound: (round) => {
        sound.playTransition();
        set({
          currentRound: round,
          currentQuestionIndex: 0,
          selectedOption: null,
          isAnswerSubmitted: false,
          isCurrentAnswerCorrect: null,
          isTimerRunning: false,
          cameraMode: round === "FINISHED" ? "WINNER_DRAMA" : "OVERVIEW",
        });

        if (round === "FINISHED") {
          sound.playVictory();
          playConfetti();
        }
      },

      startTimer: (duration) => {
        set({
          timeRemaining: duration,
          isTimerRunning: true,
          selectedOption: null,
          isAnswerSubmitted: false,
          isCurrentAnswerCorrect: null,
          cameraMode: "SCREEN_FOCUS",
        });
      },

      tickTimer: () => {
        const { timeRemaining, isTimerRunning } = get();
        if (!isTimerRunning) return;

        if (timeRemaining <= 1) {
          // Time expired
          set({ timeRemaining: 0, isTimerRunning: false });
          sound.playWrong();
          get().submitAnswer("TIME_EXPIRED");
        } else {
          set({ timeRemaining: timeRemaining - 1 });
          sound.playTick(timeRemaining <= 4);
        }
      },

      pauseTimer: () => set({ isTimerRunning: false }),

      submitAnswer: (answer, specificPlayerId) => {
        const state = get();
        if (state.isAnswerSubmitted) return;

        const round = state.currentRound;
        const currentQ = state.questions[state.currentQuestionIndex];
        const activePlayer = specificPlayerId
          ? state.players.find((p) => p.id === specificPlayerId) || state.players[state.activePlayerIndex]
          : state.players[state.activePlayerIndex];

        const isCorrect = currentQ
          ? answer.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase()
          : false;

        let points = currentQ ? currentQ.points : 10;

        if (round === "VE_DICH" && state.isStarOfHopeActive) {
          points = isCorrect ? points * 2 : -points;
        }

        if (isCorrect) {
          sound.playCorrect();
          get().updatePlayerScore(activePlayer.id, points);
        } else {
          sound.playWrong();
          if (round === "VE_DICH" && state.isStarOfHopeActive) {
            get().updatePlayerScore(activePlayer.id, points); // points is negative
          }
        }

        set({
          selectedOption: answer,
          isAnswerSubmitted: true,
          isCurrentAnswerCorrect: isCorrect,
          isTimerRunning: false,
          cameraMode: isCorrect ? "PODIUM_FOCUS" : "OVERVIEW",
        });
      },

      nextQuestion: () => {
        const state = get();
        const nextIndex = state.currentQuestionIndex + 1;
        const roundQuestions = state.questions.filter((q) => q.round === state.currentRound);

        sound.playClick();

        if (nextIndex >= roundQuestions.length) {
          // Auto advance to next round
          if (state.currentRound === "KHOI_DONG") {
            get().setRound("VUOT_CNV");
          } else if (state.currentRound === "VUOT_CNV") {
            get().setRound("TANG_TOC");
          } else if (state.currentRound === "TANG_TOC") {
            get().setRound("VE_DICH");
          } else if (state.currentRound === "VE_DICH") {
            get().setRound("FINISHED");
          }
        } else {
          // Next question in current round
          const nextQ = roundQuestions[nextIndex];
          set({
            currentQuestionIndex: nextIndex,
            selectedOption: null,
            isAnswerSubmitted: false,
            isCurrentAnswerCorrect: null,
            timeRemaining: nextQ ? nextQ.timeLimit : 15,
            isTimerRunning: false,
            cameraMode: "OVERVIEW",
            activePlayerIndex: (state.activePlayerIndex + 1) % state.players.length,
          });
        }
      },

      revealCnvRow: (rowIndex) => {
        sound.playClick();
        set((state) => {
          const updatedRows = state.cnv.rows.map((row, idx) =>
            idx === rowIndex ? { ...row, isRevealed: true } : row
          );
          const updatedPieces = [...state.cnv.revealedPieces];
          if (rowIndex < updatedPieces.length) {
            updatedPieces[rowIndex] = true;
          }
          return {
            cnv: {
              ...state.cnv,
              rows: updatedRows,
              revealedPieces: updatedPieces,
            },
            activeCnvRowIndex: rowIndex,
          };
        });
      },

      answerCnvRow: (answer, isCorrect) => {
        const state = get();
        const activeRow = state.cnv.rows[state.activeCnvRowIndex];
        if (!activeRow) return;

        if (isCorrect) {
          sound.playCorrect();
          // Give all eligible players 10 pts or current player
          const p = state.players[state.activePlayerIndex];
          get().updatePlayerScore(p.id, 10);
        } else {
          sound.playWrong();
        }

        get().revealCnvRow(state.activeCnvRowIndex);
      },

      solveCnvObstacle: (playerId, guess) => {
        const state = get();
        const isMatch = guess.trim().toUpperCase() === state.cnv.mainKeyword.trim().toUpperCase();

        if (isMatch) {
          sound.playVictory();
          playConfetti();
          get().updatePlayerScore(playerId, 60);
          set({
            isCnvSolved: true,
            cnvWinnerPlayerId: playerId,
            cnv: {
              ...state.cnv,
              revealedPieces: [true, true, true, true],
            },
            cameraMode: "PODIUM_FOCUS",
          });
        } else {
          sound.playWrong();
        }
      },

      toggleStarOfHope: () => {
        sound.playClick();
        set((state) => ({ isStarOfHopeActive: !state.isStarOfHopeActive }));
      },

      triggerBuzzerSteal: (playerId) => {
        sound.playBuzzer();
        set({
          buzzerStealPlayerId: playerId,
          cameraMode: "PODIUM_FOCUS",
        });
      },

      resetGame: () => {
        sound.playTransition();
        set({
          currentRound: "KHOI_DONG",
          players: DEFAULT_PLAYERS.map((p) => ({ ...p, score: 0 })),
          activePlayerIndex: 0,
          currentQuestionIndex: 0,
          timeRemaining: 10,
          isTimerRunning: false,
          selectedOption: null,
          isAnswerSubmitted: false,
          isCurrentAnswerCorrect: null,
          isCnvSolved: false,
          cnvWinnerPlayerId: null,
          cnv: DEFAULT_CNV,
          isStarOfHopeActive: false,
          buzzerStealPlayerId: null,
          cameraMode: "OVERVIEW",
        });
      },
    }),
    {
      name: "olympia-game-store-v1",
      partialize: (state) => ({
        players: state.players,
        gameId: state.gameId,
        gameTitle: state.gameTitle,
        is2DFallback: state.is2DFallback,
      }),
    }
  )
);

