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
  Lock,
  Sparkles,
  ChevronDown,
  ChevronUp,
  Settings2,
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

const SAMPLE_PROMPTS = [
  {
    icon: "🎵",
    label: "Điền lời bài hát V-Pop",
    prompt:
      "Tạo 10 câu đố vui âm nhạc V-Pop điền tiếp lời bài hát các ca khúc hot hit gần đây có video YouTube phát tiếp",
  },
  {
    icon: "🌟",
    label: "Kiến thức tổng hợp",
    prompt:
      "Tạo 10 câu hỏi đố vui kiến thức tổng hợp đa dạng dạng câu hỏi: trắc nghiệm, điền từ, sắp xếp mốc thời gian và đoán số",
  },
  {
    icon: "📜",
    label: "Lịch sử Việt Nam hào hùng",
    prompt:
      "Tạo 8 câu hỏi trắc nghiệm lịch sử Việt Nam thế kỷ 20 với các mốc sự kiện sắp xếp và câu hỏi con số năm",
  },
  {
    icon: "🔬",
    label: "Khoa học & Trí tuệ AI",
    prompt:
      "Tạo 10 câu hỏi khoa học công nghệ, trí tuệ nhân tạo và vũ trụ bí ẩn kèm hình ảnh minh họa",
  },
  {
    icon: "🏆",
    label: "Bộ 4 vòng thi Olympia",
    prompt:
      "Biên soạn bộ đề thi Đường Lên Đỉnh Olympia 4 vòng thi: Khởi động, Vượt chướng ngại vật, Tăng tốc và Về đích",
  },
  {
    icon: "🎬",
    label: "Điện ảnh & Bom tấn Oscar",
    prompt:
      "Tạo 10 câu trắc nghiệm điện ảnh thế giới, phim bom tấn Hollywood, giải Oscar và phim hoạt hình Pixar",
  },
];

const VIBE_OPTIONS = [
  { id: "OLYMPIA_PRO" as const, icon: "🏆", label: "Olympia VTV3", desc: "Chuẩn đấu trường tri thức, suy luận đa tầng" },
  { id: "TECH_OFFICE" as const, icon: "💻", label: "Công sở & Tech", desc: "Công nghệ, AI, kinh doanh, logic nhanh" },
  { id: "GENZ_POP" as const, icon: "🔥", label: "Gen Z & Pop", desc: "Nhạc hit, phim ảnh, game, bắt trend" },
  { id: "PARTY_FUN" as const, icon: "🎉", label: "Đố vui & Mẹo", desc: "Gài bẫy vui, fun facts, chơi nhóm cực cuốn" },
  { id: "DEEP_EXPERT" as const, icon: "🧠", label: "Chuyên sâu", desc: "Học thuật sắc bén, ít người biết" },
];

