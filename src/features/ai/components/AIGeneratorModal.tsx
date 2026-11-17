"use client";

import React, { useState } from "react";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { QuizFormat } from "@/features/rooms/types";
import { Question, CNVData } from "@/features/questions/types";
import { sound } from "@/lib/sound";
import {
  Bot,
  Key,
  CheckCircle,
  Loader2,
  X,
  ArrowRight,
  Globe,
  Lock,
  LogIn,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

interface AIGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRoomCreated?: (roomId: string) => void;
}

export const AIGeneratorModal: React.FC<AIGeneratorModalProps> = ({
  isOpen,
  onClose,
  onRoomCreated,
}) => {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const guestName = useAuthStore((s) => s.guestName);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const createRoomLocal = useRoomStore((s) => s.createRoom);
  const deepseekApiKey = useRoomStore((s) => s.deepseekApiKey);
  const setDeepseekApiKey = useRoomStore((s) => s.setDeepseekApiKey);

  const [topic, setTopic] = useState("");
  const [format, setFormat] = useState<QuizFormat>("STANDARD");
  const [isPublic, setIsPublic] = useState<boolean>(true);
  const [questionCount, setQuestionCount] = useState(6);
  const [difficulty, setDifficulty] = useState<"Dễ" | "Trung bình" | "Khó" | "Chuyên sâu">("Trung bình");
  const [apiKeyInput, setApiKeyInput] = useState(deepseekApiKey);
  const [showKeyConfig, setShowKeyConfig] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isSavingRoom, setIsSavingRoom] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [generatedQuestions, setGeneratedQuestions] = useState<Question[] | null>(null);
  const [generatedCnv, setGeneratedCnv] = useState<CNVData | undefined>(undefined);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      alert("Vui lòng nhập chủ đề!");
      return;
    }

    if (!isPublic && !user) {
      alert("Bạn cần đăng nhập để tạo bộ đề Riêng tư!");
      openAuthModal("LOGIN");
      return;
    }

    sound.playClick();
    setIsLoading(true);
    setStatusMessage("AI đang soạn câu hỏi...");
    setGeneratedQuestions(null);

    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic,
          format,
          questionCount,
          difficulty,
          apiKey: apiKeyInput.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (data.success && Array.isArray(data.questions)) {
        sound.playCorrect();
        setGeneratedQuestions(data.questions);
        setGeneratedCnv(data.cnvData);
        setStatusMessage(`Tạo thành công ${data.questions.length} câu hỏi.`);
      } else {
        sound.playWrong();
        setStatusMessage(data.message || "Tạo câu hỏi thất bại.");
      }
    } catch {
      sound.playWrong();
      setStatusMessage("Lỗi kết nối API.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateRoomWithAI = async () => {
    if (!generatedQuestions || generatedQuestions.length === 0) return;

    sound.playClick();
    setIsSavingRoom(true);

    try {
      // 1. Save quiz in PostgreSQL quizzes table
      const quizRes = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: topic,
          topic,
          format,
          difficulty,
          timePerQuestion: format === "STANDARD" ? 20 : 15,
          isPublic,
          questions: generatedQuestions,
          cnvData: generatedCnv,
          userId: user?.id || null,
        }),
      });
      const quizData = await quizRes.json();
      const quizId = quizData.quizId || `quiz-${Date.now()}`;

      // 2. Create Live Room lobby with PIN in PostgreSQL live_rooms
      const roomRes = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quizId,
          hostId: user?.id || `host-${Date.now()}`,
          hostName: user?.username || guestName || "Chủ phòng",
          title: topic,
          topic,
          format,
          isPublic,
          questions: generatedQuestions,
          cnvData: generatedCnv,
        }),
      });
      const roomData = await roomRes.json();

      // Sync local Zustand
      const localRoom = createRoomLocal({
        title: topic,
        topic,
        format,
        difficulty,
        questions: generatedQuestions,
        cnvData: generatedCnv,
        isAiGenerated: true,
      });

      sound.playCorrect();
      onClose();

      const finalRoomId = roomData.success && roomData.data?.id ? roomData.data.id : localRoom.id;
      if (onRoomCreated) {
        onRoomCreated(finalRoomId);
      } else {
        router.push(`/room/${finalRoomId}`);
      }
    } catch (e) {
      console.error(e);
      onClose();
      router.push("/rooms");
    } finally {
      setIsSavingRoom(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-7 max-w-lg w-full border-[3px] border-black shadow-[6px_7px_0px_#000] flex flex-col gap-4 max-h-[90vh] overflow-y-auto animate-scaleUp relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 border-2 border-black flex items-center justify-center text-black"
        >
          <X className="w-4 h-4" />
        </button>

        <div>
          <h3 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <Bot className="w-5 h-5 text-indigo-600" /> Tạo Đề Bằng AI
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            AI tự động soạn câu hỏi và tạo phòng chờ với mã Game PIN.
          </p>
        </div>

        {/* API Key setting */}
        <div className="p-2.5 bg-slate-100 rounded-2xl border border-slate-300 flex flex-col gap-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-black text-slate-700 flex items-center gap-1">
              <Key className="w-3 h-3 text-amber-500" /> DeepSeek API Key:
            </span>
            <button
              type="button"
              onClick={() => setShowKeyConfig(!showKeyConfig)}
              className="text-sky-700 font-bold underline"
            >
              {showKeyConfig ? "Ẩn" : "Đổi key"}
            </button>
          </div>

          {showKeyConfig ? (
            <div className="flex gap-1.5 mt-1">
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => {
                  setApiKeyInput(e.target.value);
                  setDeepseekApiKey(e.target.value);
                }}
                placeholder="sk-xxxxxxxx... (hoặc để trống dùng .env)"
                className="flex-1 px-2.5 py-1 rounded-xl border border-black text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => setShowKeyConfig(false)}
                className="px-3 py-1 bg-[#C7F284] text-black rounded-xl text-xs font-black border border-black"
              >
                Lưu
              </button>
            </div>
          ) : (
            <span className="text-[11px] text-slate-500">
              {apiKeyInput ? "Đã nhập key" : "Sử dụng key trong .env"}
            </span>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleGenerate} className="flex flex-col gap-3">
          <div>
            <label className="text-xs font-black text-slate-800 uppercase block mb-1">
              Chủ đề:
            </label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="VD: Lịch sử, AI, Toán học, Địa lý..."
              className="w-full px-3.5 py-2 rounded-xl bg-white border-2 border-black text-xs font-bold focus:outline-none"
            />
          </div>

          {/* Quick topics */}
          <div className="flex flex-wrap gap-1">
            {["Lịch sử Việt Nam", "AI & Công nghệ", "Khám phá Vũ trụ", "Toán logic"].map((sug) => (
              <button
                key={sug}
                type="button"
                onClick={() => setTopic(sug)}
                className="px-2.5 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 border border-slate-300"
              >
                {sug}
              </button>
            ))}
          </div>

          {/* Format */}
          <div>
            <label className="text-xs font-black text-slate-800 uppercase block mb-1">
              Thể thức:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setFormat("STANDARD");
                }}
                className={cn(
                  "p-2.5 rounded-2xl border-2 border-black text-left text-xs font-black transition-all flex items-center justify-between",
                  format === "STANDARD" ? "bg-[#FF8E8E] shadow-[2px_2px_0px_#000]" : "bg-white"
                )}
              >
                <span>Trắc nghiệm</span>
                {format === "STANDARD" && <CheckCircle className="w-3.5 h-3.5" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setFormat("OLYMPIA");
                }}
                className={cn(
                  "p-2.5 rounded-2xl border-2 border-black text-left text-xs font-black transition-all flex items-center justify-between",
                  format === "OLYMPIA" ? "bg-[#FFB74D] shadow-[2px_2px_0px_#000]" : "bg-white"
                )}
              >
                <span>Olympia</span>
                {format === "OLYMPIA" && <CheckCircle className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Access: Public vs Private */}
          <div>
            <label className="text-xs font-black text-slate-800 uppercase block mb-1">
              Quyền riêng tư:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setIsPublic(true);
                }}
                className={cn(
                  "p-2 rounded-xl border-2 border-black text-left text-xs font-black flex items-center justify-between",
                  isPublic ? "bg-[#C7F284] shadow-[1px_2px_0px_#000]" : "bg-white"
                )}
              >
                <span className="flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5" /> Công khai
                </span>
                {isPublic && <CheckCircle className="w-3 h-3" />}
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  if (!user) {
                    openAuthModal("LOGIN");
                  }
                  setIsPublic(false);
                }}
                className={cn(
                  "p-2 rounded-xl border-2 border-black text-left text-xs font-black flex items-center justify-between",
                  !isPublic ? "bg-[#FFA39E] shadow-[1px_2px_0px_#000]" : "bg-white"
                )}
              >
                <span className="flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5" /> Riêng tư {!user && "(🔒)"}
                </span>
                {!isPublic && <CheckCircle className="w-3 h-3" />}
              </button>
            </div>
          </div>

          {/* Submit */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-2.5 rounded-full bg-[#183A37] text-white font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center justify-center gap-1.5 disabled:opacity-60 mt-1"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#FFB74D]" /> Đang tạo...
              </>
            ) : (
              <>
                <Bot className="w-4 h-4 text-[#FFB74D]" /> Tạo câu hỏi ngay
              </>
            )}
          </button>
        </form>

        {statusMessage && (
          <div className="p-2 rounded-xl bg-slate-100 text-xs font-bold text-slate-800 text-center">
            {statusMessage}
          </div>
        )}

        {/* Generated Questions action */}
        {generatedQuestions && generatedQuestions.length > 0 && (
          <div className="flex flex-col gap-2 pt-2 border-t border-slate-200">
            <button
              onClick={handleCreateRoomWithAI}
              disabled={isSavingRoom}
              className="w-full py-2.5 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center justify-center gap-1.5 disabled:opacity-60"
            >
              {isSavingRoom ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Đang chuẩn bị phòng...
                </>
              ) : (
                <>
                  Mở phòng chờ ngay <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
