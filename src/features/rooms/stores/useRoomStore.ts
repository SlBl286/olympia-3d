import { create } from "zustand";
import { persist } from "zustand/middleware";
import { QuizRoom, QuizFormat } from "../types";
import { DEFAULT_ROOMS, SAMPLE_ROOM_IDS } from "@/data/defaultRooms";
import { Question, CNVData } from "@/features/questions/types";
import { DEFAULT_PLAYERS } from "@/features/players/types";

interface RoomStoreState {
  rooms: QuizRoom[];
  activeRoomId: string | null;
  deepseekApiKey: string;
  deepseekBaseUrl: string;
  deepseekModel: string;

  // Actions
  setDeepseekApiKey: (key: string) => void;
  setDeepseekConfig: (config: { apiKey?: string; baseUrl?: string; model?: string }) => void;
  setActiveRoomId: (id: string | null) => void;
  createRoom: (roomData: {
    title: string;
    topic: string;
    format: QuizFormat;
    difficulty: "Dễ" | "Trung bình" | "Khó" | "Chuyên sâu";
    timePerQuestion?: number;
    questions: Question[];
    cnvData?: CNVData;
    isAiGenerated?: boolean;
  }) => QuizRoom;
  updateRoom: (id: string, patch: Partial<QuizRoom>) => void;
  deleteRoom: (id: string) => void;
  getRoomById: (id: string) => QuizRoom | undefined;
  getRoomByCode: (code: string) => QuizRoom | undefined;
}

export const useRoomStore = create<RoomStoreState>()(
  persist(
    (set, get) => ({
      rooms: DEFAULT_ROOMS,
      activeRoomId: null,
      deepseekApiKey: "",
      deepseekBaseUrl: "https://api.deepseek.com",
      deepseekModel: "deepseek-chat",

      setDeepseekApiKey: (key: string) => set({ deepseekApiKey: key.trim() }),

      setDeepseekConfig: ({ apiKey, baseUrl, model }) =>
        set((state) => ({
          deepseekApiKey: apiKey !== undefined ? apiKey.trim() : state.deepseekApiKey,
          deepseekBaseUrl: baseUrl !== undefined ? baseUrl.trim() : state.deepseekBaseUrl,
          deepseekModel: model !== undefined ? model.trim() : state.deepseekModel,
        })),

      setActiveRoomId: (id) => set({ activeRoomId: id }),

      createRoom: (roomData) => {
        // Generate 6-digit random code like Quizizz
        const code = Math.floor(100000 + Math.random() * 900000).toString();
        const newRoom: QuizRoom = {
          id: `room-${Date.now()}`,
          code,
          title: roomData.title,
          topic: roomData.topic,
          format: roomData.format,
          difficulty: roomData.difficulty,
          timePerQuestion: roomData.timePerQuestion || (roomData.format === "STANDARD" ? 20 : 15),
          questions: roomData.questions,
          cnvData: roomData.cnvData,
          players: DEFAULT_PLAYERS.map((p) => ({ ...p, score: 0 })),
          status: "WAITING",
          createdAt: new Date().toISOString(),
          isAiGenerated: roomData.isAiGenerated || false,
        };

        set((state) => ({
          rooms: [newRoom, ...state.rooms],
          activeRoomId: newRoom.id,
        }));

        return newRoom;
      },

      updateRoom: (id, patch) =>
        set((state) => ({
          rooms: state.rooms.map((r) => (r.id === id ? { ...r, ...patch } : r)),
        })),

      deleteRoom: (id) =>
        set((state) => ({
          rooms: state.rooms.filter((r) => r.id !== id),
          activeRoomId: state.activeRoomId === id ? null : state.activeRoomId,
        })),

      getRoomById: (id) => get().rooms.find((r) => r.id === id),

      getRoomByCode: (code) =>
        get().rooms.find((r) => r.code.trim() === code.trim() || r.id === code.trim()),
    }),
    {
      name: "quiz-olympia-rooms-storage-v1",
      partialize: (state) => ({
        rooms: state.rooms,
        activeRoomId: state.activeRoomId,
        deepseekApiKey: state.deepseekApiKey,
        deepseekBaseUrl: state.deepseekBaseUrl,
        deepseekModel: state.deepseekModel,
      }),
      onRehydrateStorage: () => (state) => {
        if (state && Array.isArray(state.rooms)) {
          state.rooms = state.rooms.filter((r) => !SAMPLE_ROOM_IDS.includes(r.id));
          if (state.activeRoomId && SAMPLE_ROOM_IDS.includes(state.activeRoomId)) {
            state.activeRoomId = null;
          }
        }
      },
    }
  )
);

