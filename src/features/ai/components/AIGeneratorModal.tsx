"use client";

import React, { useState } from "react";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { QuizFormat } from "@/features/rooms/types";
import { Question, CNVData } from "@/features/questions/types";
import { sound } from "@/lib/sound";
import {
  Sparkles,
  Bot,
  Key,
  HelpCircle,
  Zap,
  CheckCircle,
  Loader2,
  X,
  ArrowRight,
  Flame,
  Award,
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
  const createRoom = useRoomStore((s) => s.createRoom);
  const deepseekApiKey = useRoomStore((s) => s.deepseekApiKey);
  const setDeepseekApiKey = useRoomStore((s) => s.setDeepseekApiKey);

  const [topic, setTopic] = useState("");
  const [format, setFormat] = useState<QuizFormat>("STANDARD");
  const [questionCount, setQuestionCount] = useState(6);
  const [difficulty, setDifficulty] = useState<"Dễ" | "Trung bình" | "Khó" | "Chuyên sâu">("Trung bình");
  const [apiKeyInput, setApiKeyInput] = useState(deepseekApiKey);
  const [showKeyConfig, setShowKeyConfig] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [generatedQuestions, setGeneratedQuestions] = useState<Question[] | null>(null);
  const [generatedCnv, setGeneratedCnv] = useState<CNVData | undefined>(undefined);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!topic.trim()) {
      alert("Vui lòng nhập chủ đề câu hỏi!");
      return;
    }

    sound.playClick();
    setIsLoading(true);
    setStatusMessage("Đang kết nối DeepSeek AI & biên soạn câu hỏi...");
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
        setStatusMessage(data.message || "Tạo câu hỏi thành công!");
      } else {
        sound.playWrong();
        setStatusMessage(data.message || "Không thể tạo câu hỏi. Vui lòng thử lại.");
      }
    } catch (err: any) {
      sound.playWrong();
      setStatusMessage("Lỗi mạng khi gọi API DeepSeek. Vui lòng kiểm tra lại kết nối.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateRoomWithAI = () => {
    if (!generatedQuestions || generatedQuestions.length === 0) return;

    sound.playCorrect();
    const newRoom = createRoom({
      title: `${topic} (${format === "STANDARD" ? "Quiz 2D" : "Olympia Format"})`,
      topic,
      format,
      difficulty,
      questions: generatedQuestions,
      cnvData: generatedCnv,
      isAiGenerated: true,
    });

    onClose();
    if (onRoomCreated) {
      onRoomCreated(newRoom.id);
    } else {
      router.push(`/room/${newRoom.id}`);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl border border-sky-100 flex flex-col gap-6 max-h-[92vh] overflow-y-auto animate-scaleUp">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-sky-500 via-indigo-500 to-amber-400 flex items-center justify-center text-white shadow-md">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-slate-900 tracking-tight">
                  TẠO ĐỀ THI BẰNG DEEPSEEK AI
                </h3>
                <span className="text-[10px] font-black uppercase px-2 py-0.5 rounded-full bg-sky-100 text-sky-800">
                  AI Generator
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Tự động sinh bộ câu hỏi chất lượng cao theo format Bình thường hoặc Olympia.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* API Key Toggle Banner */}
        <div className="bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 flex flex-col gap-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 flex items-center gap-1.5">
              <Key className="w-3.5 h-3.5 text-amber-500" /> DeepSeek API Key:
            </span>
            <button
              type="button"
              onClick={() => setShowKeyConfig(!showKeyConfig)}
              className="text-sky-600 font-bold hover:underline"
            >
              {showKeyConfig ? "Ẩn cấu hình" : "Chỉnh sửa API Key"}
            </button>
          </div>

          {showKeyConfig ? (
            <div className="flex gap-2 mt-1">
              <input
                type="password"
                value={apiKeyInput}
                onChange={(e) => {
                  setApiKeyInput(e.target.value);
                  setDeepseekApiKey(e.target.value);
                }}
                placeholder="sk-xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx (hoặc dùng .env)"
                className="flex-1 px-3 py-1.5 rounded-xl border border-slate-300 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setShowKeyConfig(false);
                }}
                className="px-3 py-1.5 bg-sky-500 text-white rounded-xl text-xs font-bold"
              >
                Lưu
              </button>
            </div>
          ) : (
            <div className="text-[11px] text-slate-500 flex items-center justify-between">
              <span>
                {apiKeyInput ? "●●●●●●●●●●●● (Đã cài đặt trong máy)" : "Đang dùng API Key trong .env hoặc Smart Fallback"}
              </span>
              <span className="text-emerald-600 font-bold flex items-center gap-1">
                <CheckCircle className="w-3 h-3" /> Sẵn sàng
              </span>
            </div>
          )}
        </div>

        {/* Form Inputs */}
        <form onSubmit={handleGenerate} className="flex flex-col gap-4">
          {/* Topic */}
          <div>
            <label className="text-xs font-bold text-slate-700 uppercase block mb-1.5">
              Chủ đề bài thi:
            </label>
            <input
              type="text"
              required
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="VD: Lịch sử Việt Nam thời Lý - Trần, AI & DeepSeek, Khám phá đại dương..."
              className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>

          {/* Quick Suggestions Chips */}
          <div className="flex flex-wrap gap-1.5">
            {[
              "Trí tuệ nhân tạo & DeepSeek",
              "Lịch sử Điện Biên Phủ",
              "Khám phá Hệ Mặt Trời",
              "Toán logic & Tư duy",
              "Văn học Việt Nam hiện đại",
            ].map((sug) => (
              <button
                key={sug}
                type="button"
                onClick={() => setTopic(sug)}
                className="px-2.5 py-1 rounded-lg bg-sky-50 text-sky-700 text-[11px] font-medium border border-sky-200 hover:bg-sky-100 transition-colors"
              >
                + {sug}
              </button>
            ))}
          </div>

          {/* Format Selector: Standard vs Olympia */}
          <div>
            <label className="text-xs font-bold text-slate-700 uppercase block mb-1.5">
              Chọn format phòng thi:
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setFormat("STANDARD");
                }}
                className={cn(
                  "p-3.5 rounded-2xl border-2 text-left transition-all flex flex-col gap-1",
                  format === "STANDARD"
                    ? "bg-sky-50/80 border-sky-500 shadow-sm"
                    : "bg-white border-slate-200 hover:border-slate-300"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-rose-500" /> Kiểu Bình Thường
                  </span>
                  {format === "STANDARD" && <CheckCircle className="w-4 h-4 text-sky-600" />}
                </div>
                <p className="text-[11px] text-slate-500 leading-tight">
                  Trắc nghiệm 2D Quizizz style, tính điểm tốc độ và chuỗi combo streak!
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setFormat("OLYMPIA");
                }}
                className={cn(
                  "p-3.5 rounded-2xl border-2 text-left transition-all flex flex-col gap-1",
                  format === "OLYMPIA"
                    ? "bg-amber-50/80 border-amber-500 shadow-sm"
                    : "bg-white border-slate-200 hover:border-slate-300"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-500" /> Format Olympia
                  </span>
                  {format === "OLYMPIA" && <CheckCircle className="w-4 h-4 text-amber-600" />}
                </div>
                <p className="text-[11px] text-slate-500 leading-tight">
                  Trọn bộ 4 vòng thi: Khởi Động, Vượt CNV, Tăng Tốc và Về Đích!
                </p>
              </button>
            </div>
          </div>

          {/* Difficulty & Count */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-bold text-slate-700 uppercase block mb-1">
                Độ khó:
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800"
              >
                <option value="Dễ">Dễ</option>
                <option value="Trung bình">Trung bình</option>
                <option value="Khó">Khó</option>
                <option value="Chuyên sâu">Chuyên sâu</option>
              </select>
            </div>

            {format === "STANDARD" ? (
              <div>
                <label className="text-xs font-bold text-slate-700 uppercase block mb-1">
                  Số câu hỏi:
                </label>
                <select
                  value={questionCount}
                  onChange={(e) => setQuestionCount(parseInt(e.target.value) || 6)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800"
                >
                  <option value={4}>4 câu</option>
                  <option value={6}>6 câu</option>
                  <option value={8}>8 câu</option>
                  <option value={10}>10 câu</option>
                  <option value={12}>12 câu</option>
                </select>
              </div>
            ) : (
              <div>
                <label className="text-xs font-bold text-slate-700 uppercase block mb-1">
                  Cấu trúc vòng thi:
                </label>
                <div className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 font-semibold">
                  Trọn gói 4 vòng (15 câu)
                </div>
              </div>
            )}
          </div>

          {/* Generate Button */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-sky-500 via-indigo-600 to-amber-500 text-white font-black text-sm shadow-xl shadow-sky-500/25 hover:scale-[1.01] transition-all flex items-center justify-center gap-2 disabled:opacity-70"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>DeepSeek AI đang soạn đề thi...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5" />
                <span>Sinh Đề Bằng DeepSeek AI</span>
              </>
            )}
          </button>
        </form>

        {/* Results Preview */}
        {statusMessage && (
          <div className="p-3.5 rounded-2xl bg-sky-50 border border-sky-200 text-xs text-sky-950 font-semibold">
            {statusMessage}
          </div>
        )}

        {generatedQuestions && generatedQuestions.length > 0 && (
          <div className="flex flex-col gap-3 pt-2 border-t border-slate-100">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-700">
                Đã tạo thành công {generatedQuestions.length} câu hỏi:
              </span>
              <button
                type="button"
                onClick={handleCreateRoomWithAI}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
              >
                Tạo phòng thi & Bắt đầu ngay <ArrowRight className="w-4 h-4" />
              </button>
            </div>

            <div className="max-h-48 overflow-y-auto flex flex-col gap-2 p-2 bg-slate-50 rounded-2xl border border-slate-200">
              {generatedQuestions.slice(0, 5).map((q, idx) => (
                <div key={q.id || idx} className="p-2.5 bg-white rounded-xl border text-xs">
                  <div className="font-bold text-slate-900 mb-1">
                    {idx + 1}. {q.prompt}
                  </div>
                  <div className="text-[11px] text-emerald-700 font-semibold">
                    ✓ Đáp án: {q.correctAnswer}
                  </div>
                </div>
              ))}
              {generatedQuestions.length > 5 && (
                <div className="text-center text-[11px] text-slate-400 font-semibold py-1">
                  + {generatedQuestions.length - 5} câu hỏi khác...
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

