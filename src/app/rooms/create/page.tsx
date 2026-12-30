"use client";

import React, { useState, useRef, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { QuizFormat } from "@/features/rooms/types";
import {
  Question,
  QuestionType,
  MediaType,
  ImageEffectType,
  OlympiaRoundType,
  CNVData,
} from "@/features/questions/types";
import { DEFAULT_CNV, DEFAULT_QUESTIONS } from "@/data/defaultQuestions";
import { AIGeneratorModal } from "@/features/ai/components/AIGeneratorModal";
import { sound } from "@/lib/sound";
import { getYouTubeEmbedUrl, isValidImageUrl } from "@/lib/media";
import { FALLBACK_IMAGE_URL } from "@/lib/unsplash";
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
  ChevronLeft,
  ChevronRight,
  MoveUp,
  MoveDown,
  HelpCircle,
  Lightbulb,
  Eye,
  EyeOff,
  Puzzle,
  Zap,
  Target,
  Compass,
  Check,
  Key,
  Upload,
  GripVertical,
  Search,
  Music,
} from "lucide-react";
import { cn, getKhoiDongTimeConfig } from "@/lib/utils";

// Quick media presets for question slides
const SAMPLE_IMAGES = [
  { label: "Bản đồ VN", url: "https://images.unsplash.com/photo-1528127269322-539801943592?w=800&auto=format&fit=crop&q=80" },
  { label: "Trái Đất", url: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?w=800&auto=format&fit=crop&q=80" },
  { label: "Khoa học AI", url: "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&auto=format&fit=crop&q=80" },
  { label: "Vũ trụ sao", url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80" },
];

const SAMPLE_VIDEOS = [
  { label: "🎵 Tiến quân ca", url: "https://www.youtube.com/watch?v=gy7_kS8PJHo", start: 0, end: 30 },
  { label: "🎵 Đàn Bầu độc tấu", url: "https://www.youtube.com/watch?v=kYc5a5Zt2XU", start: 10, end: 40 },
  { label: "🎵 See Tình (Hoàng Thùy Linh)", url: "https://www.youtube.com/watch?v=gJHSDZfJrRY", start: 20, end: 50 },
  { label: "🎵 Beethoven Symphony 5", url: "https://www.youtube.com/watch?v=jv2W2cZH96g", start: 0, end: 30 },
  { label: "🚀 Vũ trụ (0-20s)", url: "https://www.youtube.com/watch?v=libKVRa01L8", start: 0, end: 20 },
  { label: "🔬 Khoa học (5-30s)", url: "https://www.youtube.com/watch?v=kJQP7kiw5Fk", start: 5, end: 30 },
];

// Presets for the 1 Big Master Image in Vượt Chướng Ngại Vật
const CNV_SAMPLE_IMAGES = [
  {
    label: "Trí tuệ nhân tạo (AI)",
    url: "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80",
  },
  {
    label: "Bản đồ Việt Nam",
    url: "https://images.unsplash.com/photo-1528127269322-539801943592?w=1200&auto=format&fit=crop&q=80",
  },
  {
    label: "Trái Đất từ vũ trụ",
    url: "https://images.unsplash.com/photo-1614728894747-a83421e2b9c9?w=1200&auto=format&fit=crop&q=80",
  },
  {
    label: "Hồ Gươm - Tháp Rùa",
    url: "https://images.unsplash.com/photo-1509062522246-3755977927d7?w=1200&auto=format&fit=crop&q=80",
  },
  {
    label: "Khoa học công nghệ",
    url: "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=1200&auto=format&fit=crop&q=80",
  },
];

const INITIAL_STANDARD_QUESTIONS: Question[] = [
  {
    id: "std-1",
    round: "STANDARD",
    type: "SINGLE",
    prompt: "Thủ đô của nước Cộng hòa Xã hội Chủ nghĩa Việt Nam là thành phố nào?",
    category: "Địa lý",
    mediaType: "IMAGE",
    imageUrl: "https://images.unsplash.com/photo-1528127269322-539801943592?w=800&auto=format&fit=crop&q=80",
    imageEffect: "BLUR",
    options: ["Hà Nội", "Hồ Chí Minh", "Đà Nẵng", "Cần Thơ"],
    correctAnswer: "Hà Nội",
    timeLimit: 20,
    points: 1000,
    explanationMediaType: "IMAGE",
    explanationImageUrl: "https://images.unsplash.com/photo-1509042239860-f550ce710b93?w=800&auto=format&fit=crop&q=80",
    explanation: "Hà Nội là thủ đô ngàn năm văn hiến, trung tâm chính trị, văn hóa của nước Cộng hòa Xã hội Chủ nghĩa Việt Nam.",
  },
  {
    id: "std-2",
    round: "STANDARD",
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
    id: "std-3",
    round: "STANDARD",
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
    id: "std-4",
    round: "STANDARD",
    type: "RANGE",
    prompt: "Chiến dịch Điện Biên Phủ 'lừng lẫy năm châu, chấn động địa cầu' diễn ra vào năm nào?",
    category: "Lịch sử",
    mediaType: "NONE",
    rangeMin: 1940,
    rangeMax: 1970,
    rangeCorrect: 1954,
    rangeTolerance: 1,
    correctAnswer: "1954",
    timeLimit: 25,
    points: 1500,
    explanation: "Chiến dịch Điện Biên Phủ toàn thắng vào ngày 7/5/1954.",
  },
  {
    id: "std-5",
    round: "STANDARD",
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
  {
    id: "std-6",
    round: "STANDARD",
    type: "SINGLE",
    prompt: "Lắng nghe đoạn nhạc sau và chọn câu hát tiếp theo trong bản hit 'See Tình':",
    category: "Âm nhạc",
    mediaType: "YOUTUBE",
    youtubeUrl: "https://www.youtube.com/watch?v=gJHSDZfJrRY",
    youtubeStart: 20,
    youtubeEnd: 35,
    youtubeAutoplay: true,
    options: [
      "Tình tình tình tang tang tính",
      "Đưa tay đây nào mãi bên nhau bạn nhé",
      "Gió cuốn từng chiếc lá bay về trời",
      "Nụ cười ươm tia nắng ánh mắt trong veo",
    ],
    correctAnswer: "Tình tình tình tang tang tính",
    timeLimit: 25,
    points: 1500,
    explanationMediaType: "YOUTUBE",
    explanationYoutubeUrl: "https://www.youtube.com/watch?v=gJHSDZfJrRY",
    explanationYoutubeStart: 35,
    explanationYoutubeEnd: 50,
    explanation: "Lời bài hát tiếp theo: 'Tình tình tình tang tang tính, tang tình là tình tính tang...' - Bản hit 'See Tình' của Hoàng Thùy Linh (sáng tác bởi DTAP) đã tạo cơn sốt vũ đạo trên toàn thế giới.",
  },
];

export default function CreateRoomPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const guestName = useAuthStore((s) => s.guestName);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const createRoomLocal = useRoomStore((s) => s.createRoom);

  // Basic Quiz Info
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [format, setFormat] = useState<QuizFormat>("STANDARD");
  const [isPublic, setIsPublic] = useState<boolean>(true);
  const [difficulty, setDifficulty] = useState<"Dễ" | "Trung bình" | "Khó" | "Chuyên sâu">("Trung bình");
  const [timePerQuestion, setTimePerQuestion] = useState(20);
  const [showAIModal, setShowAIModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showInfoSettings, setShowInfoSettings] = useState(true);
  const [cloneId, setCloneId] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);

  // Check cloneId or editId query param on mount
  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const cId = params.get("cloneId");
      if (cId) setCloneId(cId);
      const eId = params.get("editId");
      if (eId) setEditId(eId);
    }
  }, []);

  // Fetch and populate quiz data if editing or cloning
  useEffect(() => {
    const targetId = editId || cloneId;
    if (!targetId) return;

    if (!user) {
      sound.playWrong();
      alert("Bạn cần đăng nhập tài khoản để chỉnh sửa hoặc nhân bản bộ câu hỏi này!");
      openAuthModal("LOGIN");
      router.push("/rooms");
      return;
    }

    fetch(`/api/quizzes?id=${targetId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.data) {
          const q = data.data;
          if (editId) {
            setTitle(q.title || "");
          } else {
            setTitle(`${q.title} (Bản sao)`);
          }
          setTopic(q.topic || "");
          setFormat(q.format || "STANDARD");
          setDifficulty(q.difficulty || "Trung bình");
          setTimePerQuestion(q.timePerQuestion || 20);
          setIsPublic(q.isPublic ?? true);

          if (q.format === "STANDARD") {
            setStandardQuestions(q.questions || []);
          } else {
            setKhoiDongQuestions((q.questions || []).filter((item: any) => item.round === "KHOI_DONG"));
            setTangTocQuestions((q.questions || []).filter((item: any) => item.round === "TANG_TOC"));
            setVeDichQuestions((q.questions || []).filter((item: any) => item.round === "VE_DICH"));
            if (q.cnvData) {
              setCnvData(q.cnvData);
            }
          }
          sound.playCorrect();
        }
      })
      .catch((err) => console.error("Error loading quiz:", err));
  }, [cloneId, editId, user, openAuthModal, router]);

  // Standard Quiz State
  const [standardQuestions, setStandardQuestions] = useState<Question[]>(INITIAL_STANDARD_QUESTIONS);
  const [activeStandardIdx, setActiveStandardIdx] = useState(0);

  // Olympia Format Rounds State
  const [activeOlympiaRound, setActiveOlympiaRound] = useState<"KHOI_DONG" | "VUOT_CNV" | "TANG_TOC" | "VE_DICH">("KHOI_DONG");
  const [khoiDongQuestions, setKhoiDongQuestions] = useState<Question[]>(() =>
    DEFAULT_QUESTIONS.filter((q) => q.round === "KHOI_DONG")
  );
  const [activeKhoiDongIdx, setActiveKhoiDongIdx] = useState(0);

  // VCNV State: 1 Big Image + 5 to 10 cover pieces
  const [cnvData, setCnvData] = useState<CNVData>(() => ({
    ...JSON.parse(JSON.stringify(DEFAULT_CNV)),
    imageUrl:
      DEFAULT_CNV.imageUrl ||
      "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80",
    piecesCount: DEFAULT_CNV.piecesCount || 5,
    revealedPieces: [false, false, false, false, false],
  }));

  const [tangTocQuestions, setTangTocQuestions] = useState<Question[]>(() =>
    DEFAULT_QUESTIONS.filter((q) => q.round === "TANG_TOC")
  );
  const [activeTangTocIdx, setActiveTangTocIdx] = useState(0);

  const [veDichQuestions, setVeDichQuestions] = useState<Question[]>(() =>
    DEFAULT_QUESTIONS.filter((q) => q.round === "VE_DICH")
  );
  const [activeVeDichIdx, setActiveVeDichIdx] = useState(0);

  // Horizontal filmstrip scroll ref
  const sliderRef = useRef<HTMLDivElement>(null);

  const scrollSlide = (direction: "left" | "right") => {
    sound.playClick();
    if (sliderRef.current) {
      sliderRef.current.scrollBy({
        left: direction === "left" ? -280 : 280,
        behavior: "smooth",
      });
    }
  };

  // Get current active questions list and active index depending on format & round
  const getCurrentQuestionsAndSetter = (): [
    Question[],
    React.Dispatch<React.SetStateAction<Question[]>>,
    number,
    (idx: number) => void
  ] => {
    if (format === "STANDARD") {
      return [standardQuestions, setStandardQuestions, activeStandardIdx, setActiveStandardIdx];
    }
    if (activeOlympiaRound === "KHOI_DONG") {
      return [khoiDongQuestions, setKhoiDongQuestions, activeKhoiDongIdx, setActiveKhoiDongIdx];
    }
    if (activeOlympiaRound === "TANG_TOC") {
      return [tangTocQuestions, setTangTocQuestions, activeTangTocIdx, setActiveTangTocIdx];
    }
    return [veDichQuestions, setVeDichQuestions, activeVeDichIdx, setActiveVeDichIdx];
  };

  const [currentQuestions, setCurrentQuestions, activeIdx, setActiveIdx] = getCurrentQuestionsAndSetter();
  const activeQuestion: Question | undefined = currentQuestions[activeIdx] || currentQuestions[0];

  // Helper to update field on active question
  const updateActiveQuestion = (patch: Partial<Question>) => {
    setCurrentQuestions((prev) => {
      const copy = [...prev];
      if (copy[activeIdx]) {
        copy[activeIdx] = { ...copy[activeIdx], ...patch };
      }
      return copy;
    });
  };

  // Auto search YouTube by song name / query
  const [ytSearchQuery, setYtSearchQuery] = useState("");
  const [isSearchingYt, setIsSearchingYt] = useState(false);
  const [ytSearchError, setYtSearchError] = useState<string | null>(null);

  const handleSearchYouTube = async (customQuery?: string) => {
    const q = (customQuery || ytSearchQuery || activeQuestion?.prompt || "").trim();
    if (!q) {
      alert("Vui lòng nhập tên bài hát hoặc từ khóa tìm kiếm!");
      return;
    }
    sound.playClick();
    setIsSearchingYt(true);
    setYtSearchError(null);
    try {
      const res = await fetch("/api/media/youtube-search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: q }),
      });
      const data = await res.json();
      if (data.success && data.data?.url) {
        sound.playCorrect();
        updateActiveQuestion({
          mediaType: "YOUTUBE",
          youtubeUrl: data.data.url,
          youtubeStart: 0,
          youtubeEnd: 30,
        });
        setYtSearchQuery("");
      } else {
        sound.playWrong();
        setYtSearchError(data.message || "Không tìm thấy video phù hợp.");
      }
    } catch {
      sound.playWrong();
      setYtSearchError("Lỗi kết nối khi tìm kiếm video YouTube.");
    } finally {
      setIsSearchingYt(false);
    }
  };

  // Helper to add new question
  const handleAddNewQuestion = (type: QuestionType = "SINGLE") => {
    sound.playClick();
    const newIdx = currentQuestions.length + 1;
    let roundType: OlympiaRoundType = "STANDARD";
    let defaultTime = timePerQuestion;
    let defaultPoints = 1000;

    if (format === "OLYMPIA") {
      roundType = activeOlympiaRound;
      if (activeOlympiaRound === "KHOI_DONG") {
        defaultTime = getKhoiDongTimeConfig(type).mainTime;
        defaultPoints = 10;
      } else if (activeOlympiaRound === "TANG_TOC") {
        defaultTime = Math.min(40, 10 * newIdx);
        defaultPoints = Math.min(40, 10 * newIdx);
      } else if (activeOlympiaRound === "VE_DICH") {
        defaultTime = 20;
        defaultPoints = 20;
      }
    }

    const newQ: Question = {
      id: `custom-${Date.now()}`,
      round: roundType,
      type: type,
      prompt: `Nội dung câu hỏi số ${newIdx}...`,
      category: topic || "Tổng hợp",
      options: ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"],
      correctAnswer: type === "RANGE" ? "1954" : "Đáp án A",
      correctAnswers: ["Đáp án A"],
      ...(type === "TYPE_ANSWER" ? { acceptedAnswers: ["Đáp án A"] } : {}),
      ...(type === "REORDER" ? { correctOrder: ["Mục 1", "Mục 2", "Mục 3", "Mục 4"], options: ["Mục 1", "Mục 2", "Mục 3", "Mục 4"] } : {}),
      ...(type === "RANGE" ? { rangeMin: 1900, rangeMax: 2000, rangeCorrect: 1954, rangeTolerance: 2 } : {}),
      timeLimit: defaultTime,
      points: defaultPoints,
      mediaType: "NONE",
      explanation: "",
    };

    setCurrentQuestions([...currentQuestions, newQ]);
    setActiveIdx(currentQuestions.length);

    // Auto scroll right
    setTimeout(() => {
      if (sliderRef.current) {
        sliderRef.current.scrollTo({ left: sliderRef.current.scrollWidth, behavior: "smooth" });
      }
    }, 100);
  };

  // Helper to duplicate active question
  const handleDuplicateQuestion = (idxToDup: number) => {
    sound.playClick();
    const target = currentQuestions[idxToDup];
    if (!target) return;
    const duplicated: Question = {
      ...JSON.parse(JSON.stringify(target)),
      id: `copy-${Date.now()}`,
      prompt: `${target.prompt} (Bản sao)`,
    };
    const updated = [...currentQuestions];
    updated.splice(idxToDup + 1, 0, duplicated);
    setCurrentQuestions(updated);
    setActiveIdx(idxToDup + 1);
  };

  // Helper to delete question
  const handleDeleteQuestion = (idxToDel: number) => {
    if (currentQuestions.length <= 1) {
      alert("Bộ câu hỏi cần có ít nhất 1 câu hỏi!");
      return;
    }
    sound.playClick();
    const updated = currentQuestions.filter((_, i) => i !== idxToDel);
    setCurrentQuestions(updated);
    if (activeIdx >= updated.length) {
      setActiveIdx(updated.length - 1);
    }
  };

  // Drag and drop state for question cards & reorder items
  const [draggedQuestionIdx, setDraggedQuestionIdx] = useState<number | null>(null);
  const [draggedOptionIdx, setDraggedOptionIdx] = useState<number | null>(null);

  // Helper to reorder questions via Drag and Drop
  const handleReorderQuestions = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    sound.playClick();
    const updated = [...currentQuestions];
    const [moved] = updated.splice(fromIdx, 1);
    updated.splice(toIdx, 0, moved);
    setCurrentQuestions(updated);
    setActiveIdx(toIdx);
  };

  // Helper to read and upload local image file as Data URL
  const handleImageFileUpload = (file: File, callback: (dataUrl: string) => void) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      alert("Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WEBP, GIF)!");
      return;
    }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (typeof e.target?.result === "string") {
        sound.playCorrect();
        callback(e.target.result);
      }
    };
    reader.readAsDataURL(file);
  };

  // Helper to update CNV row
  const updateCnvRow = (rowIdx: number, field: "question" | "answer", value: string) => {
    setCnvData((prev) => {
      const copy = { ...prev };
      copy.rows[rowIdx] = { ...copy.rows[rowIdx], [field]: value };
      return copy;
    });
  };

  // Helper to change pieces count (5 to 10)
  const handlePiecesCountChange = (count: number) => {
    sound.playClick();
    setCnvData((prev) => ({
      ...prev,
      piecesCount: count,
      revealedPieces: Array(count).fill(false),
      imagePieces: Array(count).fill(prev.imageUrl || prev.imagePieces?.[0]),
    }));
  };

  // Helper to toggle a test piece in preview
  const toggleTestPiece = (idx: number) => {
    sound.playClick();
    setCnvData((prev) => {
      const copy = [...prev.revealedPieces];
      copy[idx] = !copy[idx];
      return { ...prev, revealedPieces: copy };
    });
  };

  // Helper to toggle all pieces
  const toggleAllPieces = (reveal: boolean) => {
    sound.playClick();
    const count = cnvData.piecesCount || 5;
    setCnvData((prev) => ({
      ...prev,
      revealedPieces: Array(count).fill(reveal),
    }));
  };

  // Final submit handler: Save quiz and create room or back to rooms
  const handleSaveQuiz = async (shouldStartGame: boolean = false) => {
    if (!title.trim()) {
      alert("Vui lòng nhập Tiêu đề cho bộ câu hỏi!");
      return;
    }

    if (!user) {
      sound.playWrong();
      alert("Bạn cần đăng nhập tài khoản để tạo và lưu bộ câu hỏi vào hệ thống!");
      openAuthModal("LOGIN");
      return;
    }

    setIsSubmitting(true);
    sound.playClick();

    // Prepare complete questions list
    let allFinalQuestions: Question[] = [];
    let finalCnv: CNVData | undefined = undefined;

    if (format === "STANDARD") {
      allFinalQuestions = standardQuestions.map((q) => ({ ...q, round: "STANDARD" }));
    } else {
      // OLYMPIA format: synthesize questions from all 4 rounds
      const kd = khoiDongQuestions.map((q) => ({ ...q, round: "KHOI_DONG" as OlympiaRoundType }));
      const vcnvQuestions: Question[] = cnvData.rows.map((r) => ({
        id: `vcnv-row-${r.rowNumber}-${Date.now()}`,
        round: "VUOT_CNV",
        prompt: r.question,
        correctAnswer: r.answer,
        rowNumber: r.rowNumber,
        rowKeyword: r.answer,
        timeLimit: 15,
        points: 10,
        type: "TYPE_ANSWER",
        category: "Vượt CNV",
      }));
      const tt = tangTocQuestions.map((q) => ({ ...q, round: "TANG_TOC" as OlympiaRoundType }));
      const vd = veDichQuestions.map((q) => ({ ...q, round: "VE_DICH" as OlympiaRoundType }));

      allFinalQuestions = [...kd, ...vcnvQuestions, ...tt, ...vd];

      const count = cnvData.piecesCount || 5;
      const masterImg =
        cnvData.imageUrl ||
        cnvData.imagePieces?.[0] ||
        "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=1200&auto=format&fit=crop&q=80";

      finalCnv = {
        mainKeyword: cnvData.mainKeyword.trim(),
        imageUrl: masterImg,
        piecesCount: count,
        revealedPieces: Array(count).fill(false),
        rows: cnvData.rows,
        imagePieces: Array(count).fill(masterImg),
      };
    }

    try {
      let savedQuizId = editId;

      if (editId) {
        // 1. Update existing Quiz in database
        const quizRes = await fetch("/api/quizzes", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            id: editId,
            userId: user?.id || null,
            title: title.trim(),
            topic: topic.trim() || (format === "OLYMPIA" ? "Olympia Tổng hợp" : "Tổng hợp"),
            format,
            difficulty,
            timePerQuestion,
            isPublic,
            questions: allFinalQuestions,
            cnvData: finalCnv,
          }),
        });

        const quizData = await quizRes.json();
        if (!quizData.success) {
          if (quizData.requireLogin) {
            openAuthModal("LOGIN");
            setIsSubmitting(false);
            return;
          }
          throw new Error(quizData.message || "Lỗi cập nhật bộ câu hỏi");
        }

        // Update locally in useRoomStore
        useRoomStore.getState().updateRoom(editId, {
          title: title.trim(),
          topic: topic.trim() || "Tổng hợp",
          format,
          difficulty,
          timePerQuestion,
          questions: allFinalQuestions,
          cnvData: finalCnv,
        });

        savedQuizId = quizData.data?.id || editId;
      } else {
        // 1. Save new Quiz to database
        const quizRes = await fetch("/api/quizzes", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            userId: user?.id || null,
            title: title.trim(),
            topic: topic.trim() || (format === "OLYMPIA" ? "Olympia Tổng hợp" : "Tổng hợp"),
            format,
            difficulty,
            timePerQuestion,
            isPublic,
            questions: allFinalQuestions,
            cnvData: finalCnv,
          }),
        });

        const quizData = await quizRes.json();
        if (!quizData.success) {
          if (quizData.requireLogin) {
            openAuthModal("LOGIN");
            setIsSubmitting(false);
            return;
          }
          throw new Error(quizData.message || "Lỗi lưu bộ câu hỏi");
        }

        // Also save locally in useRoomStore for instant availability
        createRoomLocal({
          title: title.trim(),
          topic: topic.trim() || "Tổng hợp",
          format,
          difficulty,
          timePerQuestion,
          questions: allFinalQuestions,
          cnvData: finalCnv,
        });

        savedQuizId = quizData.quizId;
      }

      sound.playCorrect();

      // 2. If user chose "Bắt đầu thi đấu", create a live room and redirect
      if (shouldStartGame) {
        const roomRes = await fetch("/api/rooms", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            quizId: savedQuizId,
            hostId: user?.id || null,
            hostName: user?.username || guestName || "Chủ phòng",
            hostAvatar: user?.avatar || useAuthStore.getState().guestAvatar || (typeof window !== "undefined" ? localStorage.getItem("olympia_custom_avatar") : null) || undefined,
            title: title.trim(),
            topic: topic.trim() || "Tổng hợp",
            format,
            isPublic,
            questions: allFinalQuestions,
            cnvData: finalCnv,
          }),
        });
        const roomResult = await roomRes.json();
        if (roomResult.success && roomResult.roomId) {
          router.push(`/room/${roomResult.roomId}`);
          return;
        }
      }

      // Default: back to rooms list
      alert(editId ? "Đã cập nhật bộ câu hỏi thành công!" : "Đã lưu bộ câu hỏi thành công!");
      router.push("/rooms");
    } catch (err: any) {
      sound.playWrong();
      alert(err?.message || "Lỗi khi lưu bộ câu hỏi. Vui lòng thử lại!");
    } finally {
      setIsSubmitting(false);
    }
  };

  const piecesCount = cnvData.piecesCount || 5;

  return (
    <div className="min-h-screen bg-[#FDFBF7] flex flex-col antialiased">
      {/* ================= 1. CREATOR TOP BAR (STICKY TOP-0) ================= */}
      <header className="sticky top-0 z-30 bg-[#FFFDF9] border-b-2 border-black px-3 sm:px-4 py-2 sm:py-0 h-auto sm:h-14 flex items-center shadow-sm">
        <div className="max-w-7xl mx-auto w-full flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 sm:gap-3">
          {/* Back button & Title info */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 sm:flex-1">
            <Link
              href="/rooms"
              onClick={() => sound.playClick()}
              className="p-2 rounded-full bg-white text-black border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-slate-50 transition-all shrink-0"
              title="Quay lại danh sách bộ câu hỏi"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>

            <div className="min-w-0">
              <div className="flex items-center gap-2">
                {editId ? (
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border border-black bg-amber-300 text-amber-950 shrink-0">
                    ✏️ Đang sửa
                  </span>
                ) : (
                  <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border border-black bg-[#C7F284] shrink-0">
                    {format === "STANDARD" ? "⚡ Trắc nghiệm" : "🏆 Olympia"}
                  </span>
                )}
                <span className="text-xs font-bold text-slate-400 hidden sm:inline">•</span>
                <span className="text-xs font-bold text-slate-500 hidden sm:inline truncate">
                  {format === "STANDARD"
                    ? `${standardQuestions.length} câu hỏi`
                    : `${khoiDongQuestions.length + 4 + tangTocQuestions.length + veDichQuestions.length} câu hỏi 4 vòng`}
                </span>
              </div>
              <h1 className="text-sm sm:text-base font-black text-slate-900 tracking-tight truncate">
                {title.trim() ? title : (editId ? "Chỉnh Sửa Bộ Câu Hỏi" : "Tạo Bộ Câu Hỏi Mới")}
              </h1>
            </div>
          </div>

          {/* Action Buttons: AI generator, Settings toggle, Save options */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0 w-full sm:w-auto justify-end sm:justify-end flex-wrap">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowAIModal(true);
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#183A37] text-white font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <Bot className="w-3.5 h-3.5 text-[#FFB74D]" />
              <span className="hidden md:inline">Sinh đề bằng AI</span>
            </button>

            <button
              type="button"
              onClick={() => setShowInfoSettings(!showInfoSettings)}
              className={cn(
                "p-1.5 rounded-full border-2 border-black text-xs font-bold transition-all shadow-[2px_2px_0px_#000]",
                showInfoSettings ? "bg-[#FFD54F] text-black" : "bg-white text-slate-700"
              )}
              title="Cài đặt thông tin bộ câu hỏi"
            >
              <Sliders className="w-4 h-4" />
            </button>

            {!user && (
              <button
                type="button"
                onClick={() => openAuthModal("LOGIN")}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-200 hover:bg-amber-300 border-2 border-black text-amber-950 font-black text-xs shadow-[2px_2px_0px_#000] active:translate-y-0.5 transition-all"
                title="Đăng nhập để lưu bộ đề vào hệ thống"
              >
                <Lock className="w-3.5 h-3.5 text-amber-800" />
                <span className="hidden sm:inline lg:hidden">Đăng nhập</span>
              </button>
            )}

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSaveQuiz(false)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-slate-50 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle className="w-3.5 h-3.5 text-emerald-600" />
              )}
              <span className="hidden sm:inline">{editId ? "Lưu thay đổi" : "Lưu bộ câu hỏi"}</span>
              <span className="sm:hidden">{editId ? "Cập nhật" : "Lưu"}</span>
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => handleSaveQuiz(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-[#bde672] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all disabled:opacity-50"
            >
              <Play className="w-3.5 h-3.5 fill-black" />
              <span className="hidden sm:inline">{editId ? "Lưu & Vào thi" : "Bắt đầu thi đấu"}</span>
              <span className="sm:hidden">{editId ? "Vào thi" : "Thi đấu"}</span>
            </button>
          </div>
        </div>
      </header>

      {/* ================= 2. QUIZ METADATA BAR (Collapsible Settings) ================= */}
      {showInfoSettings && (
        <div className="bg-[#FFFDF9] border-b-2 border-black px-4 py-3.5 animate-in fade-in slide-in-from-top-2 duration-150">
          <div className="max-w-7xl mx-auto flex flex-col gap-3">
            {/* Format Switcher */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-2.5">
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-700 uppercase">Thể thức:</span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setFormat("STANDARD");
                    }}
                    className={cn(
                      "px-3.5 py-1.5 rounded-full text-xs font-black border-2 border-black transition-all flex items-center gap-1.5",
                      format === "STANDARD"
                        ? "bg-[#FF8E8E] text-black shadow-[2px_2px_0px_#000]"
                        : "bg-white text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    ⚡ Trắc nghiệm chuẩn Quiz.com
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playClick();
                      setFormat("OLYMPIA");
                    }}
                    className={cn(
                      "px-3.5 py-1.5 rounded-full text-xs font-black border-2 border-black transition-all flex items-center gap-1.5",
                      format === "OLYMPIA"
                        ? "bg-[#FFB74D] text-black shadow-[2px_2px_0px_#000]"
                        : "bg-white text-slate-600 hover:bg-slate-50"
                    )}
                  >
                    🏆 Đường Lên Đỉnh Olympia (4 Vòng)
                  </button>
                </div>
              </div>

              {/* Privacy toggle */}
              <div className="flex items-center gap-2">
                <span className="text-xs font-black text-slate-700 uppercase">Quyền riêng tư:</span>
                <button
                  type="button"
                  onClick={() => setIsPublic(!isPublic)}
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-black border-2 border-black transition-all flex items-center gap-1.5",
                    isPublic
                      ? "bg-slate-100 text-slate-800"
                      : "bg-[#FFA39E] text-black shadow-[2px_2px_0px_#000]"
                  )}
                >
                  {isPublic ? (
                    <>
                      <Globe className="w-3 h-3" /> Công khai
                    </>
                  ) : (
                    <>
                      <Lock className="w-3 h-3" /> Riêng tư {!user && "(Cần đăng nhập)"}
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Inputs: Title, Topic, Difficulty, Time */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div>
                <label className="text-[11px] font-black uppercase text-slate-600 mb-1 block">
                  Tiêu đề bộ câu hỏi:
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Đấu trường Tri Thức 2026..."
                  className="w-full px-3 py-1.5 rounded-xl bg-white border-2 border-black text-xs font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              <div>
                <label className="text-[11px] font-black uppercase text-slate-600 mb-1 block">
                  Chủ đề / Lĩnh vực:
                </label>
                <input
                  type="text"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                  placeholder="VD: Lịch sử, Khoa học, Địa lý..."
                  className="w-full px-3 py-1.5 rounded-xl bg-white border-2 border-black text-xs font-black text-slate-900 focus:outline-none focus:ring-2 focus:ring-amber-400"
                />
              </div>

              <div>
                <label className="text-[11px] font-black uppercase text-slate-600 mb-1 block">
                  Độ khó:
                </label>
                <select
                  value={difficulty}
                  onChange={(e: any) => setDifficulty(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-xl bg-white border-2 border-black text-xs font-black text-slate-900 focus:outline-none"
                >
                  <option value="Dễ">Dễ</option>
                  <option value="Trung bình">Trung bình</option>
                  <option value="Khó">Khó</option>
                  <option value="Chuyên sâu">Chuyên sâu</option>
                </select>
              </div>

              <div>
                <label className="text-[11px] font-black uppercase text-slate-600 mb-1 block">
                  Thời gian mặc định / câu:
                </label>
                <select
                  value={timePerQuestion}
                  onChange={(e) => setTimePerQuestion(Number(e.target.value))}
                  className="w-full px-3 py-1.5 rounded-xl bg-white border-2 border-black text-xs font-black text-slate-900 focus:outline-none"
                >
                  <option value={10}>10 giây</option>
                  <option value={15}>15 giây</option>
                  <option value={20}>20 giây</option>
                  <option value={25}>25 giây</option>
                  <option value={30}>30 giây</option>
                  <option value={45}>45 giây</option>
                  <option value={60}>60 giây</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 3. STICKY QUESTION SWITCHER & NAVIGATION BAR (STICKY TOP-14) ================= */}
      {/* This entire section sticks right under the header at top-14 so users can switch questions instantly at any scroll position! */}
      <div className="sticky top-14 z-20 bg-[#FFFDF9]/95 backdrop-blur-md border-b-2 border-black shadow-sm flex flex-col">
        {/* Olympia Round Selector Tabs (If format === OLYMPIA) */}
        {format === "OLYMPIA" && (
          <div className="bg-[#FFF8E7] border-b border-black/20 px-4 py-2">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 overflow-x-auto pb-0.5">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-black text-amber-900 uppercase whitespace-nowrap">
                  Vòng thi:
                </span>

                {/* 1. KHOI DONG */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveOlympiaRound("KHOI_DONG");
                  }}
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-black border-2 border-black transition-all flex items-center gap-1.5 whitespace-nowrap",
                    activeOlympiaRound === "KHOI_DONG"
                      ? "bg-[#C7F284] text-black shadow-[2px_2px_0px_#000]"
                      : "bg-white text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <Zap className="w-3.5 h-3.5 text-amber-600" />
                  <span>1. Khởi Động</span>
                  <span className="w-4 h-4 rounded-full bg-black text-white text-[10px] flex items-center justify-center font-bold">
                    {khoiDongQuestions.length}
                  </span>
                </button>

                {/* 2. VUOT CNV */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveOlympiaRound("VUOT_CNV");
                  }}
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-black border-2 border-black transition-all flex items-center gap-1.5 whitespace-nowrap",
                    activeOlympiaRound === "VUOT_CNV"
                      ? "bg-[#FFA39E] text-black shadow-[2px_2px_0px_#000]"
                      : "bg-white text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <Puzzle className="w-3.5 h-3.5 text-rose-600" />
                  <span>2. Vượt Chướng Ngại Vật</span>
                  <span className="px-1.5 py-0.2 rounded-full bg-black text-white text-[10px] font-bold">
                    1 Ảnh • {piecesCount} Mảnh
                  </span>
                </button>

                {/* 3. TANG TOC */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveOlympiaRound("TANG_TOC");
                  }}
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-black border-2 border-black transition-all flex items-center gap-1.5 whitespace-nowrap",
                    activeOlympiaRound === "TANG_TOC"
                      ? "bg-[#80D8FF] text-black shadow-[2px_2px_0px_#000]"
                      : "bg-white text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <Flame className="w-3.5 h-3.5 text-blue-600" />
                  <span>3. Tăng Tốc</span>
                  <span className="w-4 h-4 rounded-full bg-black text-white text-[10px] flex items-center justify-center font-bold">
                    {tangTocQuestions.length}
                  </span>
                </button>

                {/* 4. VE DICH */}
                <button
                  type="button"
                  onClick={() => {
                    sound.playClick();
                    setActiveOlympiaRound("VE_DICH");
                  }}
                  className={cn(
                    "px-3 py-1 rounded-full text-xs font-black border-2 border-black transition-all flex items-center gap-1.5 whitespace-nowrap",
                    activeOlympiaRound === "VE_DICH"
                      ? "bg-[#FFD54F] text-black shadow-[2px_2px_0px_#000]"
                      : "bg-white text-slate-700 hover:bg-slate-50"
                  )}
                >
                  <Target className="w-3.5 h-3.5 text-amber-700" />
                  <span>4. Về Đích</span>
                  <span className="w-4 h-4 rounded-full bg-black text-white text-[10px] flex items-center justify-center font-bold">
                    {veDichQuestions.length}
                  </span>
                </button>
              </div>

              <div className="text-[11px] font-bold text-slate-500 whitespace-nowrap hidden lg:block">
                {activeOlympiaRound === "KHOI_DONG" && "15–25s/câu theo dạng • 10 điểm"}
                {activeOlympiaRound === "VUOT_CNV" && "1 bức tranh to bị che 5-10 mảnh mở dần"}
                {activeOlympiaRound === "TANG_TOC" && "4 câu: 10s - 20s - 30s - 40s"}
                {activeOlympiaRound === "VE_DICH" && "Gói câu hỏi 20đ & 30đ"}
              </div>
            </div>
          </div>
        )}

        {/* Horizontal Question Strip (Filmstrip kéo ngang câu hỏi) */}
        {!(format === "OLYMPIA" && activeOlympiaRound === "VUOT_CNV") ? (
          <div className="py-2 px-4">
            <div className="max-w-7xl mx-auto flex items-center gap-2">
              {/* Scroll left button */}
              <button
                type="button"
                onClick={() => scrollSlide("left")}
                className="p-1 rounded-full bg-white text-black border-2 border-black shadow-[1px_1px_0px_#000] hover:bg-slate-100 shrink-0 z-10"
                title="Cuộn sang trái"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>

              {/* Scrollable Question Thumbnails */}
              <div
                ref={sliderRef}
                className="flex items-center gap-2.5 overflow-x-auto py-1 px-1 scroll-smooth no-scrollbar flex-1"
              >
                {currentQuestions.map((q, idx) => {
                  const isActive = idx === activeIdx;
                  const typeLabel =
                    q.type === "MULTIPLE"
                      ? "Nhiều đáp án"
                      : q.type === "TYPE_ANSWER"
                      ? "Gõ từ"
                      : q.type === "REORDER"
                      ? "Sắp xếp"
                      : q.type === "RANGE"
                      ? "Khoảng số"
                      : "Chọn 1";

                  const questionNumberLabel =
                    format === "OLYMPIA"
                      ? activeOlympiaRound === "KHOI_DONG"
                        ? `KĐ ${idx + 1}`
                        : activeOlympiaRound === "TANG_TOC"
                        ? `TT ${idx + 1}`
                        : `VĐ ${idx + 1}`
                      : `Câu ${idx + 1}`;

                  return (
                    <div
                      key={q.id || idx}
                      draggable
                      onDragStart={(e) => {
                        setDraggedQuestionIdx(idx);
                        e.dataTransfer.setData("text/plain", idx.toString());
                        e.dataTransfer.effectAllowed = "move";
                      }}
                      onDragOver={(e) => {
                        e.preventDefault();
                        e.dataTransfer.dropEffect = "move";
                      }}
                      onDrop={(e) => {
                        e.preventDefault();
                        if (draggedQuestionIdx === null || draggedQuestionIdx === idx) return;
                        handleReorderQuestions(draggedQuestionIdx, idx);
                        setDraggedQuestionIdx(null);
                      }}
                      onDragEnd={() => setDraggedQuestionIdx(null)}
                      onClick={() => {
                        sound.playClick();
                        setActiveIdx(idx);
                      }}
                      className={cn(
                        "w-44 sm:w-48 h-20 rounded-xl border-2 border-black p-2 flex flex-col justify-between shrink-0 cursor-grab active:cursor-grabbing transition-all relative group select-none",
                        isActive
                          ? "bg-[#FFD54F] shadow-[2px_3px_0px_#000] scale-[1.02] ring-2 ring-black"
                          : "bg-white hover:bg-slate-50 shadow-[1px_2px_0px_#000]",
                        draggedQuestionIdx === idx && "opacity-40 border-dashed scale-95"
                      )}
                      title="Kéo thả để sắp xếp lại thứ tự câu hỏi"
                    >
                      {/* Top Row: Question number & type badge */}
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-black uppercase text-black bg-white/90 px-1.5 py-0.5 rounded border border-black/30">
                          {questionNumberLabel}
                        </span>

                        <span className="text-[9px] font-bold text-slate-700 bg-black/5 px-1 py-0.5 rounded truncate max-w-[70px]">
                          {typeLabel}
                        </span>

                        {/* Quick duplicate & delete icons on hover */}
                        <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDuplicateQuestion(idx);
                            }}
                            className="p-0.5 text-slate-700 hover:text-black rounded"
                            title="Nhân bản câu hỏi"
                          >
                            <Copy className="w-3 h-3" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteQuestion(idx);
                            }}
                            className="p-0.5 text-slate-700 hover:text-rose-600 rounded"
                            title="Xóa câu hỏi"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        </div>
                      </div>

                      {/* Middle: Prompt preview */}
                      <p className="text-[11px] font-bold text-slate-800 line-clamp-1 leading-tight">
                        {q.prompt || "Nhập nội dung câu hỏi..."}
                      </p>

                      {/* Bottom: Time, points & media indicators */}
                      <div className="flex items-center justify-between text-[10px] font-mono font-bold text-slate-500">
                        <span>{q.timeLimit || timePerQuestion}s</span>
                        <div className="flex items-center gap-1">
                          {q.mediaType === "IMAGE" && <ImageIcon className="w-3 h-3 text-sky-600" />}
                          {q.mediaType === "YOUTUBE" && <VideoIcon className="w-3 h-3 text-rose-600" />}
                          <span>{q.points || 1000}đ</span>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* "+ Thêm câu hỏi" button at the end of filmstrip */}
                <button
                  type="button"
                  onClick={() => handleAddNewQuestion("SINGLE")}
                  className="w-28 h-20 rounded-xl border-2 border-dashed border-black/60 bg-white/70 hover:bg-[#C7F284]/50 flex flex-col items-center justify-center gap-1 shrink-0 transition-all shadow-sm hover:scale-[1.02]"
                  title="Thêm câu hỏi mới"
                >
                  <div className="w-6 h-6 rounded-full bg-black text-white flex items-center justify-center">
                    <Plus className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-[11px] font-black text-black">+ Thêm câu</span>
                </button>
              </div>

              {/* Scroll right button */}
              <button
                type="button"
                onClick={() => scrollSlide("right")}
                className="p-1 rounded-full bg-white text-black border-2 border-black shadow-[1px_1px_0px_#000] hover:bg-slate-100 shrink-0 z-10"
                title="Cuộn sang phải"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ) : (
          /* When in VCNV: Quick anchor jump bar */
          <div className="py-2 px-4 bg-white/70">
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-black text-rose-700 uppercase">VCNV:</span>
                <span className="font-bold text-slate-600">
                  1 Bức tranh lớn bí mật • {piecesCount} Mảnh ghép che phủ
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-500">
                  Từ khóa: <strong className="text-black">{cnvData.mainKeyword || "(Chưa đặt)"}</strong>
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ================= 4. MAIN EDITOR CANVAS ================= */}
      <main className="flex-1 py-6 px-4">
        <div className="max-w-5xl mx-auto flex flex-col gap-6">
          {/* ================= SPECIAL: VƯỢT CHƯỚNG NGẠI VẬT (1 ẢNH TO + 5-10 MẢNH CHE) ================= */}
          {format === "OLYMPIA" && activeOlympiaRound === "VUOT_CNV" ? (
            <div className="flex flex-col gap-6">
              {/* Header Box: CNV Main Keyword */}
              <div className="bg-[#FFA39E]/30 p-5 rounded-3xl border-2 border-black shadow-[3px_4px_0px_#000] flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Puzzle className="w-5 h-5 text-rose-600" />
                    <h2 className="text-base font-black text-slate-900 uppercase">
                      Cấu Hình Vòng Vượt Chướng Ngại Vật (VCNV)
                    </h2>
                  </div>
                  <span className="text-xs font-bold text-slate-500">
                    4 câu hỏi hàng ngang + 1 bức tranh chướng ngại vật mở dần
                  </span>
                </div>

                {/* Main CNV Keyword input */}
                <div className="bg-white p-4 rounded-2xl border-2 border-black flex flex-col gap-2">
                  <label className="text-xs font-black text-slate-800 uppercase flex items-center justify-between">
                    <span>Từ Khóa Chướng Ngại Vật (Chính):</span>
                    <span className="text-[11px] font-bold text-rose-600">
                      {cnvData.mainKeyword.replace(/\s+/g, "").length} chữ cái
                    </span>
                  </label>
                  <input
                    type="text"
                    value={cnvData.mainKeyword}
                    onChange={(e) =>
                      setCnvData((prev) => ({ ...prev, mainKeyword: e.target.value.toUpperCase() }))
                    }
                    placeholder="VD: TRÍ TUỆ NHÂN TẠO..."
                    className="px-4 py-2 rounded-xl bg-slate-50 border-2 border-black text-sm font-black text-slate-900 tracking-wider uppercase focus:outline-none focus:ring-2 focus:ring-rose-400"
                  />
                  <p className="text-[11px] text-slate-500">
                    Thí sinh bấm chuông giải đúng từ khóa này sẽ nhận từ 60 đến 80 điểm và kết thúc vòng thi.
                  </p>
                </div>
              </div>

              {/* BỨC TRANH CHƯỚNG NGẠI VẬT (1 ẢNH TO + 5 ĐẾN 10 MẢNH CHE) */}
              <div className="bg-white p-6 rounded-3xl border-2 border-black shadow-[4px_5px_0px_#000] flex flex-col gap-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b-2 border-black pb-4">
                  <div>
                    <h3 className="text-sm font-black text-slate-900 uppercase flex items-center gap-2">
                      <ImageIcon className="w-4 h-4 text-sky-600" />
                      1 Bức Tranh Lớn Chướng Ngại Vật (Bị che 5 - 10 phần mở dần)
                    </h3>
                    <p className="text-xs text-slate-500 font-medium">
                      Chuẩn Đường lên đỉnh Olympia: Bức ảnh ẩn duy nhất được che bởi các mảnh ghép tương ứng hàng ngang & trung tâm.
                    </p>
                  </div>

                  {/* Piece count selector (5 to 10 pieces) */}
                  <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-2xl border border-slate-300">
                    <span className="text-[11px] font-black text-slate-700 px-2 uppercase">Số mảnh che:</span>
                    {[5, 6, 8, 9, 10].map((num) => (
                      <button
                        key={num}
                        type="button"
                        onClick={() => handlePiecesCountChange(num)}
                        className={cn(
                          "px-2.5 py-1 rounded-xl text-xs font-black transition-all",
                          piecesCount === num
                            ? "bg-black text-[#C7F284] shadow-sm"
                            : "bg-white text-slate-700 hover:bg-slate-200"
                        )}
                        title={num === 5 ? "5 Mảnh (Chuẩn Olympia: 4 góc + Trung tâm)" : `${num} Mảnh ghép lưới`}
                      >
                        {num} mảnh {num === 5 && "⭐"}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Master Image URL Input & File Upload */}
                <div className="flex flex-col gap-2">
                  <label className="text-xs font-black uppercase text-slate-700">
                    Bức ảnh chướng ngại vật (Dán link URL hoặc Tải từ máy tính):
                  </label>
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                    <input
                      type="url"
                      value={cnvData.imageUrl || cnvData.imagePieces?.[0] || ""}
                      onChange={(e) => {
                        const url = e.target.value;
                        setCnvData((prev) => ({
                          ...prev,
                          imageUrl: url,
                          imagePieces: Array(piecesCount).fill(url),
                        }));
                      }}
                      placeholder="Dán link ảnh https://... hoặc chọn tải ảnh bên cạnh"
                      className="flex-1 px-4 py-2.5 rounded-xl bg-slate-50 border-2 border-black text-xs font-medium text-slate-900 focus:outline-none"
                    />

                    <label className="cursor-pointer px-4 py-2.5 rounded-xl bg-black text-[#C7F284] hover:bg-slate-800 font-black text-xs flex items-center justify-center gap-1.5 shrink-0 transition-all shadow-[2px_2px_0px_#000] active:translate-y-0.5">
                      <Upload className="w-3.5 h-3.5" />
                      <span>Tải ảnh từ máy</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) {
                            handleImageFileUpload(file, (dataUrl) => {
                              setCnvData((prev) => ({
                                ...prev,
                                imageUrl: dataUrl,
                                imagePieces: Array(piecesCount).fill(dataUrl),
                              }));
                            });
                          }
                        }}
                      />
                    </label>
                  </div>

                  {/* Presets */}
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-500 pt-1">
                    <span>Chọn ảnh mẫu:</span>
                    {CNV_SAMPLE_IMAGES.map((sample) => (
                      <button
                        key={sample.label}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          setCnvData((prev) => ({
                            ...prev,
                            imageUrl: sample.url,
                            imagePieces: Array(piecesCount).fill(sample.url),
                          }));
                        }}
                        className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-800 hover:bg-slate-100 font-semibold"
                      >
                        {sample.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Interactive Visual Overlay Preview */}
                <div className="flex flex-col gap-2 pt-2 border-t border-slate-200">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase text-slate-700 flex items-center gap-1">
                      <Eye className="w-3.5 h-3.5 text-amber-600" /> Xem trước trực quan hiệu ứng mở mảnh ghép:
                    </span>
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => toggleAllPieces(true)}
                        className="text-sky-600 hover:underline"
                      >
                        Thử mở tất cả
                      </button>
                      <span>•</span>
                      <button
                        type="button"
                        onClick={() => toggleAllPieces(false)}
                        className="text-slate-500 hover:underline"
                      >
                        Che lại tất cả
                      </button>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-500">
                    💡 Click trực tiếp vào từng ô mảnh ghép bên dưới để thử nghiệm cảm giác lật mở lộ ảnh từng phần!
                  </p>

                  {/* Puzzle Canvas Container */}
                  <div className="relative aspect-[16/10] sm:aspect-video w-full rounded-2xl overflow-hidden border-2 border-black shadow-inner bg-slate-950 select-none">
                    {/* The 1 Master Big Picture */}
                    {cnvData.imageUrl && (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={cnvData.imageUrl}
                        alt="Bức tranh chướng ngại vật"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (target.src !== FALLBACK_IMAGE_URL) {
                            target.src = FALLBACK_IMAGE_URL;
                          }
                        }}
                        className="absolute inset-0 w-full h-full object-cover transition-all duration-700"
                      />
                    )}

                    {/* Overlay: 5 Pieces Classic Olympia Layout (4 corners + 1 center) */}
                    {piecesCount === 5 ? (
                      <div className="absolute inset-0 z-10 pointer-events-auto">
                        {/* Top-Left: Piece 0 (Hàng 1) */}
                        <div className="absolute top-0 left-0 w-1/2 h-1/2 p-1">
                          <div
                            onClick={() => toggleTestPiece(0)}
                            className={cn(
                              "w-full h-full rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-500 shadow-md",
                              cnvData.revealedPieces[0]
                                ? "opacity-0 pointer-events-none scale-95"
                                : "bg-slate-900/90 hover:bg-slate-900/95 border-2 border-amber-400/80 text-white backdrop-blur-sm"
                            )}
                            title="Click để lật mở / che mảnh #1"
                          >
                            <HelpCircle className="w-6 h-6 text-amber-400 mb-1" />
                            <span className="text-xs font-black text-amber-300">#1 (Hàng 1)</span>
                          </div>
                        </div>

                        {/* Top-Right: Piece 1 (Hàng 2) */}
                        <div className="absolute top-0 right-0 w-1/2 h-1/2 p-1">
                          <div
                            onClick={() => toggleTestPiece(1)}
                            className={cn(
                              "w-full h-full rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-500 shadow-md",
                              cnvData.revealedPieces[1]
                                ? "opacity-0 pointer-events-none scale-95"
                                : "bg-slate-900/90 hover:bg-slate-900/95 border-2 border-amber-400/80 text-white backdrop-blur-sm"
                            )}
                            title="Click để lật mở / che mảnh #2"
                          >
                            <HelpCircle className="w-6 h-6 text-amber-400 mb-1" />
                            <span className="text-xs font-black text-amber-300">#2 (Hàng 2)</span>
                          </div>
                        </div>

                        {/* Bottom-Left: Piece 2 (Hàng 3) */}
                        <div className="absolute bottom-0 left-0 w-1/2 h-1/2 p-1">
                          <div
                            onClick={() => toggleTestPiece(2)}
                            className={cn(
                              "w-full h-full rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-500 shadow-md",
                              cnvData.revealedPieces[2]
                                ? "opacity-0 pointer-events-none scale-95"
                                : "bg-slate-900/90 hover:bg-slate-900/95 border-2 border-amber-400/80 text-white backdrop-blur-sm"
                            )}
                            title="Click để lật mở / che mảnh #3"
                          >
                            <HelpCircle className="w-6 h-6 text-amber-400 mb-1" />
                            <span className="text-xs font-black text-amber-300">#3 (Hàng 3)</span>
                          </div>
                        </div>

                        {/* Bottom-Right: Piece 3 (Hàng 4) */}
                        <div className="absolute bottom-0 right-0 w-1/2 h-1/2 p-1">
                          <div
                            onClick={() => toggleTestPiece(3)}
                            className={cn(
                              "w-full h-full rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-500 shadow-md",
                              cnvData.revealedPieces[3]
                                ? "opacity-0 pointer-events-none scale-95"
                                : "bg-slate-900/90 hover:bg-slate-900/95 border-2 border-amber-400/80 text-white backdrop-blur-sm"
                            )}
                            title="Click để lật mở / che mảnh #4"
                          >
                            <HelpCircle className="w-6 h-6 text-amber-400 mb-1" />
                            <span className="text-xs font-black text-amber-300">#4 (Hàng 4)</span>
                          </div>
                        </div>

                        {/* Center Piece: Piece 4 (Trung Tâm) */}
                        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1/3 h-1/3 z-20 p-1">
                          <div
                            onClick={() => toggleTestPiece(4)}
                            className={cn(
                              "w-full h-full rounded-2xl flex flex-col items-center justify-center cursor-pointer transition-all duration-500 shadow-2xl",
                              cnvData.revealedPieces[4]
                                ? "opacity-0 pointer-events-none scale-95"
                                : "bg-amber-500/95 hover:bg-amber-500 border-2 border-white text-black font-black"
                            )}
                            title="Click để lật mở / che Mảnh Trung Tâm"
                          >
                            <Key className="w-6 h-6 mb-0.5 text-black animate-pulse" />
                            <span className="text-[11px] uppercase font-black tracking-wider text-black">
                              Trung Tâm
                            </span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* 6, 8, 9, 10 Pieces Grid Overlay */
                      <div
                        className={cn(
                          "absolute inset-0 z-10 grid gap-1 p-1 pointer-events-auto",
                          piecesCount === 6
                            ? "grid-cols-3 grid-rows-2"
                            : piecesCount === 8
                            ? "grid-cols-4 grid-rows-2"
                            : piecesCount === 9
                            ? "grid-cols-3 grid-rows-3"
                            : piecesCount === 10
                            ? "grid-cols-5 grid-rows-2"
                            : "grid-cols-3 grid-rows-2"
                        )}
                      >
                        {Array.from({ length: piecesCount }).map((_, idx) => {
                          const isRevealed = cnvData.revealedPieces[idx];
                          return (
                            <div
                              key={idx}
                              onClick={() => toggleTestPiece(idx)}
                              className={cn(
                                "w-full h-full rounded-xl flex flex-col items-center justify-center cursor-pointer transition-all duration-500 shadow-md",
                                isRevealed
                                  ? "opacity-0 pointer-events-none scale-95"
                                  : "bg-slate-900/90 hover:bg-slate-900/95 border border-amber-400/70 text-white backdrop-blur-sm"
                              )}
                              title={`Click để mở / che mảnh #${idx + 1}`}
                            >
                              <span className="text-xs font-black text-amber-300">#{idx + 1}</span>
                              {idx < cnvData.rows.length && (
                                <span className="text-[10px] font-bold text-slate-300">Hàng {idx + 1}</span>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 4 Rows Configuration */}
              <div className="flex flex-col gap-4">
                <h3 className="text-xs font-black text-slate-700 uppercase tracking-wider">
                  4 Câu hỏi hàng ngang (Gợi ý lật mở chướng ngại vật):
                </h3>

                {cnvData.rows.map((row, rIdx) => {
                  const letterCount = row.answer.replace(/\s+/g, "").length;
                  return (
                    <div
                      key={row.rowNumber}
                      className="bg-white p-5 rounded-3xl border-2 border-black shadow-[3px_3px_0px_#000] flex flex-col gap-3"
                    >
                      <div className="flex items-center justify-between">
                        <span className="px-3 py-1 rounded-full bg-[#FFD54F] border-2 border-black text-xs font-black">
                          Hàng ngang số {row.rowNumber} (Mở mảnh #{row.rowNumber})
                        </span>
                        <span className="text-xs font-mono font-bold text-slate-500">
                          {letterCount} chữ cái • 10 điểm
                        </span>
                      </div>

                      {/* Question prompt */}
                      <div>
                        <label className="text-[11px] font-black uppercase text-slate-600 mb-1 block">
                          Câu hỏi gợi ý hàng ngang {row.rowNumber}:
                        </label>
                        <input
                          type="text"
                          value={row.question}
                          onChange={(e) => updateCnvRow(rIdx, "question", e.target.value)}
                          placeholder={`VD: Câu hỏi hàng ngang số ${row.rowNumber}...`}
                          className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border-2 border-black text-xs font-bold text-slate-900 focus:outline-none"
                        />
                      </div>

                      {/* Answer row */}
                      <div>
                        <label className="text-[11px] font-black uppercase text-slate-600 mb-1 block">
                          Đáp án hàng ngang (Chữ in hoa):
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={row.answer}
                            onChange={(e) => updateCnvRow(rIdx, "answer", e.target.value.toUpperCase())}
                            placeholder="VD: ALAN TURING..."
                            className="flex-1 px-3.5 py-2 rounded-xl bg-slate-50 border-2 border-black text-xs font-black text-slate-900 tracking-wider uppercase focus:outline-none"
                          />
                          <div className="px-3 py-2 rounded-xl bg-slate-100 border border-slate-300 text-xs font-bold font-mono text-slate-700">
                            {letterCount} ký tự
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : activeQuestion ? (
            /* ================= REGULAR ACTIVE QUESTION CANVAS ================= */
            <div className="bg-white rounded-3xl border-2 border-black shadow-[4px_5px_0px_#000] p-6 flex flex-col gap-6">
              {/* Question Canvas Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-black pb-4">
                {/* Question index tag */}
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-xl bg-black text-white font-black text-xs flex items-center justify-center">
                    {activeIdx + 1}
                  </span>
                  <div>
                    <h3 className="text-xs font-black uppercase text-slate-900 tracking-wider">
                      Câu {activeIdx + 1} / {currentQuestions.length}
                    </h3>
                    <p className="text-[11px] text-slate-500 font-medium">
                      Chỉnh sửa nội dung câu hỏi hiện tại trên màn hình
                    </p>
                  </div>
                </div>

                {/* Question Type, Timer, Points Selector */}
                <div className="flex flex-wrap items-center gap-2">
                  {/* Type Selector */}
                  <select
                    value={activeQuestion.type || "SINGLE"}
                    onChange={(e) => {
                      sound.playClick();
                      const nextType = e.target.value as QuestionType;
                      const patch: Partial<Question> = { type: nextType };
                      if (format === "OLYMPIA" && activeOlympiaRound === "KHOI_DONG") {
                        patch.timeLimit = getKhoiDongTimeConfig(nextType).mainTime;
                      }
                      if (nextType === "MULTIPLE") {
                        if (!activeQuestion.options || activeQuestion.options.length < 2) {
                          patch.options = ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"];
                        }
                        if (!activeQuestion.correctAnswers || activeQuestion.correctAnswers.length === 0) {
                          patch.correctAnswers = [activeQuestion.correctAnswer || (patch.options || activeQuestion.options)?.[0] || "Đáp án A"];
                        }
                      } else if (nextType === "REORDER") {
                        if (!activeQuestion.correctOrder || activeQuestion.correctOrder.length === 0) {
                          const baseItems =
                            activeQuestion.options && activeQuestion.options.length >= 2
                              ? activeQuestion.options
                              : ["Mục 1", "Mục 2", "Mục 3", "Mục 4"];
                          patch.correctOrder = [...baseItems];
                          patch.options = [...baseItems];
                          patch.correctAnswer = baseItems.join(" ➔ ");
                        }
                      } else if (nextType === "RANGE") {
                        if (activeQuestion.rangeMin === undefined) patch.rangeMin = 1900;
                        if (activeQuestion.rangeMax === undefined) patch.rangeMax = 2000;
                        if (activeQuestion.rangeCorrect === undefined) {
                          patch.rangeCorrect = 1954;
                          patch.correctAnswer = "1954";
                        }
                        if (activeQuestion.rangeTolerance === undefined) patch.rangeTolerance = 2;
                      } else if (nextType === "TYPE_ANSWER") {
                        if (!activeQuestion.acceptedAnswers || activeQuestion.acceptedAnswers.length === 0) {
                          patch.acceptedAnswers = activeQuestion.correctAnswer ? [activeQuestion.correctAnswer] : [];
                        }
                      } else if (nextType === "SINGLE") {
                        if (!activeQuestion.options || activeQuestion.options.length < 2) {
                          patch.options = ["Đáp án A", "Đáp án B", "Đáp án C", "Đáp án D"];
                        }
                      }
                      updateActiveQuestion(patch);
                    }}
                    className="px-3 py-1.5 rounded-xl bg-white border-2 border-black text-xs font-black text-slate-900 focus:outline-none shadow-[1px_2px_0px_#000]"
                  >
                    <option value="SINGLE">🔵 Trắc nghiệm 1 đáp án</option>
                    <option value="MULTIPLE">🟣 Chọn nhiều đáp án</option>
                    <option value="TYPE_ANSWER">🟢 Điền từ / Cụm từ</option>
                    <option value="REORDER">🟠 Sắp xếp thứ tự</option>
                    <option value="RANGE">🟡 Khoảng số / Năm</option>
                  </select>

                  {/* Timer Selector */}
                  <div className="flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-300 text-xs font-bold">
                    <Clock className="w-3.5 h-3.5 text-slate-500" />
                    <select
                      value={activeQuestion.timeLimit || timePerQuestion}
                      onChange={(e) => updateActiveQuestion({ timeLimit: Number(e.target.value) })}
                      className="bg-transparent font-black text-slate-900 focus:outline-none"
                    >
                      <option value={5}>5s</option>
                      <option value={10}>10s</option>
                      <option value={15}>15s</option>
                      <option value={20}>20s</option>
                      <option value={25}>25s</option>
                      <option value={30}>30s</option>
                      <option value={45}>45s</option>
                      <option value={60}>60s</option>
                    </select>
                  </div>

                  {/* Points Selector */}
                  <div className="flex items-center gap-1 bg-slate-50 px-2.5 py-1 rounded-xl border border-slate-300 text-xs font-bold">
                    <Award className="w-3.5 h-3.5 text-amber-500" />
                    <select
                      value={activeQuestion.points || 1000}
                      onChange={(e) => updateActiveQuestion({ points: Number(e.target.value) })}
                      className="bg-transparent font-black text-slate-900 focus:outline-none"
                    >
                      <option value={10}>10đ</option>
                      <option value={20}>20đ</option>
                      <option value={30}>30đ</option>
                      <option value={40}>40đ</option>
                      <option value={1000}>1000đ</option>
                      <option value={1500}>1500đ</option>
                      <option value={2000}>2000đ</option>
                    </select>
                  </div>

                  {/* Duplicate & Delete button */}
                  <button
                    type="button"
                    onClick={() => handleDuplicateQuestion(activeIdx)}
                    className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-black transition-colors"
                    title="Nhân bản câu hỏi này"
                  >
                    <Copy className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteQuestion(activeIdx)}
                    className="p-1.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-colors"
                    title="Xóa câu hỏi này"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Prompt Textarea */}
              <div className="flex flex-col gap-2">
                <label className="text-xs font-black uppercase text-slate-700 tracking-wider flex items-center justify-between">
                  <span>Nội dung câu hỏi:</span>
                  <span className="text-[11px] font-bold text-slate-400">
                    Hỗ trợ gõ tiếng Việt, câu hỏi mở, câu hỏi đố...
                  </span>
                </label>
                <textarea
                  rows={3}
                  value={activeQuestion.prompt}
                  onChange={(e) => updateActiveQuestion({ prompt: e.target.value })}
                  placeholder="Nhập câu hỏi của bạn tại đây..."
                  className="w-full p-4 rounded-2xl border-2 border-black text-base font-black text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-amber-400 shadow-inner"
                />
              </div>

              {/* Media Options (Image or YouTube) */}
              <div className="p-4 rounded-2xl bg-slate-50 border-2 border-black/40 flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-sky-600" /> Đính kèm Media (Tùy chọn):
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => updateActiveQuestion({ mediaType: "NONE" })}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-xs font-bold border transition-all",
                        activeQuestion.mediaType === "NONE" || !activeQuestion.mediaType
                          ? "bg-black text-white border-black"
                          : "bg-white text-slate-600 border-slate-300"
                      )}
                    >
                      Không
                    </button>
                    <button
                      type="button"
                      onClick={() => updateActiveQuestion({ mediaType: "IMAGE" })}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-xs font-bold border transition-all flex items-center gap-1",
                        activeQuestion.mediaType === "IMAGE"
                          ? "bg-sky-500 text-white border-black"
                          : "bg-white text-slate-600 border-slate-300"
                      )}
                    >
                      <ImageIcon className="w-3 h-3" /> Hình ảnh
                    </button>
                    <button
                      type="button"
                      onClick={() => updateActiveQuestion({ mediaType: "YOUTUBE" })}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-xs font-bold border transition-all flex items-center gap-1",
                        activeQuestion.mediaType === "YOUTUBE"
                          ? "bg-rose-500 text-white border-black"
                          : "bg-white text-slate-600 border-slate-300"
                      )}
                    >
                      <VideoIcon className="w-3 h-3" /> Video YouTube
                    </button>
                  </div>
                </div>

                {/* If IMAGE */}
                {activeQuestion.mediaType === "IMAGE" && (
                  <div className="flex flex-col gap-2 pt-2 border-t border-slate-200">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                      <input
                        type="url"
                        value={activeQuestion.imageUrl || ""}
                        onChange={(e) => updateActiveQuestion({ imageUrl: e.target.value })}
                        placeholder="Dán đường dẫn ảnh https://... hoặc tải ảnh từ máy"
                        className="flex-1 px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-medium focus:outline-none"
                      />
                      <label className="cursor-pointer px-3 py-1.5 rounded-xl bg-sky-50 border border-sky-300 text-sky-800 hover:bg-sky-100 font-bold text-xs flex items-center justify-center gap-1.5 shrink-0 transition-all shadow-sm">
                        <Upload className="w-3.5 h-3.5" />
                        <span>Tải ảnh lên</span>
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              handleImageFileUpload(file, (dataUrl) => {
                                updateActiveQuestion({ imageUrl: dataUrl });
                              });
                            }
                          }}
                        />
                      </label>
                    </div>

                    {/* Image Effect Selector */}
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold text-slate-500">Hiệu ứng mở ảnh:</span>
                      <select
                        value={activeQuestion.imageEffect || "NONE"}
                        onChange={(e) => updateActiveQuestion({ imageEffect: e.target.value as ImageEffectType })}
                        className="min-w-0 flex-1 px-2 py-0.5 rounded-lg border border-slate-300 text-xs font-bold bg-white"
                      >
                        <option value="NONE">Rõ nét ngay từ đầu</option>
                        <option value="BLUR">Mờ dần (Blur Reveal - rõ dần theo thời gian)</option>
                        <option value="PIXEL">Pixelate (Vỡ hạt mở dần)</option>
                      </select>
                    </div>

                    {/* Sample images quick picks */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-500">
                      <span>Mẫu nhanh:</span>
                      {SAMPLE_IMAGES.map((sample) => (
                        <button
                          key={sample.label}
                          type="button"
                          onClick={() => updateActiveQuestion({ imageUrl: sample.url })}
                          className="px-2 py-0.5 rounded-md bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                        >
                          {sample.label}
                        </button>
                      ))}
                    </div>

                    {/* Preview */}
                    {activeQuestion.imageUrl && isValidImageUrl(activeQuestion.imageUrl) && (
                      <div className="w-full max-w-xs h-36 rounded-xl overflow-hidden border border-slate-300 relative bg-slate-200 mt-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={activeQuestion.imageUrl}
                          alt="Xem trước ảnh"
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (target.src !== FALLBACK_IMAGE_URL) {
                              target.src = FALLBACK_IMAGE_URL;
                            }
                          }}
                          className={cn(
                            "w-full h-full object-cover",
                            activeQuestion.imageEffect === "BLUR" && "blur-sm"
                          )}
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* If YOUTUBE */}
                {activeQuestion.mediaType === "YOUTUBE" && (
                  <div className="flex flex-col gap-2 pt-2 border-t border-slate-200">
                    {/* Auto search box for music & videos */}
                    <div className="p-2.5 rounded-xl bg-indigo-50/70 border border-indigo-200 flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[11px] font-black text-indigo-900">
                        <span className="flex items-center gap-1">
                          <Search className="w-3.5 h-3.5 text-indigo-600" /> Tự động lấy link YouTube theo tên bài hát / ca sĩ:
                        </span>
                        {activeQuestion.prompt && (
                          <button
                            type="button"
                            onClick={() => handleSearchYouTube(activeQuestion.prompt)}
                            disabled={isSearchingYt}
                            className="text-[10px] text-indigo-700 underline font-bold hover:text-indigo-900"
                          >
                            Lấy theo câu hỏi
                          </button>
                        )}
                      </div>
                      <div className="flex gap-1.5">
                        <input
                          type="text"
                          value={ytSearchQuery}
                          onChange={(e) => setYtSearchQuery(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              e.preventDefault();
                              handleSearchYouTube();
                            }
                          }}
                          placeholder="Nhập tên bài hát... (VD: Tiến quân ca, See Tình, Bohemian Rhapsody)"
                          className="flex-1 px-2.5 py-1 rounded-lg bg-white border border-indigo-200 text-xs font-bold text-slate-800 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => handleSearchYouTube()}
                          disabled={isSearchingYt}
                          className="px-3 py-1 bg-black text-[#C7F284] rounded-lg text-xs font-black border border-black hover:bg-slate-800 disabled:opacity-50 flex items-center gap-1 shrink-0"
                        >
                          {isSearchingYt ? (
                            <>
                              <Loader2 className="w-3 h-3 animate-spin" />
                              <span>Đang tìm...</span>
                            </>
                          ) : (
                            <>
                              <Search className="w-3 h-3" />
                              <span>Lấy link YouTube</span>
                            </>
                          )}
                        </button>
                      </div>
                      {ytSearchError && (
                        <div className="text-[11px] font-bold text-rose-600">
                          {ytSearchError}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-bold text-slate-600">Hoặc dán trực tiếp đường link YouTube:</span>
                      <input
                        type="url"
                        value={activeQuestion.youtubeUrl || ""}
                        onChange={(e) => updateActiveQuestion({ youtubeUrl: e.target.value })}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-medium focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-600">Bắt đầu từ (giây):</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveQuestion({
                                youtubeStart: Math.max(0, (activeQuestion.youtubeStart || 0) - 5),
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 text-[10px] font-bold"
                            title="Lùi 5 giây"
                          >
                            -5s
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveQuestion({
                                youtubeStart: Math.max(0, (activeQuestion.youtubeStart || 0) - 1),
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 text-[10px] font-bold"
                            title="Lùi 1 giây"
                          >
                            -1s
                          </button>
                          <input
                            type="number"
                            min={0}
                            value={activeQuestion.youtubeStart || 0}
                            onChange={(e) =>
                              updateActiveQuestion({ youtubeStart: Math.max(0, Number(e.target.value)) })
                            }
                            className="w-14 px-1.5 py-1 rounded-lg border border-slate-300 text-xs font-bold text-center"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveQuestion({
                                youtubeStart: (activeQuestion.youtubeStart || 0) + 1,
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 text-[10px] font-bold"
                            title="Tiến 1 giây"
                          >
                            +1s
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveQuestion({
                                youtubeStart: (activeQuestion.youtubeStart || 0) + 5,
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 text-[10px] font-bold"
                            title="Tiến 5 giây"
                          >
                            +5s
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-rose-700">Điểm ngắt dừng đoán (giây):</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveQuestion({
                                youtubeEnd: Math.max(0, (activeQuestion.youtubeEnd || 20) - 5),
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[10px] font-bold text-rose-800"
                            title="Lùi 5 giây"
                          >
                            -5s
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveQuestion({
                                youtubeEnd: Math.max(0, (activeQuestion.youtubeEnd || 20) - 1),
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[10px] font-bold text-rose-800"
                            title="Lùi 1 giây"
                          >
                            -1s
                          </button>
                          <input
                            type="number"
                            min={0}
                            value={activeQuestion.youtubeEnd || 20}
                            onChange={(e) =>
                              updateActiveQuestion({ youtubeEnd: Math.max(0, Number(e.target.value)) })
                            }
                            className="w-14 px-1.5 py-1 rounded-lg border-2 border-rose-400 bg-rose-50/50 text-xs font-black text-center text-rose-900"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveQuestion({
                                youtubeEnd: (activeQuestion.youtubeEnd || 20) + 1,
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[10px] font-bold text-rose-800"
                            title="Tiến 1 giây"
                          >
                            +1s
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveQuestion({
                                youtubeEnd: (activeQuestion.youtubeEnd || 20) + 5,
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-rose-50 hover:bg-rose-100 border border-rose-200 text-[10px] font-bold text-rose-800"
                            title="Tiến 5 giây"
                          >
                            +5s
                          </button>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          const cut = activeQuestion.youtubeEnd || 20;
                          updateActiveQuestion({
                            explanationMediaType: "YOUTUBE",
                            explanationYoutubeUrl: activeQuestion.youtubeUrl,
                            explanationYoutubeStart: Math.max(0, cut - 4),
                            explanationYoutubeEnd: cut + 14,
                          });
                        }}
                        className="px-3 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-900 border border-indigo-200 text-[11px] font-black flex items-center gap-1.5 shadow-sm transition-all"
                        title="Tự động cài đặt video giải thích phát từ trước điểm ngắt 4s và hát tiếp 14s"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-indigo-600" />
                        <span>⚡ Đồng bộ đoạn giải thích (Phát từ {Math.max(0, (activeQuestion.youtubeEnd || 20) - 4)}s ➔ {(activeQuestion.youtubeEnd || 20) + 14}s)</span>
                      </button>
                    </div>

                    {/* Sample videos */}
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-bold text-slate-500">
                      <span>Mẫu clip:</span>
                      {SAMPLE_VIDEOS.map((sample) => (
                        <button
                          key={sample.label}
                          type="button"
                          onClick={() =>
                            updateActiveQuestion({
                              youtubeUrl: sample.url,
                              youtubeStart: sample.start,
                              youtubeEnd: sample.end,
                            })
                          }
                          className="px-2 py-0.5 rounded-md bg-white border border-slate-300 text-slate-700 hover:bg-slate-100"
                        >
                          {sample.label}
                        </button>
                      ))}
                    </div>

                    {/* Live YouTube Preview Iframe */}
                    {activeQuestion.youtubeUrl && (
                      <div className="mt-1 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                          <span className="flex items-center gap-1">
                            <Play className="w-3.5 h-3.5 text-rose-600" /> Xem trước Video:
                          </span>
                          <span>
                            Tua: {activeQuestion.youtubeStart || 0}s ➔ {activeQuestion.youtubeEnd || 20}s
                          </span>
                        </div>
                        {getYouTubeEmbedUrl(activeQuestion.youtubeUrl, {
                          start: activeQuestion.youtubeStart || 0,
                          end: activeQuestion.youtubeEnd || 20,
                          autoplay: false,
                        }) ? (
                          <div className="w-full max-w-sm aspect-video rounded-xl overflow-hidden border-2 border-black shadow-[3px_3px_0px_#000] bg-black">
                            <iframe
                              src={
                                getYouTubeEmbedUrl(activeQuestion.youtubeUrl, {
                                  start: activeQuestion.youtubeStart || 0,
                                  end: activeQuestion.youtubeEnd || 20,
                                  autoplay: false,
                                }) || ""
                              }
                              className="w-full h-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              title="YouTube Video Preview"
                            />
                          </div>
                        ) : (
                          <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-bold">
                            Chưa tìm thấy video. Vui lòng kiểm tra lại đường link YouTube (ví dụ: https://www.youtube.com/watch?v=...)
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* ================= OPTIONS / ANSWERS AREA ================= */}
              <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black uppercase text-slate-700 tracking-wider">
                    {activeQuestion.type === "MULTIPLE"
                      ? "Các phương án (Tích chọn tất cả đáp án đúng):"
                      : activeQuestion.type === "TYPE_ANSWER"
                      ? "Đáp án chính xác & Biến thể chấp nhận:"
                      : activeQuestion.type === "REORDER"
                      ? "Thứ tự các mục (Sử dụng mũi tên để đổi thứ tự đúng):"
                      : activeQuestion.type === "RANGE"
                      ? "Thiết lập khoảng số & Giá trị đúng:"
                      : "4 Lựa chọn (Bấm vào nút tròn để chọn đáp án đúng):"}
                  </label>
                </div>

                {/* 1. SINGLE OR MULTIPLE CHOICE */}
                {(activeQuestion.type === "SINGLE" ||
                  activeQuestion.type === "MULTIPLE" ||
                  !activeQuestion.type) && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(activeQuestion.options || ["", "", "", ""]).map((opt, oIdx) => {
                      const isSingle = activeQuestion.type === "SINGLE" || !activeQuestion.type;
                      const isCorrect = isSingle
                        ? activeQuestion.correctAnswer === opt && opt.trim().length > 0
                        : activeQuestion.correctAnswers?.includes(opt) && opt.trim().length > 0;

                      // Quiz colors
                      const colors = [
                        "bg-[#FF8E8E]/30 focus-within:bg-[#FF8E8E]/50",
                        "bg-[#80D8FF]/30 focus-within:bg-[#80D8FF]/50",
                        "bg-[#FFE082]/30 focus-within:bg-[#FFE082]/50",
                        "bg-[#C7F284]/30 focus-within:bg-[#C7F284]/50",
                      ];
                      const letters = ["A", "B", "C", "D"];

                      return (
                        <div
                          key={oIdx}
                          className={cn(
                            "p-3.5 rounded-2xl border-2 border-black flex items-center gap-3 transition-all shadow-[2px_2px_0px_#000]",
                            colors[oIdx % colors.length],
                            isCorrect && "ring-2 ring-black bg-[#C7F284] shadow-[3px_3px_0px_#000]"
                          )}
                        >
                          {/* Correct toggle button */}
                          <button
                            type="button"
                            onClick={() => {
                              sound.playClick();
                              if (isSingle) {
                                updateActiveQuestion({ correctAnswer: opt });
                              } else {
                                const currentList = activeQuestion.correctAnswers || [];
                                const nextList = currentList.includes(opt)
                                  ? currentList.filter((item) => item !== opt)
                                  : [...currentList, opt];
                                updateActiveQuestion({
                                  correctAnswers: nextList,
                                  correctAnswer: nextList.join(", "),
                                });
                              }
                            }}
                            className={cn(
                              "w-8 h-8 rounded-xl border-2 border-black flex items-center justify-center shrink-0 transition-transform active:scale-95",
                              isCorrect
                                ? "bg-black text-[#C7F284]"
                                : "bg-white text-slate-700 hover:bg-slate-100"
                            )}
                            title={isCorrect ? "Đáp án ĐÚNG (Bấm để bỏ)" : "Bấm để chọn đáp án ĐÚNG"}
                          >
                            {isCorrect ? (
                              <Check className="w-5 h-5 stroke-[3]" />
                            ) : (
                              <span className="font-black text-xs">{letters[oIdx]}</span>
                            )}
                          </button>

                          {/* Option text input */}
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const newOpts = [...(activeQuestion.options || [])];
                              const oldVal = newOpts[oIdx];
                              newOpts[oIdx] = e.target.value;

                              const patch: Partial<Question> = { options: newOpts };
                              if (isSingle && activeQuestion.correctAnswer === oldVal) {
                                patch.correctAnswer = e.target.value;
                              } else if (!isSingle) {
                                const list = activeQuestion.correctAnswers || [];
                                patch.correctAnswers = list.map((item) =>
                                  item === oldVal ? e.target.value : item
                                );
                                patch.correctAnswer = patch.correctAnswers.join(", ");
                              }
                              updateActiveQuestion(patch);
                            }}
                            placeholder={`Lựa chọn ${letters[oIdx]}...`}
                            className="flex-1 bg-transparent border-none text-xs sm:text-sm font-black text-slate-900 placeholder:text-slate-400 focus:outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* 2. TYPE_ANSWER */}
                {activeQuestion.type === "TYPE_ANSWER" && (
                  <div className="bg-slate-50 p-4 rounded-2xl border-2 border-black flex flex-col gap-3">
                    <div>
                      <label className="text-[11px] font-black uppercase text-slate-600 mb-1 block">
                        Đáp án chính xác nhất:
                      </label>
                      <input
                        type="text"
                        value={activeQuestion.correctAnswer}
                        onChange={(e) => updateActiveQuestion({ correctAnswer: e.target.value })}
                        placeholder="VD: Fansipan..."
                        className="w-full px-4 py-2.5 rounded-xl bg-white border-2 border-black text-sm font-black text-slate-900 focus:outline-none"
                      />
                    </div>

                    <div>
                      <label className="text-[11px] font-black uppercase text-slate-600 mb-1 block">
                        Các từ đồng nghĩa / viết khác được chấp nhận (phân cách bằng dấu phẩy):
                      </label>
                      <input
                        type="text"
                        value={activeQuestion.acceptedAnswers?.join(", ") || ""}
                        onChange={(e) => {
                          const variants = e.target.value
                            .split(",")
                            .map((s) => s.trim())
                            .filter((s) => s.length > 0);
                          updateActiveQuestion({ acceptedAnswers: variants });
                        }}
                        placeholder="VD: Phan Xi Păng, Phanxipang, Phansipan..."
                        className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs font-bold text-slate-900 focus:outline-none"
                      />
                    </div>
                  </div>
                )}

                {/* 3. REORDER */}
                {activeQuestion.type === "REORDER" && (
                  <div className="flex flex-col gap-2">
                    <p className="text-[11px] font-bold text-slate-500">
                      Kéo thả hoặc dùng mũi tên để sắp xếp theo đúng thứ tự (từ trên xuống dưới là từ trước đến sau):
                    </p>
                    {(activeQuestion.options || []).map((item, itemIdx) => (
                      <div
                        key={itemIdx}
                        draggable
                        onDragStart={(e) => {
                          setDraggedOptionIdx(itemIdx);
                          e.dataTransfer.setData("text/plain", itemIdx.toString());
                          e.dataTransfer.effectAllowed = "move";
                        }}
                        onDragOver={(e) => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = "move";
                        }}
                        onDrop={(e) => {
                          e.preventDefault();
                          if (draggedOptionIdx === null || draggedOptionIdx === itemIdx) return;
                          const newOpts = [...(activeQuestion.options || [])];
                          const [moved] = newOpts.splice(draggedOptionIdx, 1);
                          newOpts.splice(itemIdx, 0, moved);
                          setDraggedOptionIdx(null);
                          updateActiveQuestion({
                            options: newOpts,
                            correctOrder: newOpts,
                            correctAnswer: newOpts.join(" -> "),
                          });
                          sound.playClick();
                        }}
                        onDragEnd={() => setDraggedOptionIdx(null)}
                        className={cn(
                          "p-3 rounded-2xl bg-slate-50 border-2 border-black flex items-center justify-between gap-3 shadow-[2px_2px_0px_#000] cursor-grab active:cursor-grabbing transition-all",
                          draggedOptionIdx === itemIdx && "opacity-40 border-dashed scale-98"
                        )}
                        title="Kéo thả để đổi vị trí"
                      >
                        <div className="flex items-center gap-2 shrink-0">
                          <GripVertical className="w-4 h-4 text-slate-400 hover:text-slate-800" />
                          <span className="w-6 h-6 rounded-lg bg-black text-white text-xs font-black flex items-center justify-center">
                            {itemIdx + 1}
                          </span>
                        </div>

                        <input
                          type="text"
                          value={item}
                          onChange={(e) => {
                            const newOpts = [...(activeQuestion.options || [])];
                            newOpts[itemIdx] = e.target.value;
                            updateActiveQuestion({
                              options: newOpts,
                              correctOrder: newOpts,
                              correctAnswer: newOpts.join(" -> "),
                            });
                          }}
                          placeholder={`Mục thứ ${itemIdx + 1}...`}
                          className="flex-1 bg-transparent border-none text-xs font-bold text-slate-900 focus:outline-none"
                        />

                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            disabled={itemIdx === 0}
                            onClick={() => {
                              const newOpts = [...(activeQuestion.options || [])];
                              const temp = newOpts[itemIdx];
                              newOpts[itemIdx] = newOpts[itemIdx - 1];
                              newOpts[itemIdx - 1] = temp;
                              updateActiveQuestion({
                                options: newOpts,
                                correctOrder: newOpts,
                                correctAnswer: newOpts.join(" -> "),
                              });
                            }}
                            className="p-1 rounded bg-white border border-slate-300 text-slate-700 disabled:opacity-30"
                            title="Lên trên"
                          >
                            <MoveUp className="w-3.5 h-3.5" />
                          </button>

                          <button
                            type="button"
                            disabled={itemIdx === (activeQuestion.options || []).length - 1}
                            onClick={() => {
                              const newOpts = [...(activeQuestion.options || [])];
                              const temp = newOpts[itemIdx];
                              newOpts[itemIdx] = newOpts[itemIdx + 1];
                              newOpts[itemIdx + 1] = temp;
                              updateActiveQuestion({
                                options: newOpts,
                                correctOrder: newOpts,
                                correctAnswer: newOpts.join(" -> "),
                              });
                            }}
                            className="p-1 rounded bg-white border border-slate-300 text-slate-700 disabled:opacity-30"
                            title="Xuống dưới"
                          >
                            <MoveDown className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {/* 4. RANGE */}
                {activeQuestion.type === "RANGE" && (
                  <div className="bg-slate-50 p-4 rounded-2xl border-2 border-black flex flex-col gap-3">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                      <div>
                        <label className="text-[11px] font-black uppercase text-slate-600 mb-1 block">
                          Giá trị Min:
                        </label>
                        <input
                          type="number"
                          value={activeQuestion.rangeMin ?? 1900}
                          onChange={(e) => updateActiveQuestion({ rangeMin: Number(e.target.value) })}
                          className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-center"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-black uppercase text-slate-600 mb-1 block">
                          Giá trị Max:
                        </label>
                        <input
                          type="number"
                          value={activeQuestion.rangeMax ?? 2000}
                          onChange={(e) => updateActiveQuestion({ rangeMax: Number(e.target.value) })}
                          className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-center"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-black uppercase text-rose-600 mb-1 block">
                          Đáp án đúng:
                        </label>
                        <input
                          type="number"
                          value={activeQuestion.rangeCorrect ?? 1954}
                          onChange={(e) =>
                            updateActiveQuestion({
                              rangeCorrect: Number(e.target.value),
                              correctAnswer: e.target.value,
                            })
                          }
                          className="w-full px-3 py-1.5 rounded-xl bg-white border-2 border-black text-xs font-black text-center text-rose-600"
                        />
                      </div>

                      <div>
                        <label className="text-[11px] font-black uppercase text-slate-600 mb-1 block">
                          Sai số cho phép (±):
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={activeQuestion.rangeTolerance ?? 1}
                          onChange={(e) =>
                            updateActiveQuestion({ rangeTolerance: Math.max(0, Number(e.target.value)) })
                          }
                          className="w-full px-3 py-1.5 rounded-xl bg-white border border-slate-300 text-xs font-bold text-center"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* ================= EXPLANATION & MEDIA (Sau mỗi câu hỏi / Điền lời bài hát) ================= */}
              <div className="bg-[#FFFDF7] p-4 sm:p-5 rounded-2xl border-2 border-black shadow-[3px_3px_0px_#000] flex flex-col gap-3">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <label className="text-xs font-black text-slate-800 uppercase flex items-center gap-1.5">
                    <Lightbulb className="w-4 h-4 text-amber-500" />
                    <span>Giải thích sau câu hỏi (Ảnh / Chữ / Video điền tiếp lời bài hát):</span>
                  </label>

                  {/* Media Type Selector */}
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-300">
                    <button
                      type="button"
                      onClick={() => updateActiveQuestion({ explanationMediaType: "NONE" })}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-[11px] font-black transition-all",
                        (!activeQuestion.explanationMediaType || activeQuestion.explanationMediaType === "NONE")
                          ? "bg-white text-black shadow-sm border border-slate-300"
                          : "text-slate-600 hover:text-black"
                      )}
                    >
                      📝 Chỉ chữ
                    </button>

                    <button
                      type="button"
                      onClick={() => updateActiveQuestion({ explanationMediaType: "IMAGE" })}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-[11px] font-black transition-all flex items-center gap-1",
                        activeQuestion.explanationMediaType === "IMAGE"
                          ? "bg-[#C7F284] text-black shadow-sm border border-black"
                          : "text-slate-600 hover:text-black"
                      )}
                    >
                      <ImageIcon className="w-3 h-3" />
                      <span>Ảnh + Chữ</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const updates: any = { explanationMediaType: "YOUTUBE" };
                        // If no explanationYoutubeUrl yet, but question has youtubeUrl, auto-fill it!
                        if (!activeQuestion.explanationYoutubeUrl && activeQuestion.youtubeUrl) {
                          updates.explanationYoutubeUrl = activeQuestion.youtubeUrl;
                          updates.explanationYoutubeStart = activeQuestion.youtubeEnd || 20;
                          updates.explanationYoutubeEnd = (activeQuestion.youtubeEnd || 20) + 15;
                        }
                        updateActiveQuestion(updates);
                      }}
                      className={cn(
                        "px-2.5 py-1 rounded-lg text-[11px] font-black transition-all flex items-center gap-1",
                        activeQuestion.explanationMediaType === "YOUTUBE"
                          ? "bg-[#FFB74D] text-black shadow-sm border border-black"
                          : "text-slate-600 hover:text-black"
                      )}
                    >
                      <Music className="w-3 h-3 text-rose-600" />
                      <span>Video / Nhạc (Điền lời)</span>
                    </button>
                  </div>
                </div>

                {/* 1. IMAGE EXPLANATION OPTIONS */}
                {activeQuestion.explanationMediaType === "IMAGE" && (
                  <div className="bg-white p-3.5 rounded-xl border border-slate-300 flex flex-col gap-2.5 animate-fadeIn">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-black uppercase text-slate-700 flex items-center gap-1">
                        <ImageIcon className="w-3.5 h-3.5 text-emerald-600" /> Đường link ảnh giải thích:
                      </span>
                    </div>
                    <input
                      type="url"
                      value={activeQuestion.explanationImageUrl || ""}
                      onChange={(e) => updateActiveQuestion({ explanationImageUrl: e.target.value })}
                      placeholder="https://images.unsplash.com/... hoặc dán link ảnh trực tiếp"
                      className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-medium focus:outline-none"
                    />
                    {activeQuestion.explanationImageUrl && (
                      <div className="relative w-full max-w-xs h-32 rounded-xl overflow-hidden border border-black shadow mt-1">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={activeQuestion.explanationImageUrl}
                          alt="Preview"
                          className="w-full h-full object-cover"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* 2. YOUTUBE / MUSIC QUIZ EXPLANATION OPTIONS */}
                {activeQuestion.explanationMediaType === "YOUTUBE" && (
                  <div className="bg-white p-3.5 rounded-xl border border-slate-300 flex flex-col gap-3 animate-fadeIn">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-black uppercase text-slate-700 flex items-center gap-1">
                        <Music className="w-3.5 h-3.5 text-rose-500" /> Video giải thích / Đoạn phát tiếp bài hát:
                      </span>

                      {activeQuestion.youtubeUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            sound.playClick();
                            const cut = activeQuestion.youtubeEnd || 20;
                            updateActiveQuestion({
                              explanationYoutubeUrl: activeQuestion.youtubeUrl,
                              explanationYoutubeStart: Math.max(0, cut - 4),
                              explanationYoutubeEnd: cut + 14,
                            });
                          }}
                          className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 text-[11px] font-black flex items-center gap-1 transition-all"
                          title="Lấy link video câu hỏi, chiếu lại từ trước điểm ngắt 4s và hát tiếp 14s"
                        >
                          <Sparkles className="w-3 h-3 text-indigo-600" />
                          <span>⚡ Chiếu lại từ trước điểm cắt 4s (Phát {Math.max(0, (activeQuestion.youtubeEnd || 20) - 4)}s ➔ {(activeQuestion.youtubeEnd || 20) + 14}s)</span>
                        </button>
                      )}
                    </div>

                    <div className="flex flex-col gap-1">
                      <span className="text-[11px] font-bold text-slate-600">Đường link YouTube giải thích:</span>
                      <input
                        type="url"
                        value={activeQuestion.explanationYoutubeUrl || ""}
                        onChange={(e) => updateActiveQuestion({ explanationYoutubeUrl: e.target.value })}
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="w-full px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-300 text-xs font-medium focus:outline-none"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-600">Phát từ (giây):</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveQuestion({
                                explanationYoutubeStart: Math.max(
                                  0,
                                  (activeQuestion.explanationYoutubeStart ?? (activeQuestion.youtubeEnd || 0)) - 1
                                ),
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 text-[10px] font-bold"
                          >
                            -1s
                          </button>
                          <input
                            type="number"
                            min={0}
                            value={activeQuestion.explanationYoutubeStart ?? Math.max(0, (activeQuestion.youtubeEnd || 20) - 4)}
                            onChange={(e) =>
                              updateActiveQuestion({ explanationYoutubeStart: Math.max(0, Number(e.target.value)) })
                            }
                            className="w-14 px-1.5 py-1 rounded-lg border border-slate-300 text-xs font-bold text-center"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveQuestion({
                                explanationYoutubeStart:
                                  (activeQuestion.explanationYoutubeStart ?? (activeQuestion.youtubeEnd || 0)) + 1,
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 text-[10px] font-bold"
                          >
                            +1s
                          </button>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-bold text-slate-600">Đến (giây):</span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveQuestion({
                                explanationYoutubeEnd: Math.max(
                                  0,
                                  (activeQuestion.explanationYoutubeEnd ?? ((activeQuestion.youtubeEnd || 0) + 15)) - 1
                                ),
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 text-[10px] font-bold"
                          >
                            -1s
                          </button>
                          <input
                            type="number"
                            min={0}
                            value={activeQuestion.explanationYoutubeEnd ?? ((activeQuestion.youtubeEnd || 20) + 14)}
                            onChange={(e) =>
                              updateActiveQuestion({ explanationYoutubeEnd: Math.max(0, Number(e.target.value)) })
                            }
                            className="w-14 px-1.5 py-1 rounded-lg border border-slate-300 text-xs font-bold text-center"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              updateActiveQuestion({
                                explanationYoutubeEnd:
                                  (activeQuestion.explanationYoutubeEnd ?? ((activeQuestion.youtubeEnd || 0) + 15)) + 1,
                              })
                            }
                            className="px-1.5 py-0.5 rounded bg-slate-100 hover:bg-slate-200 border border-slate-300 text-[10px] font-bold"
                          >
                            +1s
                          </button>
                        </div>
                      </div>

                      <span className="text-[11px] font-bold text-indigo-600">
                        (Thí sinh sẽ được nghe/xem đoạn này ngay khi có kết quả để đối chiếu đáp án)
                      </span>
                    </div>

                    {/* Live YouTube Preview Iframe */}
                    {(activeQuestion.explanationYoutubeUrl || activeQuestion.youtubeUrl) && (
                      <div className="mt-1 flex flex-col gap-1.5">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-600">
                          <span className="flex items-center gap-1">
                            <Play className="w-3.5 h-3.5 text-rose-600" /> Nghe thử đoạn phát tiếp giải thích:
                          </span>
                          <span>
                            Tua: {activeQuestion.explanationYoutubeStart ?? (activeQuestion.youtubeEnd || 0)}s ➔{" "}
                            {activeQuestion.explanationYoutubeEnd ?? ((activeQuestion.youtubeEnd || 0) + 15)}s
                          </span>
                        </div>
                        {getYouTubeEmbedUrl(activeQuestion.explanationYoutubeUrl || activeQuestion.youtubeUrl, {
                          start: activeQuestion.explanationYoutubeStart ?? (activeQuestion.youtubeEnd || 0),
                          end: activeQuestion.explanationYoutubeEnd ?? ((activeQuestion.youtubeEnd || 0) + 15),
                          autoplay: false,
                        }) && (
                          <div className="w-full max-w-sm aspect-video rounded-xl overflow-hidden border-2 border-black shadow-[3px_3px_0px_#000] bg-black">
                            <iframe
                              src={
                                getYouTubeEmbedUrl(activeQuestion.explanationYoutubeUrl || activeQuestion.youtubeUrl, {
                                  start: activeQuestion.explanationYoutubeStart ?? (activeQuestion.youtubeEnd || 0),
                                  end: activeQuestion.explanationYoutubeEnd ?? ((activeQuestion.youtubeEnd || 0) + 15),
                                  autoplay: false,
                                }) || ""
                              }
                              className="w-full h-full"
                              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                              allowFullScreen
                              title="Explanation Video Preview"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* 3. EXPLANATION TEXT INPUT (Luôn có sẵn) */}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                    <span>
                      {activeQuestion.explanationMediaType === "YOUTUBE"
                        ? "Lời bài hát tiếp theo & Lời giải thích:"
                        : "Nội dung giải thích chi tiết bằng chữ:"}
                    </span>
                    <span className="text-[10px] text-slate-400 font-medium">Hỗ trợ xuống dòng nhiều dòng</span>
                  </label>
                  <textarea
                    rows={2}
                    value={activeQuestion.explanation || ""}
                    onChange={(e) => updateActiveQuestion({ explanation: e.target.value })}
                    placeholder={
                      activeQuestion.explanationMediaType === "YOUTUBE"
                        ? "VD: Lời bài hát tiếp theo: 'Tình tình tình tang tang tính...' - Trích bài hát See Tình của Hoàng Thùy Linh..."
                        : "VD: Giải thích chi tiết sự kiện lịch sử, công thức hoặc kiến thức của câu hỏi..."
                    }
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-300 text-xs font-medium text-slate-800 focus:outline-none focus:border-black"
                  />
                </div>
              </div>

              {/* Slide Navigation Bottom Bar */}
              <div className="flex items-center justify-between pt-4 border-t-2 border-black">
                <button
                  type="button"
                  disabled={activeIdx === 0}
                  onClick={() => {
                    sound.playClick();
                    setActiveIdx(activeIdx - 1);
                  }}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-full border-2 border-black text-xs font-black bg-white hover:bg-slate-100 disabled:opacity-40 transition-all shadow-[1px_2px_0px_#000]"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Câu trước</span>
                </button>

                <div className="text-xs font-mono font-bold text-slate-500">
                  Câu {activeIdx + 1} / {currentQuestions.length}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleAddNewQuestion("SINGLE")}
                    className="flex items-center gap-1 px-3.5 py-2 rounded-full bg-[#C7F284] text-black border-2 border-black text-xs font-black shadow-[1px_2px_0px_#000] hover:bg-[#bde672] transition-all"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm câu hỏi</span>
                  </button>

                  <button
                    type="button"
                    disabled={activeIdx === currentQuestions.length - 1}
                    onClick={() => {
                      sound.playClick();
                      setActiveIdx(activeIdx + 1);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-full border-2 border-black text-xs font-black bg-white hover:bg-slate-100 disabled:opacity-40 transition-all shadow-[1px_2px_0px_#000]"
                  >
                    <span>Câu sau</span>
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      </main>

      {/* ================= AI GENERATOR MODAL ================= */}
      <AIGeneratorModal
        isOpen={showAIModal}
        onClose={() => setShowAIModal(false)}
        onRoomCreated={(id) => router.push(`/room/${id}`)}
        onApplyQuestions={(aiQuestions, aiCnv, meta) => {
          if (aiQuestions && aiQuestions.length > 0) {
            const targetFormat = meta?.format || format;
            if (meta?.topic) {
              setTitle(meta.topic);
              setTopic(meta.topic);
            }
            if (meta?.format) setFormat(meta.format);
            if (meta?.difficulty) setDifficulty(meta.difficulty as any);

            if (targetFormat === "STANDARD") {
              setStandardQuestions(aiQuestions);
              setActiveStandardIdx(0);
            } else {
              const kd = aiQuestions.filter((item: any) => item.round === "KHOI_DONG");
              const tt = aiQuestions.filter((item: any) => item.round === "TANG_TOC");
              const vd = aiQuestions.filter((item: any) => item.round === "VE_DICH");
              if (kd.length) setKhoiDongQuestions(kd);
              if (tt.length) setTangTocQuestions(tt);
              if (vd.length) setVeDichQuestions(vd);
              if (aiCnv) setCnvData(aiCnv);
              setActiveKhoiDongIdx(0);
            }
          }
        }}
      />
    </div>
  );
}
