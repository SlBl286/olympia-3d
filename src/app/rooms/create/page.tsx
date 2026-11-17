"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { QuizFormat } from "@/features/rooms/types";
import { Question } from "@/features/questions/types";
import { DEFAULT_CNV } from "@/data/defaultQuestions";
import { AIGeneratorModal } from "@/features/ai/components/AIGeneratorModal";
import { sound } from "@/lib/sound";
import {
  Plus,
  Flame,
  Award,
  Bot,
  Trash2,
  CheckCircle,
  ArrowLeft,
  Lock,
  Globe,
  LogIn,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function CreateRoomPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const guestName = useAuthStore((s) => s.guestName);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const createRoomLocal = useRoomStore((s) => s.createRoom);

  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [format, setFormat] = useState<QuizFormat>("STANDARD");
  const [isPublic, setIsPublic] = useState<boolean>(true);
  const [difficulty, setDifficulty] = useState<"Dễ" | "Trung bình" | "Khó" | "Chuyên sâu">("Trung bình");
  const [timePerQuestion, setTimePerQuestion] = useState(20);
  const [showAIModal, setShowAIModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Default questions
  const [questions, setQuestions] = useState<Question[]>([
    {
      id: "manual-1",
      round: "STANDARD" as any,
      prompt: "Thủ đô của Việt Nam là thành phố nào?",
      category: "Địa lý",
      options: ["Hà Nội", "Hồ Chí Minh", "Đà Nẵng", "Huế"],
      correctAnswer: "Hà Nội",
      timeLimit: 20,
      points: 1000,
      explanation: "Hà Nội là thủ đô của nước CHXHCN Việt Nam.",
    },
    {
      id: "manual-2",
      round: "STANDARD" as any,
      prompt: "Hành tinh nào gần Mặt Trời nhất trong Hệ Mặt Trời?",
      category: "Khoa học",
      options: ["Sao Thủy", "Sao Kim", "Trái Đất", "Sao Hỏa"],
      correctAnswer: "Sao Thủy",
      timeLimit: 20,
      points: 1000,
      explanation: "Sao Thủy (Mercury) là hành tinh gần Mặt Trời nhất.",
    },
  ]);

  const handleAddQuestion = () => {
    sound.playClick();
    const newQ: Question = {
      id: `manual-${Date.now()}`,
      round: format === "STANDARD" ? ("STANDARD" as any) : "KHOI_DONG",
      prompt: `Câu hỏi số ${questions.length + 1}...`,
      category: topic || "Tổng hợp",
      options: ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
      correctAnswer: "Phương án A",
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !topic.trim()) {
      alert("Vui lòng điền đầy đủ tiêu đề và chủ đề!");
      return;
    }

    // Check private quiz permission
    if (!isPublic && !user) {
      sound.playWrong();
      alert("Bạn cần đăng nhập để lưu bộ đề Riêng tư vào tài khoản!");
      openAuthModal("LOGIN");
      return;
    }

    sound.playClick();
    setIsSubmitting(true);

    try {
      // 1. Save quiz to PostgreSQL database
      const quizRes = await fetch("/api/quizzes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          topic,
          format,
          difficulty,
          timePerQuestion,
          isPublic,
          questions,
          cnvData: format === "OLYMPIA" ? DEFAULT_CNV : undefined,
          userId: user?.id || null,
        }),
      });

      const quizData = await quizRes.json();
      const quizId = quizData.quizId || `quiz-${Date.now()}`;

      // 2. Create Live Room lobby with PIN code
      const roomRes = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quizId,
          hostId: user?.id || `host-${Date.now()}`,
          hostName: user?.username || guestName || "Chủ phòng",
          title,
          topic,
          format,
          isPublic,
          questions,
          cnvData: format === "OLYMPIA" ? DEFAULT_CNV : undefined,
        }),
      });

      const roomData = await roomRes.json();

      // Also sync to local Zustand store as fallback
      createRoomLocal({
        title,
        topic,
        format,
        difficulty,
        timePerQuestion,
        questions,
        cnvData: format === "OLYMPIA" ? DEFAULT_CNV : undefined,
      });

      sound.playCorrect();

      if (roomData.success && roomData.data?.id) {
        router.push(`/room/${roomData.data.id}`);
      } else {
        router.push("/rooms");
      }
    } catch (err) {
      console.error(err);
      sound.playWrong();
      alert("Lỗi khi tạo phòng thi. Vui lòng thử lại!");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex-1 bg-[#FDFBF7] py-8 px-4">
      <div className="max-w-4xl mx-auto flex flex-col gap-6">
        {/* Top Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-black pb-5">
          <div className="flex items-center gap-3">
            <Link
              href="/rooms"
              onClick={() => sound.playClick()}
              className="p-2 rounded-full bg-white text-black border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-slate-50 transition-all"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div>
              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                TẠO BỘ ĐỀ MỚI
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Tạo bộ đề trắc nghiệm hoặc thể thức Olympia.
              </p>
            </div>
          </div>

          {/* Quick AI Trigger */}
          <button
            type="button"
            onClick={() => {
              sound.playClick();
              setShowAIModal(true);
            }}
            className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#183A37] text-white font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all self-start sm:self-auto"
          >
            <Bot className="w-4 h-4 text-[#FFB74D]" /> Sinh đề tự động bằng AI
          </button>
        </div>

        {/* Main Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-5">
          {/* Format Selector */}
          <div className="bg-white p-5 rounded-3xl border-2 border-black shadow-[3px_4px_0px_#000] flex flex-col gap-3">
            <label className="text-xs font-black text-slate-800 uppercase tracking-wider">
              1. Thể thức thi đấu:
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setFormat("STANDARD");
                }}
                className={cn(
                  "p-4 rounded-2xl border-2 border-black text-left transition-all flex flex-col gap-1.5",
                  format === "STANDARD"
                    ? "bg-[#FF8E8E] shadow-[3px_3px_0px_#000]"
                    : "bg-[#FFFDF9] hover:bg-slate-50"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-black" /> Trắc Nghiệm
                  </span>
                  {format === "STANDARD" && <CheckCircle className="w-4 h-4 text-black" />}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  Trắc nghiệm 4 lựa chọn, tính điểm tốc độ và chuỗi streak combo.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setFormat("OLYMPIA");
                }}
                className={cn(
                  "p-4 rounded-2xl border-2 border-black text-left transition-all flex flex-col gap-1.5",
                  format === "OLYMPIA"
                    ? "bg-[#FFB74D] shadow-[3px_3px_0px_#000]"
                    : "bg-[#FFFDF9] hover:bg-slate-50"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <Award className="w-4 h-4 text-black" /> Olympia
                  </span>
                  {format === "OLYMPIA" && <CheckCircle className="w-4 h-4 text-black" />}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  4 vòng: Khởi Động, Vượt Chướng Ngại Vật, Tăng Tốc, Về Đích.
                </p>
              </button>
            </div>
          </div>

          {/* Public vs Private Selector (YÊU CẦU CỐT LÕI) */}
          <div className="bg-white p-5 rounded-3xl border-2 border-black shadow-[3px_4px_0px_#000] flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-black text-slate-800 uppercase tracking-wider">
                2. Quyền riêng tư bộ đề:
              </label>
              {!user && !isPublic && (
                <button
                  type="button"
                  onClick={() => openAuthModal("LOGIN")}
                  className="text-xs font-black text-rose-600 hover:underline flex items-center gap-1"
                >
                  <LogIn className="w-3.5 h-3.5" /> Đăng nhập để lưu riêng tư
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {/* Option: Public */}
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setIsPublic(true);
                }}
                className={cn(
                  "p-4 rounded-2xl border-2 border-black text-left transition-all flex flex-col gap-1.5",
                  isPublic
                    ? "bg-[#C7F284] shadow-[3px_3px_0px_#000]"
                    : "bg-[#FFFDF9] hover:bg-slate-50"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <Globe className="w-4 h-4 text-black" /> Công khai (Public)
                  </span>
                  {isPublic && <CheckCircle className="w-4 h-4 text-black" />}
                </div>
                <p className="text-xs text-slate-700 font-medium">
                  Ai cũng có thể dùng mà không cần đăng nhập. Bạn tạo phòng và mời mọi người vào rồi ấn bắt đầu.
                </p>
              </button>

              {/* Option: Private */}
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
                  "p-4 rounded-2xl border-2 border-black text-left transition-all flex flex-col gap-1.5",
                  !isPublic
                    ? "bg-[#FFA39E] shadow-[3px_3px_0px_#000]"
                    : "bg-[#FFFDF9] hover:bg-slate-50"
                )}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-black text-slate-900 flex items-center gap-1.5">
                    <Lock className="w-4 h-4 text-black" /> Riêng tư (Private)
                  </span>
                  {!isPublic && <CheckCircle className="w-4 h-4 text-black" />}
                </div>
                <p className="text-xs text-slate-700 font-medium">
                  Lưu độc quyền vào tài khoản cá nhân. Đăng nhập để lưu và quản lý bộ đề riêng tư.
                </p>
                {!user && (
                  <span className="text-[11px] font-black text-rose-700 bg-white/60 px-2 py-0.5 rounded-lg border border-black self-start mt-1">
                    🔒 Cần đăng nhập
                  </span>
                )}
              </button>
            </div>
          </div>

          {/* Room Metadata */}
          <div className="bg-white p-5 rounded-3xl border-2 border-black shadow-[3px_4px_0px_#000] flex flex-col gap-4">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
              3. Thông tin đề thi:
            </h3>

            <div>
              <label className="text-xs font-black text-slate-700 uppercase block mb-1">
                Tiêu đề:
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Kiểm tra kiến thức Khoa học tự nhiên..."
                className="w-full px-4 py-2.5 rounded-2xl bg-white border-2 border-black text-xs font-bold focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="text-xs font-black text-slate-700 uppercase block mb-1">
                  Chủ đề:
                </label>
                <input
                  type="text"
                  required
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="Công nghệ, Khoa học..."
                  className="w-full px-3.5 py-2 rounded-2xl bg-white border-2 border-black text-xs font-bold focus:outline-none"
                />
              </div>

              <div>
                <label className="text-xs font-black text-slate-700 uppercase block mb-1">
                  Độ khó:
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as any)}
                  className="w-full px-3.5 py-2 rounded-2xl bg-white border-2 border-black text-xs font-bold focus:outline-none"
                >
                  <option value="Dễ">Dễ</option>
                  <option value="Trung bình">Trung bình</option>
                  <option value="Khó">Khó</option>
                  <option value="Chuyên sâu">Chuyên sâu</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-black text-slate-700 uppercase block mb-1">
                  Thời gian / câu:
                </label>
                <select
                  value={timePerQuestion}
                  onChange={(e) => setTimePerQuestion(parseInt(e.target.value) || 20)}
                  className="w-full px-3.5 py-2 rounded-2xl bg-white border-2 border-black text-xs font-bold focus:outline-none"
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
          <div className="bg-white p-5 rounded-3xl border-2 border-black shadow-[3px_4px_0px_#000] flex flex-col gap-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  4. Danh sách câu hỏi ({questions.length} câu):
                </h3>
              </div>

              <button
                type="button"
                onClick={handleAddQuestion}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[1px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
              >
                <Plus className="w-3.5 h-3.5" /> Thêm câu
              </button>
            </div>

            {/* Questions List */}
            <div className="flex flex-col gap-3">
              {questions.map((q, idx) => (
                <div
                  key={q.id || idx}
                  className="p-4 rounded-2xl border-2 border-black bg-[#FFFDF9] flex flex-col gap-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black text-black bg-[#FFB74D] px-2.5 py-0.5 rounded-full border border-black">
                      Câu #{idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleDeleteQuestion(idx)}
                      className="text-slate-400 hover:text-rose-600 p-1"
                      title="Xóa câu"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div>
                    <label className="text-[11px] font-black text-slate-600 uppercase block mb-1">
                      Nội dung câu hỏi:
                    </label>
                    <textarea
                      rows={2}
                      value={q.prompt}
                      onChange={(e) => handleUpdateQuestion(idx, "prompt", e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-black text-xs font-bold focus:outline-none"
                    />
                  </div>

                  {/* 4 Options */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {q.options?.map((opt, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-1.5">
                        <span className="w-6 h-6 rounded-lg bg-slate-200 border border-black text-black font-black text-xs flex items-center justify-center shrink-0">
                          {String.fromCharCode(65 + oIdx)}
                        </span>
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => handleUpdateOption(idx, oIdx, e.target.value)}
                          className="flex-1 px-3 py-1.5 rounded-xl border border-black text-xs font-medium focus:outline-none"
                        />
                      </div>
                    ))}
                  </div>

                  {/* Correct Answer */}
                  <div>
                    <label className="text-[11px] font-black text-emerald-800 uppercase block mb-1">
                      Đáp án chính xác:
                    </label>
                    <input
                      type="text"
                      value={q.correctAnswer}
                      onChange={(e) => handleUpdateQuestion(idx, "correctAnswer", e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border-2 border-emerald-600 bg-emerald-50 text-xs font-black text-emerald-900 focus:outline-none"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Action Submit */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <Link
              href="/rooms"
              className="px-6 py-2.5 rounded-full border-2 border-black bg-white text-black text-xs font-black shadow-[2px_2px_0px_#000] hover:bg-slate-50 transition-all"
            >
              Hủy
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-8 py-3 rounded-full bg-[#C7F284] text-black font-black text-sm border-2 border-black shadow-[3px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Đang tạo phòng...
                </>
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" /> Mở phòng chờ ngay
                </>
              )}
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
