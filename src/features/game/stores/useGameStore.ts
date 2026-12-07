import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Player, DEFAULT_PLAYERS } from "@/features/players/types";
import { Question, OlympiaRoundType, CNVData } from "@/features/questions/types";
import { DEFAULT_QUESTIONS, DEFAULT_CNV } from "@/data/defaultQuestions";
import { sound } from "@/lib/sound";
import { playConfetti, normalizeCnvAnswer, isVietnameseAnswerMatch } from "@/lib/utils";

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
  cnvGuessedPlayerIds: string[];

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
  revealCnvPiece: (pieceIndex: number) => void;
  answerCnvRow: (answer: string, isCorrect: boolean) => void;
  solveCnvObstacle: (playerId: string, guess: string) => void;

  // Ve Dich Specific
  toggleStarOfHope: () => void;
  triggerBuzzerSteal: (playerId: string) => void;
  resolveBuzzerSteal: (
    stealerId: string,
    prioritizedPlayerId: string,
    isCorrect: boolean,
    points: number
  ) => void;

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
      cnvGuessedPlayerIds: [],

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
          ? isVietnameseAnswerMatch(answer, currentQ.correctAnswer, currentQ.acceptedAnswers)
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

      revealCnvPiece: (pieceIndex) => {
        sound.playClick();
        set((state) => {
          const updatedPieces = [...state.cnv.revealedPieces];
          if (pieceIndex < updatedPieces.length) {
            updatedPieces[pieceIndex] = !updatedPieces[pieceIndex];
          }
          return {
            cnv: {
              ...state.cnv,
              revealedPieces: updatedPieces,
            },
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
        const alreadyGuessed = state.cnvGuessedPlayerIds || [];
        if (alreadyGuessed.includes(playerId)) return;

        const normGuess = normalizeCnvAnswer(guess);
        const normTarget = normalizeCnvAnswer(state.cnv.mainKeyword);
        const isMatch = normTarget.length > 0 && normGuess === normTarget;

        // Calculate decreasing points based on number of revealed pieces
        const piecesCount = state.cnv.piecesCount || 5;
        const revealedCount = (state.cnv.revealedPieces || []).slice(0, piecesCount).filter(Boolean).length;
        let points = 20;
        if (revealedCount === 0) points = 80;
        else if (revealedCount === 1) points = 60;
        else if (revealedCount === 2) points = 50;
        else if (revealedCount === 3) points = 40;
        else if (revealedCount === 4) points = 30;
        else points = 20;

        const newGuessed = [...alreadyGuessed, playerId];

        if (isMatch) {
          sound.playVictory();
          playConfetti();
          get().updatePlayerScore(playerId, points);
          set({
            isCnvSolved: true,
            cnvWinnerPlayerId: playerId,
            cnvGuessedPlayerIds: newGuessed,
            cnv: {
              ...state.cnv,
              revealedPieces: Array(piecesCount).fill(true),
            },
            cameraMode: "PODIUM_FOCUS",
          });
        } else {
          sound.playWrong();
          set({
            cnvGuessedPlayerIds: newGuessed,
          });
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

      resolveBuzzerSteal: (stealerId, prioritizedPlayerId, isCorrect, points) => {
        sound.playClick();
        if (isCorrect) {
          sound.playCorrect();
          // Points are taken from prioritized contestant and awarded to stealer
          get().updatePlayerScore(prioritizedPlayerId, -points);
          get().updatePlayerScore(stealerId, points);
        } else {
          sound.playWrong();
          // Stealer loses 50% points of question
          const penalty = Math.round(points / 2);
          get().updatePlayerScore(stealerId, -penalty);
        }
        set({
          buzzerStealPlayerId: null,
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
          cnvGuessedPlayerIds: [],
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