const OLYMPIA_PRESETS = [
  {
    id: "COMPACT" as const,
    label: "Chuẩn gọn",
    desc: "6 KĐ • 4 CNV • 4 TT • 1/người",
    counts: { khoiDong: 6, cnvRows: 4, tangToc: 4, veDichPerPlayer: 1 },
  },
  {
    id: "STANDARD" as const,
    label: "Đầy đủ",
    desc: "10 KĐ • 4 CNV • 4 TT • 2/người",
    counts: { khoiDong: 10, cnvRows: 4, tangToc: 4, veDichPerPlayer: 2 },
  },
  {
    id: "FULL" as const,
    label: "Chuyên sâu",
    desc: "12 KĐ • 5 CNV • 4 TT • 3/người",
    counts: { khoiDong: 12, cnvRows: 5, tangToc: 4, veDichPerPlayer: 3 },
  },
];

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

  // Structured & prompt state
  const [mainTopic, setMainTopic] = useState("Kiến thức tổng hợp & Giải trí");
  const [difficulty, setDifficulty] = useState<"Dễ" | "Trung bình" | "Khó" | "Chuyên sâu">("Trung bình");
  const [vibe, setVibe] = useState<"OLYMPIA_PRO" | "TECH_OFFICE" | "GENZ_POP" | "PARTY_FUN" | "DEEP_EXPERT">("OLYMPIA_PRO");
  const [enableCritic, setEnableCritic] = useState<boolean>(true);
  const [promptText, setPromptText] = useState(
    "Biên soạn bộ đề thi Đường Lên Đỉnh Olympia 4 vòng thi: Khởi động, Vượt chướng ngại vật, Tăng tốc và Về đích"
  );
  const [selectedFormat, setSelectedFormat] = useState<"AUTO" | "OLYMPIA" | "STANDARD">("OLYMPIA");
  const [olympiaPreset, setOlympiaPreset] = useState<"COMPACT" | "STANDARD" | "FULL">("STANDARD");
  const [customCounts, setCustomCounts] = useState({
    khoiDong: 10,
    cnvRows: 4,
    tangToc: 4,
    veDichPerPlayer: 2,
  });
  const [veDichMinPlayers, setVeDichMinPlayers] = useState<string>("");
  const [veDichMaxPlayers, setVeDichMaxPlayers] = useState<string>("");

  const resolvedPlayerRange = (() => {
    const parsedMin = veDichMinPlayers.trim() ? Math.max(1, Math.floor(Number(veDichMinPlayers) || 0)) : null;
    const parsedMax = veDichMaxPlayers.trim() ? Math.max(1, Math.floor(Number(veDichMaxPlayers) || 0)) : null;

    if (parsedMin && parsedMax) {
      return { min: parsedMin, max: Math.max(parsedMin, parsedMax) };
    }
    if (parsedMin) {
      return { min: parsedMin, max: parsedMin + 3 };
    }
    if (parsedMax) {
      return { min: Math.min(4, parsedMax), max: parsedMax };
    }
    return { min: 4, max: 7 };
  })();
  const resolvedVeDichTotal = resolvedPlayerRange.max * customCounts.veDichPerPlayer;
  const [showRoundTopics, setShowRoundTopics] = useState(false);
  const [roundTopics, setRoundTopics] = useState({
    khoiDong: "",
    vcnv: "",
    tangToc: "",
    veDich: "",
  });

  // Advanced settings (Tùy chọn thu gọn)
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [aiProvider, setAiProvider] = useState<"DEEPSEEK" | "GEMINI">("DEEPSEEK");
  const [apiKeyInput, setApiKeyInput] = useState(deepseekApiKey);
  const [isPublic, setIsPublic] = useState<boolean>(true);

  // Execution states
  const [isLoading, setIsLoading] = useState(false);
  const [isSavingRoom, setIsSavingRoom] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // AI-generated results
  const [generatedTitle, setGeneratedTitle] = useState("");
  const [generatedTopic, setGeneratedTopic] = useState("");
  const [generatedFormat, setGeneratedFormat] = useState<QuizFormat>("STANDARD");
  const [generatedDifficulty, setGeneratedDifficulty] = useState("Trung bình");
  const [generatedQuestions, setGeneratedQuestions] = useState<Question[] | null>(null);
  const [generatedCnv, setGeneratedCnv] = useState<CNVData | undefined>(undefined);
  const [qualityReport, setQualityReport] = useState<{
    score: number;
    criticApplied: boolean;
    fixesCount: number;
    highlights: string[];
  } | null>(null);
  const [showDetails, setShowDetails] = useState(false);

  if (!isOpen) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveTopic = mainTopic.trim();
    const effectivePrompt = promptText.trim() || (effectiveTopic ? `Tạo bộ đề chủ đề: ${effectiveTopic}` : "");
    if (!effectivePrompt && !effectiveTopic) {
      alert("Vui lòng nhập Chủ đề chính hoặc yêu cầu tạo đề!");
      return;
    }

    if (!user) {
      alert("Bạn cần đăng nhập tài khoản để tạo và lưu bộ câu hỏi AI vào hệ thống!");
      openAuthModal("LOGIN");
      return;
    }

    sound.playClick();
    setIsLoading(true);
    setStatusMessage(
      `AI (${aiProvider === "GEMINI" ? "Google Gemini" : "DeepSeek"}) đang ${enableCritic ? "soạn đề + Ban cố vấn thẩm định 2 bước" : "phân tích câu prompt và soạn đề"}...`
    );
    setGeneratedQuestions(null);
    setQualityReport(null);

    try {
      const isOlympiaReq =
        selectedFormat === "OLYMPIA" ||
        (selectedFormat === "AUTO" && /\bolympia\b|4 vòng|chướng ngại vật|vcnv/i.test(effectivePrompt));
      const hasAnyRoundTopic = Object.values(roundTopics).some((v) => v.trim().length > 0);
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt: effectivePrompt,
          topic: effectiveTopic || effectivePrompt,
          difficulty,
          vibe,
          enableCritic,
          format: selectedFormat === "AUTO" ? undefined : selectedFormat,
          olympiaCounts: isOlympiaReq
            ? {
                khoiDong: customCounts.khoiDong,
                cnvRows: customCounts.cnvRows,
                tangToc: customCounts.tangToc,
                veDich: resolvedVeDichTotal,
                veDichPerPlayer: customCounts.veDichPerPlayer,
                veDichMinPlayers: resolvedPlayerRange.min,
                veDichMaxPlayers: resolvedPlayerRange.max,
              }
            : undefined,
          roundTopics: isOlympiaReq && hasAnyRoundTopic ? roundTopics : undefined,
          provider: aiProvider,
          apiKey: apiKeyInput.trim() || undefined,
        }),
      });

      const data = await res.json();

      if (data.success && Array.isArray(data.questions) && data.questions.length > 0) {
        sound.playCorrect();
        setGeneratedTitle(data.title || promptText.trim());
        setGeneratedTopic(data.topic || promptText.trim());
        setGeneratedFormat(data.format || "STANDARD");
        setGeneratedDifficulty(data.difficulty || "Trung bình");
        setGeneratedQuestions(data.questions);
        setGeneratedCnv(data.cnvData);
        setQualityReport(data.qualityReport || null);
        setStatusMessage(
          data.message ||
            `Đã tạo thành công ${data.questions.length} câu hỏi theo chuẩn của trang.`
        );
      } else {
        sound.playWrong();
        setStatusMessage(data.message || "Tạo câu hỏi thất bại.");
      }
    } catch {
      sound.playWrong();
      setStatusMessage("Lỗi kết nối máy chủ AI.");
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

    const finalTitle = generatedTitle || promptText.trim();
    const finalTopic = generatedTopic || promptText.trim();

    try {
      // 1. Save quiz in PostgreSQL quizzes table (best-effort if DB is online)
      let quizId = `quiz-${Date.now()}`;
      let dbRoomId: string | null = null;
      let dbSaved = false;

      try {
        const quizRes = await fetch("/api/quizzes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            title: finalTitle,
            topic: finalTopic,
            format: generatedFormat,
            difficulty: generatedDifficulty,
            timePerQuestion: generatedFormat === "STANDARD" ? 20 : 15,
            isPublic,
            questions: generatedQuestions,
            cnvData: generatedCnv,
            userId: user.id,
          }),
        });

        const quizData = await quizRes.json();
        if (!quizData.success) {
          if (quizData.code === "AUTH_REQUIRED") {
            openAuthModal("LOGIN");
            return;
          }
          console.warn("Quiz DB save failed, falling back to local room:", quizData.message);
        } else {
          dbSaved = true;
          quizId = quizData.quizId || quizId;

          // 2. Create Live Room lobby with PIN in PostgreSQL live_rooms
          const roomRes = await fetch("/api/rooms", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              quizId,
              hostId: user.id,
              hostName: user.username || guestName || "Chủ phòng",
              title: finalTitle,
              topic: finalTopic,
              format: generatedFormat,
              isPublic,
              questions: generatedQuestions,
              cnvData: generatedCnv,
              veDichPerPlayer: customCounts.veDichPerPlayer,
            }),
          });
          const roomData = await roomRes.json();
          if (roomData.success && roomData.data?.id) {
            dbRoomId = roomData.data.id;
          }
        }
      } catch (dbErr) {
        console.warn("DB unavailable, creating local room fallback:", dbErr);
      }

      // Sync local Zustand
      const localRoom = createRoomLocal({
        title: finalTitle,
        topic: finalTopic,
        format: generatedFormat,
        difficulty: generatedDifficulty as any,
        questions: generatedQuestions,
        cnvData: generatedCnv,
        isAiGenerated: true,
      });

      if (!dbSaved) {
        setStatusMessage(
          "Không kết nối được PostgreSQL (port 5432), đã tạo phòng chơi tạm trên trình duyệt!"
        );
      }

      sound.playCorrect();
      onClose();

      const finalRoomId = dbRoomId || localRoom.id;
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
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn">
      <div className="bg-[#FFFDF9] rounded-3xl p-5 sm:p-7 max-w-xl w-full border-[3px] border-black shadow-[6px_7px_0px_#000] flex flex-col gap-4 max-h-[92vh] overflow-y-auto animate-scaleUp relative">
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 border-2 border-black flex items-center justify-center text-black active:scale-95 transition-all shadow-[1px_1px_0px_#000]"
        >
          <X className="w-4 h-4" />
        </button>

        {/* Modal Header */}
        <div className="flex items-center gap-3 pr-8">
          <div className="w-11 h-11 rounded-2xl bg-[#C7F284] border-2 border-black flex items-center justify-center shadow-[2px_2px_0px_#000] shrink-0">
            <Sparkles className="w-6 h-6 text-black" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 leading-tight">
              Tạo Đề Thi Bằng AI
            </h3>
            <p className="text-xs text-slate-600 font-medium mt-0.5">
              Chỉ cần 1 câu prompt, AI tự động chọn thể thức, gắn nhạc/ảnh và tạo đề đúng chuẩn!
            </p>
          </div>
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

        {/* --- MAIN FORM: CHỦ ĐỀ, CẤU HÌNH TỪNG VÒNG & PROMPT --- */}
        <form onSubmit={handleGenerate} className="flex flex-col gap-3.5">
          {/* Chủ đề chính + Độ khó (Bắt buộc) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="sm:col-span-2 flex flex-col gap-1">
              <label className="text-[11px] font-black uppercase text-slate-800 flex items-center gap-1">
                <span>🎯 Chủ đề chính</span>
                <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={mainTopic}
                onChange={(e) => setMainTopic(e.target.value)}
                placeholder="VD: Kiến thức tổng hợp, Lịch sử VN, Âm nhạc V-Pop..."
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-black shadow-[2px_2px_0px_#000] text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-black"
              />
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-[11px] font-black uppercase text-slate-800">
                ⚡ Độ khó
              </label>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as any)}
                className="w-full px-3 py-2 rounded-xl bg-white border-2 border-black shadow-[2px_2px_0px_#000] text-xs sm:text-sm font-black text-slate-900 focus:outline-none"
              >
                <option value="Dễ">Dễ</option>
                <option value="Trung bình">Trung bình</option>
                <option value="Khó">Khó</option>
                <option value="Chuyên sâu">Chuyên sâu</option>
              </select>
            </div>
          </div>

          {/* Phong cách / Vibe bộ đề + Ban cố vấn 2 bước */}
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-[11px] font-black uppercase text-slate-800">
                🎭 Phong cách (Vibe) bộ đề
              </label>
              <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-indigo-800 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={enableCritic}
                  onChange={(e) => {
                    sound.playClick();
                    setEnableCritic(e.target.checked);
                  }}
                  className="w-3.5 h-3.5 accent-black rounded"
                />
                <span>✨ Ban cố vấn soát đề (2 bước)</span>
              </label>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {VIBE_OPTIONS.map((v) => (
                <button
                  key={v.id}
                  type="button"
                  title={v.desc}
                  onClick={() => {
                    sound.playClick();
                    setVibe(v.id);
                  }}
                  className={cn(
                    "px-2 py-1.5 rounded-xl border-2 border-black text-[11px] font-black transition-all flex items-center justify-center gap-1",
                    vibe === v.id
                      ? "bg-[#FFE58F] text-black shadow-[2px_2px_0px_#000]"
                      : "bg-white text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <span>{v.icon}</span>
                  <span className="truncate">{v.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-black uppercase text-slate-800 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <Bot className="w-4 h-4 text-indigo-600" /> Ghi chú / Phong cách đề (tuỳ chọn):
              </span>
              <span className="text-[10px] text-slate-500 font-bold">
                (Nhạc YouTube, đố mẹo, quy luật...)
              </span>
            </label>

            <div className="relative">
              <textarea
                rows={2}
                value={promptText}
                onChange={(e) => setPromptText(e.target.value)}
                placeholder="VD: Thêm câu hỏi đoán nhạc V-Pop có video YouTube, câu hỏi Tăng Tốc đoán quy luật và video Đây là gì..."
                className="w-full p-3 rounded-2xl bg-white border-2 border-black shadow-[2px_3px_0px_#000] text-xs sm:text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-black leading-relaxed"
              />
              {promptText && (
                <button
                  type="button"
                  onClick={() => setPromptText("")}
                  className="absolute top-2.5 right-2.5 p-1 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 text-xs"
                  title="Xóa nhanh"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Format Selector + Olympia Preset */}
          <div className="flex flex-col gap-2">
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: "AUTO" as const, label: "🤖 Tự động" },
                { id: "OLYMPIA" as const, label: "🏆 Bộ đề Olympia" },
                { id: "STANDARD" as const, label: "⚡ Quiz Chuẩn" },
              ].map((fmt) => (
                <button
                  key={fmt.id}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setSelectedFormat(fmt.id);
                  }}
                  className={cn(
                    "py-1.5 px-2 rounded-xl border-2 border-black text-[11px] font-black transition-all",
                    selectedFormat === fmt.id
                      ? "bg-[#C7F284] text-black shadow-[2px_2px_0px_#000]"
                      : "bg-white text-slate-700 hover:bg-slate-50"
                  )}
                >
                  {fmt.label}
                </button>
              ))}
            </div>

            {(selectedFormat === "OLYMPIA" ||
              (selectedFormat === "AUTO" && /\bolympia\b|4 vòng|chướng ngại vật|vcnv/i.test(promptText))) && (
              <div className="p-3 rounded-2xl bg-amber-50 border-2 border-black flex flex-col gap-2.5 animate-fadeIn">
                <div className="flex items-center justify-between text-[11px] font-black text-amber-950">
                  <span>🏆 Số câu từng vòng Olympia (bắt buộc):</span>
                  <span className="text-[10px] font-bold text-amber-700">Chọn nhanh hoặc nhập tay</span>
                </div>
                <div className="grid grid-cols-3 gap-1.5">
                  {OLYMPIA_PRESETS.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setOlympiaPreset(preset.id);
                        setCustomCounts({ ...preset.counts });
                      }}
                      className={cn(
                        "p-1.5 rounded-xl border-2 border-black text-left transition-all",
                        olympiaPreset === preset.id
                          ? "bg-[#FFE58F] shadow-[2px_2px_0px_#000]"
                          : "bg-white hover:bg-amber-100/50"
                      )}
                    >
                      <div className="text-[11px] font-black text-slate-900">{preset.label}</div>
                      <div className="text-[9px] font-bold text-slate-600">{preset.desc}</div>
                    </button>
                  ))}
                </div>

                {/* Custom per-round counts (Về đích scales by player range × questions/player) */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {[
                    { key: "khoiDong" as const, label: "Khởi động", min: 1 },
                    { key: "cnvRows" as const, label: "Hàng ngang CNV", min: 1 },
                    { key: "tangToc" as const, label: "Tăng tốc", min: 1 },
                    { key: "veDichPerPlayer" as const, label: "Về đích (câu/người)", min: 1 },
                  ].map((item) => (
                    <div key={item.key} className="flex flex-col gap-0.5 bg-white p-1.5 rounded-xl border border-black/40">
                      <label className="text-[10px] font-black text-slate-700">{item.label}</label>
                      <input
                        type="number"
                        required
                        min={item.min}
                        value={customCounts[item.key]}
                        onChange={(e) =>
                          setCustomCounts((prev) => ({
                            ...prev,
                            [item.key]: Math.max(item.min, Number(e.target.value) || item.min),
                          }))
                        }
                        className="w-full px-2 py-1 rounded-lg bg-slate-50 border border-black/30 text-xs font-black text-slate-900"
                      />
                    </div>
                  ))}
                </div>

                {/* Optional player range for Về Đích */}
                <div className="p-2 rounded-xl bg-white border border-black/30 flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[10px] font-black text-slate-800">
                      👥 Khoảng số người chơi Về Đích (tuỳ chọn)
                    </span>
                    <span className="text-[10px] font-bold text-indigo-700">
                      {resolvedPlayerRange.min}–{resolvedPlayerRange.max} người × {customCounts.veDichPerPlayer} câu = {resolvedVeDichTotal} câu Về Đích
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="flex items-center gap-1.5">
                      <label className="text-[10px] font-bold text-slate-600 shrink-0">Từ:</label>
                      <input
                        type="number"
                        min={1}
                        value={veDichMinPlayers}
                        onChange={(e) => setVeDichMinPlayers(e.target.value)}
                        placeholder="Mặc định 4"
                        className="w-full px-2 py-1 rounded-lg bg-slate-50 border border-black/30 text-xs font-bold text-slate-900"
                      />
                    </div>
                    <div className="flex items-center gap-1.5">
                      <label className="text-[10px] font-bold text-slate-600 shrink-0">Đến:</label>
                      <input
                        type="number"
                        min={1}
                        value={veDichMaxPlayers}
                        onChange={(e) => setVeDichMaxPlayers(e.target.value)}
                        placeholder={veDichMinPlayers.trim() ? `${resolvedPlayerRange.max}` : "Mặc định 7"}
                        className="w-full px-2 py-1 rounded-lg bg-slate-50 border border-black/30 text-xs font-bold text-slate-900"
                      />
                    </div>
                  </div>
                  <p className="text-[9px] font-medium text-slate-500">
                    Để trống: gen cho 4–7 người • Nhập 1 số (VD: 5): tự gen 5–8 người • Nhập đủ Từ–Đến: gen đúng khoảng • Tối đa 2 Ngôi sao hy vọng/người.
                  </p>
                </div>

                {/* Optional per-round topics */}
                <button
                  type="button"
                  onClick={() => setShowRoundTopics((v) => !v)}
                  className="text-[11px] font-black text-indigo-700 hover:text-indigo-900 flex items-center gap-1 self-start"
                >
                  <ChevronDown className={cn("w-3.5 h-3.5 transition-transform", showRoundTopics && "rotate-180")} />
                  <span>{showRoundTopics ? "Ẩn chủ đề riêng từng vòng" : "+ Đặt chủ đề riêng cho từng vòng (tuỳ chọn)"}</span>
                </button>

                {showRoundTopics && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    {[
                      { key: "khoiDong" as const, label: "Vòng 1: Khởi động", placeholder: "VD: Đố mẹo, văn hóa đại chúng..." },
                      { key: "vcnv" as const, label: "Vòng 2: VCNV", placeholder: "VD: Địa danh hoặc nhân vật lịch sử..." },
                      { key: "tangToc" as const, label: "Vòng 3: Tăng tốc", placeholder: "VD: Quy luật số, video Đây là gì..." },
                      { key: "veDich" as const, label: "Vòng 4: Về đích", placeholder: "VD: Khoa học vũ trụ, lịch sử..." },
                    ].map((rt) => (
                      <div key={rt.key} className="flex flex-col gap-0.5">
                        <label className="text-[10px] font-black text-slate-700">{rt.label}</label>
                        <input
                          type="text"
                          value={roundTopics[rt.key]}
                          onChange={(e) => setRoundTopics((prev) => ({ ...prev, [rt.key]: e.target.value }))}
                          placeholder={rt.placeholder}
                          className="px-2.5 py-1.5 rounded-xl bg-white border border-black/40 text-xs font-bold text-slate-900"
                        />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Quick Prompt Chips (1-Click Suggestions) */}
          <div className="flex flex-col gap-1.5">
            <span className="text-[11px] font-black uppercase text-slate-500">
              Gợi ý prompt 1-chạm:
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {SAMPLE_PROMPTS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setPromptText(sample.prompt);
                    if (/olympia/i.test(sample.prompt)) {
                      setSelectedFormat("OLYMPIA");
                    }
                  }}
                  className="p-2 rounded-xl bg-white hover:bg-[#FFE58F] text-slate-800 text-[11px] font-bold border-2 border-black hover:border-black transition-all shadow-[1.5px_2px_0px_#000] text-left flex items-start gap-1.5 active:scale-95 leading-snug"
                >
                  <span className="text-base shrink-0">{sample.icon}</span>
                  <span className="line-clamp-2">{sample.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Advanced Settings Collapsible (Mô hình AI & API Key tùy chọn) */}
          <div className="pt-1">
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-[11px] font-bold text-slate-600 hover:text-black flex items-center gap-1 transition-colors"
            >
              <Settings2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Tùy chọn nâng cao (Mô hình AI, API Key)</span>
              {showAdvanced ? (
                <ChevronUp className="w-3 h-3 text-slate-500" />
              ) : (
                <ChevronDown className="w-3 h-3 text-slate-500" />
              )}
            </button>

            {showAdvanced && (
              <div className="mt-2.5 p-3.5 bg-slate-100 rounded-2xl border-2 border-black flex flex-col gap-3 animate-fadeIn text-xs">
                {/* AI Provider */}
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-black uppercase text-slate-700">
                    Mô hình AI:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setAiProvider("DEEPSEEK")}
                      className={cn(
                        "p-2 rounded-xl border-2 border-black font-black text-xs text-left flex items-center justify-between",
                        aiProvider === "DEEPSEEK" ? "bg-[#C7F284] shadow-[2px_2px_0px_#000]" : "bg-white"
                      )}
                    >
                      <span>⚡ DeepSeek AI</span>
                      {aiProvider === "DEEPSEEK" && <CheckCircle className="w-3.5 h-3.5 text-black" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setAiProvider("GEMINI")}
                      className={cn(
                        "p-2 rounded-xl border-2 border-black font-black text-xs text-left flex items-center justify-between",
                        aiProvider === "GEMINI" ? "bg-[#C7F284] shadow-[2px_2px_0px_#000]" : "bg-white"
                      )}
                    >
                      <span>✨ Google Gemini</span>
                      {aiProvider === "GEMINI" && <CheckCircle className="w-3.5 h-3.5 text-black" />}
                    </button>
                  </div>
                </div>

                {/* API Key */}
                <div className="flex flex-col gap-1">
                  <label className="text-[11px] font-black uppercase text-slate-700 flex items-center gap-1">
                    <Key className="w-3 h-3 text-amber-500" /> API Key ({aiProvider}):
                  </label>
                  <input
                    type="password"
                    value={apiKeyInput}
                    onChange={(e) => {
                      setApiKeyInput(e.target.value);
                      setDeepseekApiKey(e.target.value);
                    }}
                    placeholder={
                      aiProvider === "GEMINI"
                        ? "AIzaSy... (hoặc để trống để dùng .env máy chủ)"
                        : "sk-xxxx... (hoặc để trống để dùng .env máy chủ)"
                    }
                    className="w-full px-2.5 py-1.5 rounded-xl border border-black bg-white text-xs font-mono"
                  />
                  <span className="text-[10px] text-slate-500">
                    Để trống sẽ tự động dùng API Key cấu hình sẵn trên máy chủ.
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Action Button: Bắt đầu tạo đề */}
          <button
            type="submit"
            disabled={isLoading || !promptText.trim() || !user}
            className="w-full py-3.5 rounded-2xl bg-[#C7F284] hover:bg-[#b8eb6a] text-black font-black text-sm sm:text-base border-2 border-black shadow-[3px_4px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin text-black" />
                <span>AI đang phân tích prompt & soạn đề...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5 text-black" />
                <span>Bắt Đầu Tạo Đề Bằng AI</span>
              </>
            )}
          </button>
        </form>

        {/* Status Notification */}
        {statusMessage && (
          <div className="p-3 bg-slate-100 rounded-2xl border border-slate-300 text-xs font-bold text-slate-800 flex items-center gap-2 animate-fadeIn">
            <span>ℹ️</span>
            <span>{statusMessage}</span>
          </div>
        )}

        {/* --- RESULT PREVIEW CARD (Sau khi tạo thành công) --- */}
        {generatedQuestions && generatedQuestions.length > 0 && (
          <div className="pt-2 border-t-2 border-black flex flex-col gap-3 animate-scaleUp">
            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 via-teal-50 to-indigo-50 border-2 border-black shadow-[3px_3px_0px_#000] flex flex-col gap-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-1.5 text-emerald-950 font-black text-sm">
                    <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
                    <span>{generatedTitle || "Bộ đề đã tạo thành công!"}</span>
                  </div>
                  <div className="text-[11px] font-bold text-slate-600 mt-0.5">
                    Chủ đề: <strong className="text-black">{generatedTopic}</strong> • Thể thức:{" "}
                    <strong className="text-indigo-800">
                      {generatedFormat === "STANDARD" ? "Trắc nghiệm Quiz.com" : "4 Vòng Olympia"}
                    </strong>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-full bg-black text-[#C7F284] text-xs font-black shrink-0 border border-black shadow-sm">
                  {generatedQuestions.length} câu
                </span>
              </div>

              {/* Format-specific Badges */}
              {generatedFormat === "OLYMPIA" ? (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 text-[11px] font-bold">
                    🔥 Khởi động: {generatedQuestions.filter((q) => q.round === "KHOI_DONG").length} câu
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-100 border border-amber-400 text-amber-950 text-[11px] font-bold">
                    🧩 Vượt CNV: {generatedCnv?.mainKeyword || "Từ khóa"} ({generatedCnv?.rows?.length || 0} hàng ngang)
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 text-[11px] font-bold">
                    ⚡ Tăng tốc: {generatedQuestions.filter((q) => q.round === "TANG_TOC").length} câu
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 text-[11px] font-bold">
                    🏁 Về đích: {generatedQuestions.filter((q) => q.round === "VE_DICH").length} câu
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 text-[11px] font-bold">
                    🎯 Chuẩn 5 dạng: Chọn 1, Chọn nhiều, Kéo thả, Điền từ, Đoán số
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 text-[11px] font-bold">
                    🖼️ Kèm Video YouTube & Ảnh Unsplash
                  </span>
                  <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 text-[11px] font-bold">
                    💡 Kèm lời giải thích chi tiết
                  </span>
                </div>
              )}

              {/* Quality Report from Ban Cố Vấn */}
              {qualityReport && (
                <div className="px-3 py-2 rounded-xl bg-white/90 border border-emerald-400 text-[11px] flex flex-col gap-1">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-black text-emerald-900">
                      🛡️ Điểm chất lượng: {qualityReport.score}/100
                    </span>
                    {qualityReport.criticApplied && (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 font-bold text-[10px]">
                        Ban cố vấn đã tinh chỉnh {qualityReport.fixesCount} điểm
                      </span>
                    )}
                  </div>
                  {qualityReport.highlights.length > 0 && (
                    <ul className="list-disc list-inside text-slate-600 font-medium space-y-0.5">
                      {qualityReport.highlights.map((h, i) => (
                        <li key={i}>{h}</li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {/* Optional detail toggle */}
              <div className="pt-1 flex justify-end">
                <button
                  type="button"
                  onClick={() => setShowDetails(!showDetails)}
                  className="text-[11px] text-slate-500 hover:text-slate-800 font-bold underline"
                >
                  {showDetails ? "Ẩn danh sách câu hỏi" : "Xem trước danh sách câu hỏi"}
                </button>
              </div>

              {showDetails && (
                <div className="max-h-48 overflow-y-auto space-y-1.5 pr-1 mt-1 border-t border-slate-300 pt-2">
                  {generatedFormat === "OLYMPIA" && generatedCnv && (
                    <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-xs flex flex-col gap-1">
                      <div className="font-black text-amber-950">
                        🧩 Vượt Chướng Ngại Vật — Từ khóa: {generatedCnv.mainKeyword}
                      </div>
                      {generatedCnv.rows.map((row) => (
                        <div key={row.rowNumber} className="text-[11px] text-slate-700 flex justify-between gap-2">
                          <span className="line-clamp-1">Hàng {row.rowNumber}: {row.question}</span>
                          <span className="font-black text-amber-800 shrink-0">{row.answer}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  {generatedQuestions.map((q, idx) => (
                    <div
                      key={idx}
                      className="p-2 rounded-xl bg-white border border-slate-300 text-xs flex flex-col gap-0.5"
                    >
                      <div className="font-bold text-slate-900 line-clamp-1">
                        #{idx + 1}. {q.prompt}
                      </div>
                      <div className="text-[10px] text-slate-500 flex items-center justify-between">
                        <span>
                          {generatedFormat === "OLYMPIA" ? (
                            <>
                              Vòng:{" "}
                              <strong className="text-indigo-700">
                                {q.round === "KHOI_DONG"
                                  ? "Khởi động"
                                  : q.round === "TANG_TOC"
                                  ? "Tăng tốc"
                                  : "Về đích"}
                              </strong>{" "}
                              ({q.points}đ)
                            </>
                          ) : (
                            <>
                              Loại:{" "}
                              <strong className="text-black">
                                {q.type === "REORDER"
                                  ? "Sắp xếp"
                                  : q.type === "RANGE"
                                  ? "Đoán số"
                                  : q.type === "MULTIPLE"
                                  ? "Nhiều đáp án"
                                  : q.type === "TYPE_ANSWER"
                                  ? "Điền từ"
                                  : "Chọn 1"}
                              </strong>
                            </>
                          )}
                          {q.mediaType === "YOUTUBE" && " 🎵 (YouTube)"}
                        </span>
                        <span className="text-emerald-700 font-bold truncate max-w-[150px]">
                          Đ/A: {q.correctAnswer}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col gap-2">
              {onApplyQuestions && (
                <button
                  type="button"
                  onClick={() => {
                    sound.playCorrect();
                    onApplyQuestions(generatedQuestions, generatedCnv, {
                      topic: generatedTitle || generatedTopic,
                      format: generatedFormat,
                      difficulty: generatedDifficulty,
                    });
                    onClose();
                  }}
                  className="w-full py-2.5 rounded-2xl bg-[#FFE4A0] hover:bg-[#fed97a] text-black font-black text-xs uppercase tracking-wider border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center justify-center gap-2"
                >
                  <Sparkles className="w-4 h-4 text-amber-700" />
                  <span>Áp dụng vào bộ đề đang soạn ({generatedQuestions.length} câu)</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleCreateRoomWithAI}
                disabled={isSavingRoom}
                className="w-full py-3.5 rounded-2xl bg-[#C7F284] hover:bg-[#b8eb6a] text-black font-black text-xs uppercase tracking-wider border-2 border-black shadow-[3px_4px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {isSavingRoom ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin text-black" />
                    <span>Đang lưu vào cơ sở dữ liệu...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4 text-black" />
                    <span>Lưu vào DB & Bắt đầu phòng thi ngay</span>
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
