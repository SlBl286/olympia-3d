"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { QuizFormat } from "@/features/rooms/types";
import { Question, CNVData } from "@/features/questions/types";
import { DEFAULT_CNV } from "@/data/defaultQuestions";
import { AIGeneratorModal } from "@/features/ai/components/AIGeneratorModal";
import { sound } from "@/lib/sound";
import {
  Sparkles,
  Plus,
  ArrowRight,
  Flame,
  Award,
  Bot,
  Trash2,
  CheckCircle,
  HelpCircle,
  ArrowLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function CreateRoomPage() {
  const router = useRouter();
  const createRoom = useRoomStore((s) => s.createRoom);

  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [format, setFormat] = useState<QuizFormat>("STANDARD");
  const [difficulty, setDifficulty] = useState<"Dễ" | "Trung bình" | "Khó" | "Chuyên sâu">("Trung bình");
  const [timePerQuestion, setTimePerQuestion] = useState(20);
  const [showAIModal, setShowAIModal] = useState(false);

  // Manual questions list
  const [questions, setQuestions] = useState<Question[]>([
    {
      id: "manual-1",
      round: "STANDARD" as any,
      prompt: "Nêu câu hỏi đầu tiên của bạn ở đây...",
      category: "Kiến thức chung",
      options: ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      correctAnswer: "Phương án A",
      timeLimit: 20,
      points: 1000,
      explanation: "Giải thích đáp án chính xác",
    },
  ]);

  const handleAddQuestion = () => {
    sound.playClick();
    const newQ: Question = {
      id: `manual-${Date.now()}`,
      round: format === "STANDARD" ? ("STANDARD" as any) : "KHOI_DONG",
      prompt: `Câu hỏi số ${questions.length + 1}...`,
      category: topic || "Tổng hợp",
      options: ["Lựa chọn 1", "Lựa chọn 2", "Lựa chọn 3", "Lựa chọn 4"],
      correctAnswer: "Lựa chọn 1",
      timeLimit: timePerQuestion,
      points: format === "STANDARD" ? 1000 : 10,
      explanation: "",
    };
    setQuestions([...questions, newQ]);
  };

  const handleUpdateQuestion = (idx: number, field: keyof Question, value: any) => {
    setQuestions((prev) => {
      const copy = [...prev];
      copy[idx] = { ...copy[idx], [field]: value };
      return copy;
    });
  };

  const handleUpdateOption = (qIdx: number, oIdx: number, val: string) => {
    setQuestions((prev) => {
      const copy = [...prev];
      const opts = [...(copy[qIdx].options || [])];
      opts[oIdx] = val;
      copy[qIdx] = { ...copy[qIdx], options: opts };
      return copy;
    });
  };

  const handleDeleteQuestion = (idx: number) => {
    if (questions.length <= 1) {
      alert("Đề thi cần có ít nhất 1 câu hỏi!");
      return;
    }
    sound.playClick();
    setQuestions(questions.filter((_, i) => i !== idx));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !topic.trim()) {
      alert("Vui lòng điền đầy đủ tiêu đề và chủ đề phòng thi!");
      return;
    }

    sound.playCorrect();
    const newRoom = createRoom({
      title,
      topic,
      format,
      difficulty,
      timePerQuestion,
      questions,
      cnvData: format === "OLYMPIA" ? DEFAULT_CNV : undefined,
    });

    router.push(`/room/${newRoom.id}`);
  };

  return (
    <div className="flex-1 bg-slate-50 py-10 px-4">
      <div className="max-w-4xl mx-auto flex flex-col gap-8">
        {/* Top Header */}
        <div className="flex items-center justify-between border-b border-slate-200 pb-6">
          <div className="flex items-center gap-3">
            <Link
              href="/rooms"
              className="p-2 rounded-xl text-slate-500 hover:text-slate-800 hover:bg-slate-100 border border-slate-200"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-sky-600 bg-sky-50 px-2 py-0.5 rounded-full">
                  Khởi Tạo Đề Thi
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                TẠO PHÒNG THI MỚI
              </h1>
            </div>
          </div>

          {/* Quick AI Trigger */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowAIModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-black text-xs shadow-md shadow-sky-500/25 hover:scale-105 transition-all"
          >
            <Bot className="w-4 h-4" /> Sinh đề tự động bằng AI
          </button>
        </div>

        {/* Main Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-6">
          {/* Format Selector: Standard vs Olympia */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-3">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              1. Chọn định dạng thi đấu:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setFormat("STANDARD");
                }}
                className={cn(
                  "p-4 rounded-2xl border-2 text-left transition-all flex flex-col gap-1.5",
                  format === "STANDARD"
                    ? "bg-rose-50/50 border-rose-500 shadow-md ring-2 ring-rose-200"
                    : "bg-white border-slate-200 hover:border-slate-300"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-rose-500" /> Kiểu Bình Thường (2D Quizizz)
                  </span>
                  {format === "STANDARD" && <CheckCircle className="w-4 h-4 text-rose-600" />}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Trắc nghiệm 4 lựa chọn tốc độ cao, tính điểm + combo streak, giao diện 2D màu sắc sống động.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setFormat("OLYMPIA");
                }}
                className={cn(
                  "p-4 rounded-2xl border-2 text-left transition-all flex flex-col gap-1.5",
                  format === "OLYMPIA"
                    ? "bg-amber-50/50 border-amber-500 shadow-md ring-2 ring-amber-200"
                    : "bg-white border-slate-200 hover:border-slate-300"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-amber-500" /> Format Olympia (4 Vòng)
                  </span>
                  {format === "OLYMPIA" && <CheckCircle className="w-4 h-4 text-amber-600" />}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed">
                  Đầy đủ thể thức 4 vòng: Khởi Động, Vượt Chướng Ngại Vật, Tăng Tốc, Về Đích và Bục vinh danh.
                </p>
              </button>
            </div>
          </div>

          {/* Room Metadata */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-4">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              2. Thông tin phòng thi:
            </h3>

            <div>
              <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                Tiêu đề bài thi:
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Kiểm tra kiến thức Trí Tuệ Nhân Tạo & DeepSeek..."
                className="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold focus:ring-2 focus:ring-sky-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                  Chủ đề / Lĩnh vực:
                </label>
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Công nghệ, Khoa học..."
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                />
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                  Độ khó:
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  <option value="Dễ">Dễ</option>
                  <option value="Trung bình">Trung bình</option>
                  <option value="Khó">Khó</option>
                  <option value="Chuyên sâu">Chuyên sâu</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                  Thời gian mỗi câu:
                </label>
                <select
                  value={timePerQuestion}
                  onChange={(e) => setTimePerQuestion(parseInt(e.target.value) || 20)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                >
                  <option value={10}>10 giây</option>
                  <option value={15}>15 giây</option>
                  <option value={20}>20 giây</option>
                  <option value={30}>30 giây</option>
                  <option value={60}>60 giây</option>
                </select>
              </div>
            </div>
          </div>

          {/* Question List Editor */}
          <div className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  3. Danh sách câu hỏi ({questions.length} câu):
                </h3>
                <p className="text-[11px] text-slate-500">
                  Tự soạn các câu hỏi hoặc nhấn nút &quot;Sinh đề AI&quot; để DeepSeek soạn tự động.
                </p>
              </div>

              <button
                type="button"
                onClick={handleAddQuestion}
                className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-sky-50 text-sky-700 font-bold text-xs border border-sky-200 hover:bg-sky-100 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm câu hỏi
              </button>
            </div>

            {/* Questions List */}
            <div className="flex flex-col gap-4">
              {questions.map((q, idx) => (
                <div
                  key={q.id || idx}
                  className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-sky-700 bg-sky-100 px-2.5 py-0.5 rounded-lg">
                      Câu #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(idx)}
                      className="text-slate-400 hover:text-rose-500 p-1"
                      title="Xóa câu hỏi này"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                      Nội dung câu hỏi:
                    </label>
                    <textarea
                      rows={2}
                      value={q.prompt}
                      onChange={(e) => handleUpdateQuestion(idx, "prompt", e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-sky-500"
                    />
                  </div>

                  {/* 4 Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options?.map((opt, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-1.5">
                        <span className="w-6 h-6 rounded-lg bg-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {String.fromCharCode(65 + oIdx)}
                        </span>
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => handleUpdateOption(idx, oIdx, e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Correct Answer */}
                  <div>
                    <label className="text-[11px] font-bold text-emerald-700 uppercase block mb-1">
                      Đáp án chính xác (phải khớp 1 trong 4 lựa chọn trên):
                    </label>
                    <input
                      type="text"
                      value={q.correctAnswer}
                      onChange={(e) => handleUpdateQuestion(idx, "correctAnswer", e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-emerald-300 text-xs font-bold text-emerald-800 focus:ring-2 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Submit */}
          <div className="flex items-center justify-end gap-3 pt-4">
            <Link
              href="/rooms"
              className="px-6 py-3 rounded-2xl border border-slate-200 text-slate-700 text-xs font-bold hover:bg-slate-100 transition-colors"
            >
              Hủy bỏ
            </Link>
            <button
              type="submit"
              className="flex items-center gap-2 px-8 py-3.5 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-black text-sm shadow-xl shadow-sky-500/25 hover:scale-105 transition-all"
            >
              <CheckCircle className="w-4 h-4" /> Hoàn tất & Mở phòng thi ngay
            </button>
          </div>
        </form>

        {/* AI Generator Modal */}
        <AIGeneratorModal
          isOpen={showAIModal}
          onClose={() => setShowAIModal(false)}
          onRoomCreated={(id) => router.push(`/room/${id}`)}
        />
      </div>
    </div>
  );
}

