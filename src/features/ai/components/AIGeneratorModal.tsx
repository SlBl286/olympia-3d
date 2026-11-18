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
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useRouter } from "next/navigation";

interface AIGeneratorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onRoomCreated?: (roomId: string) => void;
  onApplyQuestions?: (
    questions: Question[],
    cnvData?: CNVData,
    meta?: { topic: string; format: QuizFormat; difficulty: string }
  ) => void;
}

export const AIGeneratorModal: React.FC<AIGeneratorModalProps> = ({
  isOpen,
  onClose,
  onRoomCreated,
  onApplyQuestions,
}) => {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const guestName = useAuthStore((s) => s.guestName);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const createRoomLocal = useRoomStore((s) => s.createRoom);
  const deepseekApiKey = useRoomStore((s) => s.deepseekApiKey);
  const setDeepseekApiKey = useRoomStore((s) => s.setDeepseekApiKey);

  const [aiProvider, setAiProvider] = useState<"DEEPSEEK" | "GEMINI">("DEEPSEEK");
  const [topic, setTopic] = useState("Kiến thức tổng hợp (Âm nhạc, Phim ảnh, Lịch sử, Khoa học, Thể thao...)");
  const [format, setFormat] = useState<QuizFormat>("STANDARD");
  const [isPublic, setIsPublic] = useState<boolean>(true);
  const [questionCount, setQuestionCount] = useState(20);
  const [difficulty, setDifficulty] = useState<"Dễ" | "Trung bình" | "Khó" | "Chuyên sâu">("Trung bình");
  const [apiKeyInput, setApiKeyInput] = useState(deepseekApiKey);
  const [showKeyConfig, setShowKeyConfig] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [isSavingRoom, setIsSavingRoom] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [generatedQuestions, setGeneratedQuestions] = useState<Question[] | null>(null);
  const [generatedCnv, setGeneratedCnv] = useState<CNVData | undefined>(undefined);
  const [showDetails, setShowDetails] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      alert("Vui lòng nhập chủ đề!");
      return;
    }

    if (!user) {
      alert("Bạn cần đăng nhập tài khoản để tạo và lưu bộ câu hỏi AI vào hệ thống!");
      openAuthModal("LOGIN");
      return;
    }

    sound.playClick();
    setIsLoading(true);
    setStatusMessage(`AI (${aiProvider === "GEMINI" ? "Google Gemini" : "DeepSeek"}) đang soạn câu hỏi...`);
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
          provider: aiProvider,
          apiKey: apiKeyInput.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (data.success && Array.isArray(data.questions)) {
        sound.playCorrect();
        setGeneratedQuestions(data.questions);
        setGeneratedCnv(data.cnvData);
        setStatusMessage(data.message || `Tạo thành công ${data.questions.length} câu hỏi.`);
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

    if (!user) {
      alert("Bạn cần đăng nhập tài khoản để lưu bộ câu hỏi này vào hệ thống!");
      openAuthModal("LOGIN");
      return;
    }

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
          userId: user.id,
        }),
      });
      const quizData = await quizRes.json();
      if (!quizData.success) {
        if (quizData.requireLogin) {
          openAuthModal("LOGIN");
          return;
        }
        throw new Error(quizData.message || "Lỗi lưu bộ câu hỏi");
      }

      const quizId = quizData.quizId || `quiz-${Date.now()}`;

      // 2. Create Live Room lobby with PIN in PostgreSQL live_rooms
      const roomRes = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quizId,
          hostId: user.id,
          hostName: user.username || guestName || "Chủ phòng",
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
    } catch (e: any) {
      console.error(e);
      alert(e?.message || "Lỗi khi lưu bộ đề vào hệ thống!");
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
            <Bot className="w-5 h-5 text-indigo-600" /> Tạo Đề Bằng AI (DeepSeek & Gemini)
          </h3>
          <p className="text-xs text-slate-500 font-medium">
            AI tự động soạn đề thi chuẩn hóa và lưu trực tiếp vào cơ sở dữ liệu.
          </p>
        </div>

        {/* Require Login Alert if not signed in */}
        {!user && (
          <div className="p-3.5 rounded-2xl bg-amber-50 border-2 border-black flex items-center justify-between text-xs font-bold text-amber-950 shadow-[2px_2px_0px_#000]">
            <span className="flex items-center gap-2">
              <Lock className="w-4 h-4 text-amber-700 shrink-0" />
              <span>Cần đăng nhập tài khoản để tạo và lưu bộ đề!</span>
            </span>
            <button
              type="button"
              onClick={() => openAuthModal("LOGIN")}
              className="px-3.5 py-1.5 bg-black text-[#C7F284] rounded-xl text-xs font-black shrink-0 hover:bg-slate-800 border border-black shadow-sm"
            >
              Đăng nhập ngay
            </button>
          </div>
        )}

        {/* Provider Selector: DeepSeek vs Google Gemini */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-black text-slate-800 uppercase block">
            Chọn Mô Hình AI:
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setAiProvider("DEEPSEEK");
              }}
              className={cn(
                "p-2.5 rounded-2xl border-2 border-black text-left text-xs font-black transition-all flex items-center justify-between",
                aiProvider === "DEEPSEEK" ? "bg-[#C7F284] shadow-[2px_2px_0px_#000]" : "bg-white hover:bg-slate-50"
              )}
            >
              <div className="flex flex-col">
                <span className="flex items-center gap-1">⚡ DeepSeek AI</span>
                <span className="text-[10px] font-normal text-slate-600">deepseek-chat</span>
              </div>
              {aiProvider === "DEEPSEEK" && <CheckCircle className="w-4 h-4 text-black" />}
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setAiProvider("GEMINI");
              }}
              className={cn(
                "p-2.5 rounded-2xl border-2 border-black text-left text-xs font-black transition-all flex items-center justify-between",
                aiProvider === "GEMINI" ? "bg-[#C7F284] shadow-[2px_2px_0px_#000]" : "bg-white hover:bg-slate-50"
              )}
            >
              <div className="flex flex-col">
                <span className="flex items-center gap-1">✨ Google Gemini</span>
                <span className="text-[10px] font-normal text-slate-600">gemini-2.0-flash</span>
              </div>
              {aiProvider === "GEMINI" && <CheckCircle className="w-4 h-4 text-black" />}
            </button>
          </div>
        </div>

        {/* API Key setting */}
        <div className="p-2.5 bg-slate-100 rounded-2xl border border-slate-300 flex flex-col gap-1.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-black text-slate-700 flex items-center gap-1">
              <Key className="w-3 h-3 text-amber-500" /> API Key ({aiProvider === "GEMINI" ? "Gemini" : "DeepSeek"}):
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
                placeholder={aiProvider === "GEMINI" ? "AIzaSy... (hoặc để trống dùng .env)" : "sk-xxxx... (hoặc để trống dùng .env)"}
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
              {apiKeyInput ? "Đã nhập key tùy chỉnh" : "Đang sử dụng cấu hình mặc định máy chủ"}
            </span>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleGenerate} className="flex flex-col gap-3">
          <div>
            <label className="text-xs font-black text-slate-800 uppercase block mb-1">
              Chủ đề câu hỏi:
            </label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="VD: Kiến thức tổng hợp (Âm nhạc, Phim ảnh, Lịch sử, Khoa học...)"
              className="w-full px-3.5 py-2 rounded-xl bg-white border-2 border-black text-xs font-bold focus:outline-none"
            />
          </div>

          {/* Quick mixed topics */}
          <div className="flex flex-wrap gap-1">
            {[
              { label: "🌟 Tổng hợp (Hỗn hợp)", val: "Kiến thức tổng hợp (Âm nhạc, Phim ảnh, Lịch sử, Khoa học, Thể thao...)" },
              { label: "🎵 Âm nhạc", val: "Âm nhạc Việt Nam & Quốc tế (Ca sĩ, nhạc sĩ, bài hát bất hủ)" },
              { label: "🎬 Phim ảnh", val: "Điện ảnh & Phim ảnh (Oscar, bom tấn Hollywood, diễn viên)" },
              { label: "📜 Lịch sử", val: "Lịch sử Việt Nam & Thế giới (Nhân vật, sự kiện, chiến công)" },
              { label: "🔬 Khoa học", val: "Khoa học tự nhiên, Công nghệ & Vũ trụ" },
              { label: "🌍 Địa lý", val: "Địa lý & Văn hóa các quốc gia (Kỳ quan, thủ đô)" },
              { label: "⚽ Thể thao", val: "Thể thao đỉnh cao (World Cup, Olympic) & Đời sống" },
            ].map((sug) => (
              <button
                key={sug.label}
                type="button"
                onClick={() => setTopic(sug.val)}
                className="px-2.5 py-0.5 rounded-full bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 border border-slate-300 transition-colors"
              >
                {sug.label}
              </button>
            ))}
          </div>

          {/* Format */}
          <div>
            <label className="text-xs font-black text-slate-800 uppercase block mb-1">
              Thể thức thi đấu:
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
                <span>Trắc nghiệm (Quiz.com)</span>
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
                <span>4 Vòng Olympia</span>
                {format === "OLYMPIA" && <CheckCircle className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          {/* Question count for both STANDARD and OLYMPIA */}
          <div>
            <div className="flex justify-between items-center text-xs font-black text-slate-800 uppercase mb-1">
              <span>Số lượng câu hỏi:</span>
              <span className="font-mono text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                {questionCount} câu {questionCount === 40 && "(Tối đa)"}
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={40}
              step={1}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full accent-black cursor-pointer"
            />
            {/* Quick Count Selector */}
            <div className="grid grid-cols-4 gap-1.5 mt-1.5">
              {[10, 20, 30, 40].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setQuestionCount(num)}
                  className={cn(
                    "py-1 rounded-lg text-xs font-black border border-black transition-all",
                    questionCount === num
                      ? "bg-black text-[#C7F284] shadow-[1px_1px_0px_#000]"
                      : "bg-white text-slate-700 hover:bg-slate-100"
                  )}
                >
                  {num === 40 ? "40 (Tối đa)" : `${num} câu`}
                </button>
              ))}
            </div>
            {format === "OLYMPIA" && (
              <p className="text-[10px] text-slate-500 mt-1 italic">
                * Olympia sẽ tự động phân bổ câu hỏi vào 4 vòng: Khởi động, Chướng ngại vật, Tăng tốc, Về đích.
              </p>
            )}
          </div>

          {/* Difficulty */}
          <div>
            <label className="text-xs font-black text-slate-800 uppercase block mb-1">
              Độ khó:
            </label>
            <div className="grid grid-cols-4 gap-1.5">
              {(["Dễ", "Trung bình", "Khó", "Chuyên sâu"] as const).map((diff) => (
                <button
                  key={diff}
                  type="button"
                  onClick={() => setDifficulty(diff)}
                  className={cn(
                    "py-1.5 rounded-xl border border-black text-xs font-bold transition-all",
                    difficulty === diff ? "bg-black text-white" : "bg-white text-slate-700"
                  )}
                >
                  {diff}
                </button>
              ))}
            </div>
          </div>

          {/* Access: Public vs Private */}
          <div>
            <label className="text-xs font-black text-slate-800 uppercase block mb-1">
              Quyền hiển thị:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setIsPublic(true)}
                className={cn(
                  "p-2 rounded-xl border-2 border-black text-xs font-bold flex items-center justify-center gap-1.5 transition-all",
                  isPublic ? "bg-[#C7F284] text-black shadow-[1px_2px_0px_#000]" : "bg-white text-slate-600"
                )}
              >
                <Globe className="w-3.5 h-3.5" /> Công khai
              </button>
              <button
                type="button"
                onClick={() => setIsPublic(false)}
                className={cn(
                  "p-2 rounded-xl border-2 border-black text-xs font-bold flex items-center justify-center gap-1.5 transition-all",
                  !isPublic ? "bg-[#FFA39E] text-black shadow-[1px_2px_0px_#000]" : "bg-white text-slate-600"
                )}
              >
                <Lock className="w-3.5 h-3.5" /> Riêng tư
              </button>
            </div>
          </div>

          {/* Submit AI Generate Button */}
          <button
            type="submit"
            disabled={isLoading || !topic.trim() || !user}
            className="mt-2 w-full py-3 rounded-2xl bg-[#183A37] text-white font-black text-xs uppercase tracking-wider border-2 border-black shadow-[3px_3px_0px_#000] hover:bg-[#204d49] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-[#C7F284]" />
                <span>AI đang soạn thảo đề thi...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4 text-[#C7F284]" />
                <span>Bắt đầu soạn đề với {aiProvider === "GEMINI" ? "Gemini" : "DeepSeek"}</span>
              </>
            )}
          </button>
        </form>

        {/* Status Message */}
        {statusMessage && (
          <div className="p-3 bg-slate-100 rounded-2xl border border-slate-300 text-xs font-bold text-slate-800 flex items-center gap-2">
            <span>ℹ️</span>
            <span>{statusMessage}</span>
          </div>
        )}

        {/* Preview Generated Questions & Save Button */}
        {generatedQuestions && generatedQuestions.length > 0 && (
          <div className="pt-2 border-t-2 border-black flex flex-col gap-3">
            {/* Anti-spoiler ready card: Do not reveal questions and answers so the creator can play */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50 to-indigo-50 border-2 border-black shadow-[3px_3px_0px_#000] flex flex-col gap-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-emerald-950 font-black text-sm">
                  <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                  <span>Bộ câu hỏi đã tạo thành công!</span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-black text-[#C7F284] text-[10px] font-black">
                  {generatedQuestions.length} câu
                </span>
              </div>

              <div className="p-2.5 rounded-xl bg-white/95 border border-slate-300 text-xs text-slate-700 flex items-center gap-2 shadow-sm">
                <Lock className="w-4 h-4 text-amber-600 shrink-0" />
                <span>
                  <strong>Nội dung & đáp án được bảo mật</strong> để bạn có thể cùng mọi người thi đấu trực tiếp ngay bây giờ mà không lo lộ đáp án!
                </span>
              </div>

              {/* Summary Badges */}
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-400 text-slate-800 text-[11px] font-bold">
                  🎯 Đa dạng: Trắc nghiệm, Sắp xếp, Đoán số, Điền từ
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-400 text-slate-800 text-[11px] font-bold">
                  🖼️ Kèm ảnh Unsplash & Video YouTube
                </span>
              </div>

              {/* Optional detail toggle */}
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowDetails(!showDetails)}
                  className="text-[11px] text-slate-500 hover:text-slate-800 font-bold underline"
                >
                  {showDetails ? "Ẩn danh sách câu hỏi" : "Xem trước câu hỏi (Cảnh báo: Sẽ hiện đáp án)"}
                </button>
              </div>

              {showDetails && (
                <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 mt-1 border-t border-slate-300 pt-2">
                  {generatedQuestions.map((q, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-xl bg-white border border-slate-300 text-xs flex flex-col gap-0.5"
                    >
                      <div className="font-bold text-slate-900 line-clamp-1">
                        #{idx + 1}. {q.prompt}
                      </div>
                      <div className="text-[10px] text-slate-500 flex items-center justify-between">
                        <span>Lĩnh vực: {q.category}</span>
                        <span className="text-emerald-700 font-bold">Đáp án: {q.correctAnswer}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2">
              {onApplyQuestions && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playCorrect();
                    onApplyQuestions(generatedQuestions, generatedCnv, {
                      topic,
                      format,
                      difficulty,
                    });
                    onClose();
                  }}
                  className="w-full py-2.5 rounded-2xl bg-[#FFE4A0] text-black font-black text-xs uppercase tracking-wider border-2 border-black shadow-[2px_3px_0px_#000] hover:bg-[#fed97a] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-amber-700" />
                  <span>Áp dụng vào bộ đề đang soạn ({generatedQuestions.length} câu)</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCreateRoomWithAI}
                disabled={isSavingRoom}
                className="w-full py-3 rounded-2xl bg-[#C7F284] text-black font-black text-xs uppercase tracking-wider border-2 border-black shadow-[3px_4px_0px_#000] hover:bg-[#b6e56e] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isSavingRoom ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-black" />
                    <span>Đang lưu vào cơ sở dữ liệu...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 text-black" />
                    <span>Lưu vào DB & Bắt đầu phòng thi</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
