"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { QuizFormat } from "@/features/rooms/types";
import { Question, QuestionType, MediaType, ImageEffectType } from "@/features/questions/types";
import { DEFAULT_CNV } from "@/data/defaultQuestions";
import { AIGeneratorModal } from "@/features/ai/components/AIGeneratorModal";
import { sound } from "@/lib/sound";
import { getYouTubeEmbedUrl, isValidImageUrl } from "@/lib/media";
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
  Image as ImageIcon,
  Video as VideoIcon,
  Copy,
  CheckSquare,
  CircleDot,
  Keyboard,
  Clock,
  X,
  ArrowUpDown,
  Sliders,
  Sparkles,
  Play,
} from "lucide-react";
import { cn } from "@/lib/utils";

// Quick media presets for users to test easily
const SAMPLE_IMAGES = [
  { label: "Bản đồ VN", url: "https://images.unsplash.com/photo-1528127269322-539801943592?w=800&auto=format&fit=crop&q=80" },
  { label: "Trái Đất", url: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?w=800&auto=format&fit=crop&q=80" },
  { label: "AI & Tech", url: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&auto=format&fit=crop&q=80" },
  { label: "Vũ trụ", url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80" },
];

const SAMPLE_VIDEOS = [
  { label: "Vũ trụ (0-20s)", url: "https://www.youtube.com/watch?v=libKVRa01L8", start: 0, end: 20 },
  { label: "Khoa học (5-30s)", url: "https://www.youtube.com/watch?v=kJQP7kiw5Fk", start: 5, end: 30 },
];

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

  // Full Quiz.com question types default list: Single, Multi, Type, Reorder, Range
  const [questions, setQuestions] = useState<Question[]>([
    {
      id: "manual-1",
      round: "STANDARD" as any,
      type: "SINGLE",
      prompt: "Thủ đô của nước Cộng hòa Xã hội Chủ nghĩa Việt Nam là thành phố nào?",
      category: "Địa lý",
      mediaType: "IMAGE",
      imageUrl: "https://images.unsplash.com/photo-1528127269322-539801943592?w=800&auto=format&fit=crop&q=80",
      imageEffect: "BLUR", // Blur reveal mode!
      options: ["Hà Nội", "Hồ Chí Minh", "Đà Nẵng", "Cần Thơ"],
      correctAnswer: "Hà Nội",
      timeLimit: 20,
      points: 1000,
      explanation: "Hà Nội là thủ đô của Việt Nam.",
    },
    {
      id: "manual-2",
      round: "STANDARD" as any,
      type: "MULTIPLE",
      prompt: "Những hành tinh nào sau đây thuộc nhóm hành tinh đất đá (Terrestrial Planets)?",
      category: "Khoa học",
      mediaType: "NONE",
      options: ["Sao Thủy", "Sao Kim", "Sao Mộc", "Sao Hỏa"],
      correctAnswer: "Sao Thủy, Sao Kim, Sao Hỏa",
      correctAnswers: ["Sao Thủy", "Sao Kim", "Sao Hỏa"],
      timeLimit: 25,
      points: 1500,
      explanation: "4 hành tinh đất đá gồm: Sao Thủy, Sao Kim, Trái Đất, Sao Hỏa.",
    },
    {
      id: "manual-3",
      round: "STANDARD" as any,
      type: "REORDER",
      prompt: "Sắp xếp các sự kiện lịch sử Việt Nam sau theo đúng thứ tự thời gian từ trước đến sau:",
      category: "Lịch sử",
      mediaType: "NONE",
      options: [
        "Cách mạng Tháng Tám (1945)",
        "Chiến thắng Điện Biên Phủ (1954)",
        "Hiệp định Paris (1973)",
        "Giải phóng hoàn toàn miền Nam (1975)",
      ],
      correctAnswer: "1945 -> 1954 -> 1973 -> 1975",
      correctOrder: [
        "Cách mạng Tháng Tám (1945)",
        "Chiến thắng Điện Biên Phủ (1954)",
        "Hiệp định Paris (1973)",
        "Giải phóng hoàn toàn miền Nam (1975)",
      ],
      timeLimit: 30,
      points: 1500,
      explanation: "Thứ tự niên đại: 1945 -> 1954 -> 1973 -> 1975.",
    },
    {
      id: "manual-4",
      round: "STANDARD" as any,
      type: "RANGE",
      prompt: "Chiến dịch Điện Biên Phủ 'lừng lẫy năm châu, chấn động địa cầu' diễn ra vào năm nào?",
      category: "Lịch sử",
      mediaType: "NONE",
      rangeMin: 1940,
      rangeMax: 1970,
      rangeCorrect: 1954,
      rangeTolerance: 1, // Sai số ±1 năm
      correctAnswer: "1954",
      timeLimit: 25,
      points: 1500,
      explanation: "Chiến dịch Điện Biên Phủ toàn thắng vào ngày 7/5/1954.",
    },
    {
      id: "manual-5",
      round: "STANDARD" as any,
      type: "TYPE_ANSWER",
      prompt: "Xem đoạn clip ngắn và cho biết tên ngọn núi cao nhất Đông Dương?",
      category: "Địa lý",
      mediaType: "YOUTUBE",
      youtubeUrl: "https://www.youtube.com/watch?v=libKVRa01L8",
      youtubeStart: 0,
      youtubeEnd: 15,
      youtubeAutoplay: true,
      correctAnswer: "Fansipan",
      acceptedAnswers: ["Fansipan", "Phan Xi Păng", "Phanxipang"],
      timeLimit: 30,
      points: 1500,
      explanation: "Đỉnh Fansipan cao 3.143m tại Sa Pa, Lào Cai.",
    },
  ]);

  // Add question with chosen type
  const handleAddQuestion = (type: QuestionType = "SINGLE") => {
    sound.playClick();
    const idx = questions.length + 1;
    let newQ: Question;

    if (type === "MULTIPLE") {
      newQ = {
        id: `manual-${Date.now()}`,
        round: format === "STANDARD" ? ("STANDARD" as any) : "KHOI_DONG",
        type: "MULTIPLE",
        prompt: `Câu hỏi chọn nhiều số ${idx}...`,
        category: topic || "Tổng hợp",
        options: ["Lựa chọn 1", "Lựa chọn 2", "Lựa chọn 3", "Lựa chọn 4"],
        correctAnswer: "Lựa chọn 1, Lựa chọn 2",
        correctAnswers: ["Lựa chọn 1", "Lựa chọn 2"],
        timeLimit: timePerQuestion,
        points: 1500,
        mediaType: "NONE",
        explanation: "",
      };
    } else if (type === "REORDER") {
      newQ = {
        id: `manual-${Date.now()}`,
        round: format === "STANDARD" ? ("STANDARD" as any) : "KHOI_DONG",
        type: "REORDER",
        prompt: `Sắp xếp các bước theo thứ tự đúng ${idx}:`,
        category: topic || "Tổng hợp",
        options: ["Bước 1: Chuẩn bị", "Bước 2: Thực thi", "Bước 3: Kiểm thử", "Bước 4: Hoàn thành"],
        correctAnswer: "Bước 1 -> Bước 2 -> Bước 3 -> Bước 4",
        correctOrder: ["Bước 1: Chuẩn bị", "Bước 2: Thực thi", "Bước 3: Kiểm thử", "Bước 4: Hoàn thành"],
        timeLimit: 30,
        points: 1500,
        mediaType: "NONE",
        explanation: "",
      };
    } else if (type === "RANGE") {
      newQ = {
        id: `manual-${Date.now()}`,
        round: format === "STANDARD" ? ("STANDARD" as any) : "KHOI_DONG",
        type: "RANGE",
        prompt: `Kéo thanh trượt để chọn con số chính xác cho câu ${idx}:`,
        category: topic || "Tổng hợp",
        rangeMin: 0,
        rangeMax: 100,
        rangeCorrect: 50,
        rangeTolerance: 2,
        correctAnswer: "50",
        timeLimit: 25,
        points: 1500,
        mediaType: "NONE",
        explanation: "",
      };
    } else if (type === "TYPE_ANSWER") {
      newQ = {
        id: `manual-${Date.now()}`,
        round: format === "STANDARD" ? ("STANDARD" as any) : "KHOI_DONG",
        type: "TYPE_ANSWER",
        prompt: `Câu hỏi gõ từ số ${idx}...`,
        category: topic || "Tổng hợp",
        correctAnswer: "Đáp án",
        acceptedAnswers: ["Đáp án"],
        timeLimit: timePerQuestion,
        points: 1500,
        mediaType: "NONE",
        explanation: "",
      };
    } else {
      newQ = {
        id: `manual-${Date.now()}`,
        round: format === "STANDARD" ? ("STANDARD" as any) : "KHOI_DONG",
        type: "SINGLE",
        prompt: `Câu hỏi trắc nghiệm số ${idx}...`,
        category: topic || "Tổng hợp",
        options: ["Phương án A", "Phương án B", "Phương án C", "Phương án D"],
        correctAnswer: "Phương án A",
        timeLimit: timePerQuestion,
        points: 1000,
        mediaType: "NONE",
        explanation: "",
      };
    }

    setQuestions([...questions, newQ]);
  };

  const handleDuplicateQuestion = (idx: number) => {
    sound.playClick();
    const target = questions[idx];
    const copy: Question = {
      ...target,
      id: `manual-${Date.now()}`,
      prompt: `${target.prompt} (Bản sao)`,
      options: target.options ? [...target.options] : undefined,
      correctAnswers: target.correctAnswers ? [...target.correctAnswers] : undefined,
      acceptedAnswers: target.acceptedAnswers ? [...target.acceptedAnswers] : undefined,
      correctOrder: target.correctOrder ? [...target.correctOrder] : undefined,
    };
    const updated = [...questions];
    updated.splice(idx + 1, 0, copy);
    setQuestions(updated);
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
      const q = copy[qIdx];
      const oldVal = q.options?.[oIdx] || "";
      const opts = [...(q.options || [])];
      opts[oIdx] = val;

      let nextCorrect = q.correctAnswer;
      let nextCorrectAnswers = q.correctAnswers ? [...q.correctAnswers] : [];
      let nextCorrectOrder = q.correctOrder ? [...q.correctOrder] : [];

      if (q.type === "SINGLE" && q.correctAnswer === oldVal) {
        nextCorrect = val;
      } else if (q.type === "MULTIPLE") {
        nextCorrectAnswers = nextCorrectAnswers.map((ca) => (ca === oldVal ? val : ca));
        nextCorrect = nextCorrectAnswers.join(", ");
      } else if (q.type === "REORDER") {
        nextCorrectOrder = opts;
        nextCorrect = opts.join(" -> ");
      }

      copy[qIdx] = {
        ...q,
        options: opts,
        correctAnswer: nextCorrect,
        correctAnswers: nextCorrectAnswers,
        correctOrder: nextCorrectOrder,
      };
      return copy;
    });
  };

  // Reorder options in REORDER editor
  const handleMoveReorderItem = (qIdx: number, itemIdx: number, direction: "UP" | "DOWN") => {
    sound.playClick();
    setQuestions((prev) => {
      const copy = [...prev];
      const q = copy[qIdx];
      const opts = [...(q.options || [])];
      const targetIdx = direction === "UP" ? itemIdx - 1 : itemIdx + 1;
      if (targetIdx < 0 || targetIdx >= opts.length) return prev;

      const temp = opts[itemIdx];
      opts[itemIdx] = opts[targetIdx];
      opts[targetIdx] = temp;

      copy[qIdx] = {
        ...q,
        options: opts,
        correctOrder: opts,
        correctAnswer: opts.join(" -> "),
      };
      return copy;
    });
  };

  // Switch question type
  const handleChangeQuestionType = (qIdx: number, newType: QuestionType) => {
    sound.playClick();
    setQuestions((prev) => {
      const copy = [...prev];
      const q = copy[qIdx];
      const opts = q.options && q.options.length >= 2 ? q.options : ["Lựa chọn 1", "Lựa chọn 2", "Lựa chọn 3", "Lựa chọn 4"];

      if (newType === "SINGLE") {
        copy[qIdx] = {
          ...q,
          type: "SINGLE",
          options: opts,
          correctAnswer: opts[0],
          correctAnswers: undefined,
          correctOrder: undefined,
        };
      } else if (newType === "MULTIPLE") {
        copy[qIdx] = {
          ...q,
          type: "MULTIPLE",
          options: opts,
          correctAnswers: [opts[0]],
          correctAnswer: opts[0],
          correctOrder: undefined,
        };
      } else if (newType === "REORDER") {
        copy[qIdx] = {
          ...q,
          type: "REORDER",
          options: opts,
          correctOrder: opts,
          correctAnswer: opts.join(" -> "),
          correctAnswers: undefined,
        };
      } else if (newType === "RANGE") {
        copy[qIdx] = {
          ...q,
          type: "RANGE",
          rangeMin: 0,
          rangeMax: 100,
          rangeCorrect: 50,
          rangeTolerance: 2,
          correctAnswer: "50",
          options: undefined,
        };
      } else {
        // TYPE_ANSWER
        copy[qIdx] = {
          ...q,
          type: "TYPE_ANSWER",
          options: undefined,
          correctAnswer: q.correctAnswer || "Đáp án",
          acceptedAnswers: [q.correctAnswer || "Đáp án"],
        };
      }
      return copy;
    });
  };

  // Toggle correct choice for MULTIPLE question
  const handleToggleMultipleAnswer = (qIdx: number, opt: string) => {
    sound.playClick();
    setQuestions((prev) => {
      const copy = [...prev];
      const q = copy[qIdx];
      const cur = q.correctAnswers || [];
      let next: string[];

      if (cur.includes(opt)) {
        if (cur.length <= 1) {
          alert("Cần ít nhất 1 đáp án chính xác!");
          return prev;
        }
        next = cur.filter((item) => item !== opt);
      } else {
        next = [...cur, opt];
      }

      copy[qIdx] = {
        ...q,
        correctAnswers: next,
        correctAnswer: next.join(", "),
      };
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

  // Submit and open lobby
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !topic.trim()) {
      alert("Vui lòng điền đầy đủ tiêu đề và chủ đề!");
      return;
    }

    // Validate questions
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      if (!q.prompt.trim()) {
        alert(`Câu hỏi #${i + 1} chưa có nội dung!`);
        return;
      }
      if (q.type === "SINGLE" && !q.correctAnswer.trim()) {
        alert(`Câu hỏi #${i + 1} chưa chọn đáp án đúng!`);
        return;
      }
      if (q.type === "MULTIPLE" && (!q.correctAnswers || q.correctAnswers.length === 0)) {
        alert(`Câu hỏi #${i + 1} cần tích chọn ít nhất 1 đáp án đúng!`);
        return;
      }
      if (q.type === "TYPE_ANSWER" && !q.correctAnswer.trim()) {
        alert(`Câu hỏi #${i + 1} chưa điền đáp án gõ từ!`);
        return;
      }
      if (q.type === "REORDER" && (!q.options || q.options.length < 2)) {
        alert(`Câu hỏi #${i + 1} cần ít nhất 2 mục để sắp xếp!`);
        return;
      }
      if (q.type === "RANGE" && (q.rangeCorrect === undefined || q.rangeMin === undefined || q.rangeMax === undefined)) {
        alert(`Câu hỏi #${i + 1} chưa thiết lập khoảng giá trị đầy đủ!`);
        return;
      }
      // Validate YouTube duration max 30s
      if (q.mediaType === "YOUTUBE" && q.youtubeUrl) {
        const start = q.youtubeStart || 0;
        const end = q.youtubeEnd || start + 30;
        if (end - start > 30) {
          alert(`Câu hỏi #${i + 1}: Video YouTube chỉ được chạy tối đa 30 giây!`);
          return;
        }
      }
    }

    if (!isPublic && !user) {
      sound.playWrong();
      alert("Bạn cần đăng nhập để lưu bộ đề Riêng tư vào tài khoản!");
      openAuthModal("LOGIN");
      return;
    }

    sound.playClick();
    setIsSubmitting(true);

    try {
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
                TẠO BỘ ĐỀ QUIZ
              </h1>
              <p className="text-xs text-slate-500 font-medium">
                Chuẩn Quiz.com: Chọn 1, chọn nhiều, gõ từ, sắp xếp (Reorder), range số, video YouTube max 30s & ảnh mở dần.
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
            <Bot className="w-4 h-4 text-[#FFB74D]" /> Sinh đề bằng AI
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
                    <Flame className="w-4 h-4 text-black" /> Trắc Nghiệm Tương Tác
                  </span>
                  {format === "STANDARD" && <CheckCircle className="w-4 h-4 text-black" />}
                </div>
                <p className="text-xs text-slate-700 leading-relaxed font-medium">
                  Hỗ trợ đầy đủ chọn 1, chọn nhiều, gõ từ, sắp xếp, range số, video YouTube & ảnh mở dần.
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

          {/* Public vs Private */}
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
                  Ai cũng có thể dùng không cần đăng nhập. Mở phòng với Game PIN để mời người chơi.
                </p>
              </button>

              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  if (!user) openAuthModal("LOGIN");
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
                  Lưu vào tài khoản cá nhân trong cơ sở dữ liệu. Cần đăng nhập để quản lý.
                </p>
              </button>
            </div>
          </div>

          {/* Topic & Metadata */}
          <div className="bg-white p-5 rounded-3xl border-2 border-black shadow-[3px_4px_0px_#000] flex flex-col gap-4">
            <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
              3. Thông tin bộ đề:
            </h3>

            <div>
              <label className="text-xs font-black text-slate-700 uppercase block mb-1">
                Tiêu đề bộ đề:
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="VD: Khám phá Địa lý & Khoa học Tự nhiên..."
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
                  placeholder="Khoa học, Lịch sử, Đố vui..."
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
                  Thời gian mặc định:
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

          {/* Question List Editor (FULL QUIZ.COM SUITE) */}
          <div className="bg-white p-5 rounded-3xl border-2 border-black shadow-[3px_4px_0px_#000] flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <div>
                <h3 className="text-xs font-black text-slate-800 uppercase tracking-wider">
                  4. Danh sách câu hỏi ({questions.length} câu):
                </h3>
                <p className="text-[11px] text-slate-500 font-medium">
                  5 dạng câu hỏi Quiz.com: Chọn 1, chọn nhiều, gõ từ, sắp xếp (Reorder), range số.
                </p>
              </div>

              {/* 5 Quick Add Buttons */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleAddQuestion("SINGLE")}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[1px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
                  title="Chọn 1 đáp án"
                >
                  <CircleDot className="w-3.5 h-3.5" /> + Chọn 1
                </button>

                <button
                  type="button"
                  onClick={() => handleAddQuestion("MULTIPLE")}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#70B4FF] text-black font-black text-xs border-2 border-black shadow-[1px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
                  title="Chọn nhiều đáp án"
                >
                  <CheckSquare className="w-3.5 h-3.5" /> + Chọn nhiều
                </button>

                <button
                  type="button"
                  onClick={() => handleAddQuestion("REORDER")}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFB74D] text-black font-black text-xs border-2 border-black shadow-[1px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
                  title="Sắp xếp thứ tự"
                >
                  <ArrowUpDown className="w-3.5 h-3.5" /> + Sắp xếp
                </button>

                <button
                  type="button"
                  onClick={() => handleAddQuestion("RANGE")}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#E0BBE4] text-black font-black text-xs border-2 border-black shadow-[1px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
                  title="Range số / Slider"
                >
                  <Sliders className="w-3.5 h-3.5" /> + Range số
                </button>

                <button
                  type="button"
                  onClick={() => handleAddQuestion("TYPE_ANSWER")}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#FFC069] text-black font-black text-xs border-2 border-black shadow-[1px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
                  title="Gõ từ"
                >
                  <Keyboard className="w-3.5 h-3.5" /> + Gõ từ
                </button>
              </div>
            </div>

            {/* Questions List */}
            <div className="flex flex-col gap-5">
              {questions.map((q, idx) => {
                const qType = q.type || "SINGLE";
                const mediaType = q.mediaType || (q.youtubeUrl ? "YOUTUBE" : q.imageUrl ? "IMAGE" : "NONE");
                const imageEffect = q.imageEffect || "NONE";
                const ytEmbed = getYouTubeEmbedUrl(q.youtubeUrl, {
                  start: q.youtubeStart || 0,
                  end: q.youtubeEnd || (q.youtubeStart || 0) + 30,
                  autoplay: q.youtubeAutoplay !== false,
                  mute: true,
                });

                return (
                  <div
                    key={q.id || idx}
                    className="p-5 rounded-3xl border-2 border-black bg-[#FFFDF9] shadow-[3px_3px_0px_#000] flex flex-col gap-4"
                  >
                    {/* Top: Question Number, 5 Type Switcher, Time & Actions */}
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-black text-black bg-[#FFB74D] px-3 py-1 rounded-full border border-black shadow-[1px_1px_0px_#000]">
                          Câu #{idx + 1}
                        </span>

                        {/* 5-Type Selector */}
                        <div className="flex flex-wrap items-center gap-1 bg-white p-1 rounded-full border border-black">
                          <button
                            type="button"
                            onClick={() => handleChangeQuestionType(idx, "SINGLE")}
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-[11px] font-black transition-all flex items-center gap-1",
                              qType === "SINGLE"
                                ? "bg-[#C7F284] text-black border border-black shadow-[1px_1px_0px_#000]"
                                : "text-slate-600 hover:text-black"
                            )}
                          >
                            <CircleDot className="w-3 h-3" /> Chọn 1
                          </button>
                          <button
                            type="button"
                            onClick={() => handleChangeQuestionType(idx, "MULTIPLE")}
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-[11px] font-black transition-all flex items-center gap-1",
                              qType === "MULTIPLE"
                                ? "bg-[#70B4FF] text-black border border-black shadow-[1px_1px_0px_#000]"
                                : "text-slate-600 hover:text-black"
                            )}
                          >
                            <CheckSquare className="w-3 h-3" /> Chọn nhiều
                          </button>
                          <button
                            type="button"
                            onClick={() => handleChangeQuestionType(idx, "REORDER")}
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-[11px] font-black transition-all flex items-center gap-1",
                              qType === "REORDER"
                                ? "bg-[#FFB74D] text-black border border-black shadow-[1px_1px_0px_#000]"
                                : "text-slate-600 hover:text-black"
                            )}
                          >
                            <ArrowUpDown className="w-3 h-3" /> Sắp xếp
                          </button>
                          <button
                            type="button"
                            onClick={() => handleChangeQuestionType(idx, "RANGE")}
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-[11px] font-black transition-all flex items-center gap-1",
                              qType === "RANGE"
                                ? "bg-[#E0BBE4] text-black border border-black shadow-[1px_1px_0px_#000]"
                                : "text-slate-600 hover:text-black"
                            )}
                          >
                            <Sliders className="w-3 h-3" /> Range số
                          </button>
                          <button
                            type="button"
                            onClick={() => handleChangeQuestionType(idx, "TYPE_ANSWER")}
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-[11px] font-black transition-all flex items-center gap-1",
                              qType === "TYPE_ANSWER"
                                ? "bg-[#FFC069] text-black border border-black shadow-[1px_1px_0px_#000]"
                                : "text-slate-600 hover:text-black"
                            )}
                          >
                            <Keyboard className="w-3 h-3" /> Gõ từ
                          </button>
                        </div>
                      </div>

                      {/* Right toolbar */}
                      <div className="flex items-center gap-2">
                        <div className="flex items-center gap-1 text-[11px] font-black text-slate-700 bg-white px-2 py-1 rounded-xl border border-black">
                          <Clock className="w-3 h-3 text-slate-500" />
                          <select
                            value={q.timeLimit || 20}
                            onChange={(e) =>
                              handleUpdateQuestion(idx, "timeLimit", parseInt(e.target.value) || 20)
                            }
                            className="bg-transparent focus:outline-none font-black text-xs cursor-pointer"
                          >
                            <option value={10}>10s</option>
                            <option value={15}>15s</option>
                            <option value={20}>20s</option>
                            <option value={25}>25s</option>
                            <option value={30}>30s</option>
                            <option value={45}>45s</option>
                            <option value={60}>60s</option>
                          </select>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDuplicateQuestion(idx)}
                          className="p-1.5 rounded-lg border border-black bg-white hover:bg-slate-100 text-slate-700"
                          title="Nhân bản"
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteQuestion(idx)}
                          className="p-1.5 rounded-lg border border-black bg-white hover:bg-rose-50 text-rose-600"
                          title="Xóa"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Question Prompt */}
                    <div>
                      <label className="text-[11px] font-black text-slate-700 uppercase block mb-1">
                        Nội dung câu hỏi:
                      </label>
                      <textarea
                        rows={2}
                        value={q.prompt}
                        onChange={(e) => handleUpdateQuestion(idx, "prompt", e.target.value)}
                        placeholder="Nhập câu hỏi của bạn ở đây..."
                        className="w-full px-3.5 py-2.5 rounded-2xl border-2 border-black text-xs font-bold focus:outline-none bg-white"
                      />
                    </div>

                    {/* --- ADVANCED MEDIA ATTACHMENT (IMAGE WITH BLUR/PIXEL & YOUTUBE MAX 30S) --- */}
                    <div className="p-3.5 rounded-2xl bg-white border-2 border-black flex flex-col gap-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-black text-slate-800 uppercase flex items-center gap-1.5">
                          <span>Đính kèm Media:</span>
                        </span>

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              handleUpdateQuestion(idx, "mediaType", "NONE");
                              handleUpdateQuestion(idx, "imageUrl", "");
                              handleUpdateQuestion(idx, "youtubeUrl", "");
                            }}
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-[10px] font-black border transition-all",
                              mediaType === "NONE"
                                ? "bg-slate-800 text-white border-black"
                                : "bg-slate-100 text-slate-600 hover:text-black border-slate-300"
                            )}
                          >
                            Không có
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              handleUpdateQuestion(idx, "mediaType", "IMAGE");
                            }}
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-[10px] font-black border transition-all flex items-center gap-1",
                              mediaType === "IMAGE"
                                ? "bg-[#C7F284] text-black border-black shadow-[1px_1px_0px_#000]"
                                : "bg-slate-100 text-slate-600 hover:text-black border-slate-300"
                            )}
                          >
                            <ImageIcon className="w-3 h-3" /> Hình ảnh (Có mở mờ dần)
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              handleUpdateQuestion(idx, "mediaType", "YOUTUBE");
                            }}
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-[10px] font-black border transition-all flex items-center gap-1",
                              mediaType === "YOUTUBE"
                                ? "bg-[#FFA39E] text-black border-black shadow-[1px_1px_0px_#000]"
                                : "bg-slate-100 text-slate-600 hover:text-black border-slate-300"
                            )}
                          >
                            <VideoIcon className="w-3 h-3" /> YouTube (Tối đa 30s)
                          </button>
                        </div>
                      </div>

                      {/* Image Settings & Reveal Effect */}
                      {mediaType === "IMAGE" && (
                        <div className="flex flex-col gap-2.5 pt-1 border-t border-slate-100">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={q.imageUrl || ""}
                              onChange={(e) => handleUpdateQuestion(idx, "imageUrl", e.target.value)}
                              placeholder="Dán đường dẫn ảnh (https://...)"
                              className="flex-1 px-3 py-1.5 rounded-xl border border-black text-xs font-medium focus:outline-none bg-slate-50"
                            />
                            {q.imageUrl && (
                              <button
                                type="button"
                                onClick={() => handleUpdateQuestion(idx, "imageUrl", "")}
                                className="p-1 text-slate-400 hover:text-rose-600"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          {/* Image Effect Selector (Blur / Pixel / Normal) */}
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-bold text-slate-700">Hiệu ứng hiển thị ảnh:</span>
                            <div className="flex items-center gap-1">
                              {[
                                { id: "NONE", label: "Ảnh rõ ngay" },
                                { id: "BLUR", label: "🌫️ Mở mờ dần (Blur)" },
                                { id: "PIXEL", label: "👾 Pixelate rõ dần" },
                              ].map((eff) => (
                                <button
                                  key={eff.id}
                                  type="button"
                                  onClick={() => handleUpdateQuestion(idx, "imageEffect", eff.id)}
                                  className={cn(
                                    "px-2.5 py-0.5 rounded-full text-[10px] font-black border transition-all",
                                    imageEffect === eff.id
                                      ? "bg-[#C7F284] text-black border-black shadow-[1px_1px_0px_#000]"
                                      : "bg-slate-100 text-slate-600 hover:text-black border-slate-300"
                                  )}
                                >
                                  {eff.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          {/* Quick Samples */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold text-slate-400">Ảnh mẫu:</span>
                            {SAMPLE_IMAGES.map((sample, sIdx) => (
                              <button
                                key={sIdx}
                                type="button"
                                onClick={() => handleUpdateQuestion(idx, "imageUrl", sample.url)}
                                className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 border border-slate-300"
                              >
                                {sample.label}
                              </button>
                            ))}
                          </div>

                          {/* Image Live Preview */}
                          {q.imageUrl && isValidImageUrl(q.imageUrl) && (
                            <div className="mt-1 relative w-full max-h-48 rounded-xl overflow-hidden border border-black bg-slate-100 flex items-center justify-center p-1">
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={q.imageUrl}
                                alt="Preview"
                                className={cn(
                                  "max-h-48 object-contain transition-all duration-300",
                                  imageEffect === "BLUR" && "blur-md hover:blur-none",
                                  imageEffect === "PIXEL" && "contrast-150 blur-sm hover:blur-none"
                                )}
                              />
                              {imageEffect !== "NONE" && (
                                <span className="absolute bottom-2 right-2 bg-black/75 text-white text-[9px] font-mono px-2 py-0.5 rounded">
                                  Rê chuột để xem ảnh sau khi mở rõ
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      )}

                      {/* YouTube Settings (Start / End max 30s & Autoplay) */}
                      {mediaType === "YOUTUBE" && (
                        <div className="flex flex-col gap-2.5 pt-1 border-t border-slate-100">
                          <div className="flex items-center gap-2">
                            <input
                              type="text"
                              value={q.youtubeUrl || ""}
                              onChange={(e) => handleUpdateQuestion(idx, "youtubeUrl", e.target.value)}
                              placeholder="Dán link YouTube (VD: https://www.youtube.com/watch?v=... hoặc youtu.be/...)"
                              className="flex-1 px-3 py-1.5 rounded-xl border border-black text-xs font-medium focus:outline-none bg-slate-50"
                            />
                            {q.youtubeUrl && (
                              <button
                                type="button"
                                onClick={() => handleUpdateQuestion(idx, "youtubeUrl", "")}
                                className="p-1 text-slate-400 hover:text-rose-600"
                              >
                                <X className="w-4 h-4" />
                              </button>
                            )}
                          </div>

                          {/* Start & End Seconds Input (Max 30s) */}
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-black text-xs">
                            <div>
                              <label className="text-[10px] font-black text-slate-600 uppercase block mb-1">
                                Bắt đầu (Giây thứ):
                              </label>
                              <input
                                type="number"
                                min={0}
                                value={q.youtubeStart || 0}
                                onChange={(e) => {
                                  const start = Math.max(0, parseInt(e.target.value) || 0);
                                  handleUpdateQuestion(idx, "youtubeStart", start);
                                  // Ensure end time is at most start + 30s
                                  if (q.youtubeEnd && q.youtubeEnd - start > 30) {
                                    handleUpdateQuestion(idx, "youtubeEnd", start + 30);
                                  }
                                }}
                                className="w-full px-2 py-1 rounded-lg border border-black font-black text-center"
                              />
                            </div>

                            <div>
                              <label className="text-[10px] font-black text-slate-600 uppercase block mb-1">
                                Kết thúc (Giây thứ, tối đa 30s):
                              </label>
                              <input
                                type="number"
                                min={q.youtubeStart || 0}
                                max={(q.youtubeStart || 0) + 30}
                                value={q.youtubeEnd || (q.youtubeStart || 0) + 30}
                                onChange={(e) => {
                                  const val = parseInt(e.target.value) || 0;
                                  const start = q.youtubeStart || 0;
                                  const capped = Math.min(val, start + 30);
                                  handleUpdateQuestion(idx, "youtubeEnd", capped);
                                }}
                                className="w-full px-2 py-1 rounded-lg border border-black font-black text-center"
                              />
                            </div>

                            <div className="flex flex-col justify-end">
                              <label className="flex items-center gap-1.5 cursor-pointer py-1 font-black text-[11px] text-slate-800">
                                <input
                                  type="checkbox"
                                  checked={q.youtubeAutoplay !== false}
                                  onChange={(e) =>
                                    handleUpdateQuestion(idx, "youtubeAutoplay", e.target.checked)
                                  }
                                  className="w-4 h-4 accent-black"
                                />
                                <span>Tự động phát clip (Autoplay)</span>
                              </label>
                            </div>
                          </div>

                          {/* Quick Sample Videos */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-[10px] font-bold text-slate-400">Video mẫu:</span>
                            {SAMPLE_VIDEOS.map((sample, sIdx) => (
                              <button
                                key={sIdx}
                                type="button"
                                onClick={() => {
                                  handleUpdateQuestion(idx, "youtubeUrl", sample.url);
                                  handleUpdateQuestion(idx, "youtubeStart", sample.start);
                                  handleUpdateQuestion(idx, "youtubeEnd", sample.end);
                                }}
                                className="px-2 py-0.5 rounded-md bg-slate-100 hover:bg-slate-200 text-[10px] font-bold text-slate-700 border border-slate-300"
                              >
                                {sample.label}
                              </button>
                            ))}
                          </div>

                          {/* YouTube Live Embed Preview */}
                          {ytEmbed && (
                            <div className="mt-1 w-full aspect-video rounded-xl overflow-hidden border-2 border-black bg-black">
                              <iframe
                                src={ytEmbed}
                                title="YouTube Preview"
                                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                allowFullScreen
                                className="w-full h-full"
                              />
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* --- DYNAMIC OPTION EDITORS (5 QUESTION TYPES) --- */}

                    {/* 1. SINGLE CHOICE */}
                    {qType === "SINGLE" && (
                      <div className="flex flex-col gap-2">
                        <label className="text-[11px] font-black text-slate-700 uppercase flex items-center justify-between">
                          <span>Các phương án lựa chọn (Chọn 1 đáp án đúng):</span>
                          <span className="text-[10px] font-bold text-emerald-700">
                            Đáp án: {q.correctAnswer}
                          </span>
                        </label>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {q.options?.map((opt, oIdx) => {
                            const isCorrect = opt === q.correctAnswer;
                            return (
                              <div
                                key={oIdx}
                                className={cn(
                                  "flex items-center gap-2 p-2 rounded-2xl border-2 transition-all",
                                  isCorrect
                                    ? "bg-[#C7F284]/50 border-black shadow-[2px_2px_0px_#000]"
                                    : "bg-white border-black/40"
                                )}
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    sound.playClick();
                                    handleUpdateQuestion(idx, "correctAnswer", opt);
                                  }}
                                  className={cn(
                                    "w-7 h-7 rounded-full border-2 border-black flex items-center justify-center shrink-0 font-black text-xs transition-all",
                                    isCorrect ? "bg-[#C7F284] text-black" : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                                  )}
                                  title="Chọn làm đáp án đúng"
                                >
                                  {isCorrect ? "✓" : String.fromCharCode(65 + oIdx)}
                                </button>
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) => handleUpdateOption(idx, oIdx, e.target.value)}
                                  placeholder={`Phương án ${String.fromCharCode(65 + oIdx)}`}
                                  className="flex-1 px-2.5 py-1 rounded-xl border border-black/30 text-xs font-bold bg-transparent focus:outline-none"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 2. MULTIPLE CHOICE */}
                    {qType === "MULTIPLE" && (
                      <div className="flex flex-col gap-2">
                        <label className="text-[11px] font-black text-slate-700 uppercase flex items-center justify-between">
                          <span>Các phương án lựa chọn (Tích chọn tất cả đáp án đúng):</span>
                          <span className="text-[10px] font-bold text-sky-700">
                            Đã chọn {q.correctAnswers?.length || 0} đáp án đúng
                          </span>
                        </label>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                          {q.options?.map((opt, oIdx) => {
                            const isChecked = q.correctAnswers?.includes(opt) || false;
                            return (
                              <div
                                key={oIdx}
                                className={cn(
                                  "flex items-center gap-2 p-2 rounded-2xl border-2 transition-all",
                                  isChecked
                                    ? "bg-[#70B4FF]/40 border-black shadow-[2px_2px_0px_#000]"
                                    : "bg-white border-black/40"
                                )}
                              >
                                <button
                                  type="button"
                                  onClick={() => handleToggleMultipleAnswer(idx, opt)}
                                  className={cn(
                                    "w-7 h-7 rounded-xl border-2 border-black flex items-center justify-center shrink-0 font-black text-xs transition-all",
                                    isChecked
                                      ? "bg-[#70B4FF] text-black"
                                      : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                                  )}
                                  title="Tích chọn đáp án đúng"
                                >
                                  {isChecked ? "✓" : String.fromCharCode(65 + oIdx)}
                                </button>
                                <input
                                  type="text"
                                  value={opt}
                                  onChange={(e) => handleUpdateOption(idx, oIdx, e.target.value)}
                                  placeholder={`Phương án ${String.fromCharCode(65 + oIdx)}`}
                                  className="flex-1 px-2.5 py-1 rounded-xl border border-black/30 text-xs font-bold bg-transparent focus:outline-none"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* 3. REORDER (Sắp Xếp Thứ Tự Chuẩn Quiz.com) */}
                    {qType === "REORDER" && (
                      <div className="flex flex-col gap-2 p-4 rounded-2xl bg-amber-50/50 border-2 border-black">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-black text-slate-800 uppercase flex items-center gap-1.5">
                            <ArrowUpDown className="w-3.5 h-3.5 text-amber-600" />
                            <span>Thứ tự đúng (Hệ thống sẽ tự xáo trộn khi thí sinh thi):</span>
                          </label>
                          <span className="text-[10px] font-bold text-slate-500">
                            Sử dụng nút ▲ ▼ để đổi thứ tự
                          </span>
                        </div>

                        <div className="flex flex-col gap-2">
                          {q.options?.map((opt, oIdx) => (
                            <div
                              key={oIdx}
                              className="flex items-center gap-2 bg-white p-2.5 rounded-xl border-2 border-black shadow-[1px_2px_0px_#000]"
                            >
                              <span className="w-6 h-6 rounded-lg bg-black text-white font-black text-xs flex items-center justify-center shrink-0">
                                {oIdx + 1}
                              </span>
                              <input
                                type="text"
                                value={opt}
                                onChange={(e) => handleUpdateOption(idx, oIdx, e.target.value)}
                                placeholder={`Mục thứ ${oIdx + 1}...`}
                                className="flex-1 px-2.5 py-1 rounded-lg border border-slate-300 text-xs font-bold focus:outline-none"
                              />
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  disabled={oIdx === 0}
                                  onClick={() => handleMoveReorderItem(idx, oIdx, "UP")}
                                  className="p-1 rounded bg-slate-100 hover:bg-slate-200 border border-black disabled:opacity-30"
                                  title="Đưa lên"
                                >
                                  ▲
                                </button>
                                <button
                                  type="button"
                                  disabled={oIdx === (q.options?.length || 0) - 1}
                                  onClick={() => handleMoveReorderItem(idx, oIdx, "DOWN")}
                                  className="p-1 rounded bg-slate-100 hover:bg-slate-200 border border-black disabled:opacity-30"
                                  title="Đưa xuống"
                                >
                                  ▼
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* 4. RANGE (Slider / Số) */}
                    {qType === "RANGE" && (
                      <div className="flex flex-col gap-3 p-4 rounded-2xl bg-purple-50/60 border-2 border-black">
                        <label className="text-[11px] font-black text-purple-950 uppercase flex items-center gap-1.5">
                          <Sliders className="w-3.5 h-3.5 text-purple-700" />
                          <span>Thiết lập Range số (Thanh trượt):</span>
                        </label>

                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-white p-3 rounded-xl border border-black">
                          <div>
                            <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                              Giá trị nhỏ nhất (Min):
                            </label>
                            <input
                              type="number"
                              value={q.rangeMin ?? 0}
                              onChange={(e) =>
                                handleUpdateQuestion(idx, "rangeMin", parseInt(e.target.value) || 0)
                              }
                              className="w-full px-2 py-1 rounded-lg border border-black font-black text-center text-xs"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                              Giá trị lớn nhất (Max):
                            </label>
                            <input
                              type="number"
                              value={q.rangeMax ?? 100}
                              onChange={(e) =>
                                handleUpdateQuestion(idx, "rangeMax", parseInt(e.target.value) || 100)
                              }
                              className="w-full px-2 py-1 rounded-lg border border-black font-black text-center text-xs"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-black text-emerald-800 uppercase block mb-1">
                              Đáp án chuẩn (Correct):
                            </label>
                            <input
                              type="number"
                              value={q.rangeCorrect ?? 50}
                              onChange={(e) => {
                                const val = parseInt(e.target.value) || 0;
                                handleUpdateQuestion(idx, "rangeCorrect", val);
                                handleUpdateQuestion(idx, "correctAnswer", val.toString());
                              }}
                              className="w-full px-2 py-1 rounded-lg border-2 border-emerald-600 bg-emerald-50 font-black text-center text-xs text-emerald-950"
                            />
                          </div>

                          <div>
                            <label className="text-[10px] font-black text-slate-500 uppercase block mb-1">
                              Biên độ sai số (±):
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={q.rangeTolerance ?? 1}
                              onChange={(e) =>
                                handleUpdateQuestion(idx, "rangeTolerance", Math.max(0, parseInt(e.target.value) || 0))
                              }
                              className="w-full px-2 py-1 rounded-lg border border-black font-black text-center text-xs"
                            />
                          </div>
                        </div>

                        {/* Interactive Slider Preview */}
                        <div className="flex flex-col gap-1 pt-1">
                          <div className="flex justify-between text-[11px] font-bold text-slate-500">
                            <span>Min: {q.rangeMin ?? 0}</span>
                            <span className="text-emerald-700 font-black">
                              Đáp án chấp nhận: [{(q.rangeCorrect ?? 50) - (q.rangeTolerance ?? 1)} đến {(q.rangeCorrect ?? 50) + (q.rangeTolerance ?? 1)}]
                            </span>
                            <span>Max: {q.rangeMax ?? 100}</span>
                          </div>
                          <input
                            type="range"
                            min={q.rangeMin ?? 0}
                            max={q.rangeMax ?? 100}
                            value={q.rangeCorrect ?? 50}
                            disabled
                            className="w-full accent-black cursor-not-allowed"
                          />
                        </div>
                      </div>
                    )}

                    {/* 5. TYPE_ANSWER */}
                    {qType === "TYPE_ANSWER" && (
                      <div className="flex flex-col gap-3 p-3.5 rounded-2xl bg-amber-50/60 border-2 border-black">
                        <div>
                          <label className="text-[11px] font-black text-amber-900 uppercase block mb-1">
                            Đáp án chính xác (Thí sinh cần gõ khớp từ này):
                          </label>
                          <input
                            type="text"
                            required
                            value={q.correctAnswer}
                            onChange={(e) => {
                              const val = e.target.value;
                              handleUpdateQuestion(idx, "correctAnswer", val);
                              handleUpdateQuestion(idx, "acceptedAnswers", [
                                val,
                                ...(q.acceptedAnswers?.filter((a) => a !== val) || []),
                              ]);
                            }}
                            placeholder="VD: Fansipan"
                            className="w-full px-3.5 py-2 rounded-xl border-2 border-black bg-white text-xs font-black text-slate-900 focus:outline-none shadow-inner"
                          />
                        </div>

                        <div>
                          <label className="text-[10px] font-black text-slate-600 uppercase block mb-1">
                            Các từ đồng nghĩa / chấp nhận thêm (Cách nhau bởi dấu phẩy):
                          </label>
                          <input
                            type="text"
                            value={q.acceptedAnswers?.join(", ") || ""}
                            onChange={(e) => {
                              const arr = e.target.value
                                .split(",")
                                .map((s) => s.trim())
                                .filter(Boolean);
                              handleUpdateQuestion(idx, "acceptedAnswers", arr);
                            }}
                            placeholder="VD: Fansipan, Phan Xi Pang, Phanxipang"
                            className="w-full px-3 py-1.5 rounded-xl border border-black bg-white text-xs font-medium focus:outline-none"
                          />
                        </div>
                      </div>
                    )}

                    {/* Explanation */}
                    <div>
                      <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                        Giải thích đáp án (Tùy chọn):
                      </label>
                      <input
                        type="text"
                        value={q.explanation || ""}
                        onChange={(e) => handleUpdateQuestion(idx, "explanation", e.target.value)}
                        placeholder="Giải thích vì sao đáp án này đúng..."
                        className="w-full px-3 py-1.5 rounded-xl border border-black/40 text-xs font-medium bg-white focus:outline-none"
                      />
                    </div>
                  </div>
                );
              })}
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
