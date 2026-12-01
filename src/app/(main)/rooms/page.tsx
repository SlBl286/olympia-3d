"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { AIGeneratorModal } from "@/features/ai/components/AIGeneratorModal";
import { sound } from "@/lib/sound";
import {
  Plus,
  Search,
  Play,
  Trash2,
  Bot,
  Users,
  Globe,
  Lock,
  LogIn,
  Loader2,
  Copy,
  Pencil,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface QuizItem {
  id: string;
  userId?: string | null;
  title: string;
  topic: string;
  format: "STANDARD" | "OLYMPIA";
  difficulty?: string;
  timePerQuestion?: number;
  isPublic: boolean;
  questions: any[];
  cnvData?: any;
  createdAt?: string;
}

export default function RoomsPage() {
  const router = useRouter();
  const user = useAuthStore((s) => s.user);
  const guestName = useAuthStore((s) => s.guestName);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);

  const localRooms = useRoomStore((s) => s.rooms);
  const deleteRoomLocal = useRoomStore((s) => s.deleteRoom);
  const getRoomByCodeLocal = useRoomStore((s) => s.getRoomByCode);

  const [quizzes, setQuizzes] = useState<QuizItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [pinCode, setPinCode] = useState("");
  const [isJoiningPin, setIsJoiningPin] = useState(false);
  const [filterFormat, setFilterFormat] = useState<string>("ALL");
  const [filterVisibility, setFilterVisibility] = useState<"ALL" | "PUBLIC" | "PRIVATE">("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAIModal, setShowAIModal] = useState(false);
  const [hostingQuizId, setHostingQuizId] = useState<string | null>(null);

  // Fetch quizzes from PostgreSQL database
  const loadQuizzes = async () => {
    setIsLoading(true);
    try {
      const url = user?.id ? `/api/quizzes?userId=${user.id}` : "/api/quizzes";
      const res = await fetch(url);
      const data = await res.json();
      if (data.success && Array.isArray(data.data)) {
        setQuizzes(data.data);
      } else {
        // Fallback to local default rooms mapped to QuizItem
        setQuizzes(
          localRooms.map((r) => ({
            id: r.id,
            title: r.title,
            topic: r.topic,
            format: r.format,
            difficulty: r.difficulty,
            timePerQuestion: r.timePerQuestion,
            isPublic: true,
            questions: r.questions,
            cnvData: r.cnvData,
          }))
        );
      }
    } catch {
      setQuizzes(
        localRooms.map((r) => ({
          id: r.id,
          title: r.title,
          topic: r.topic,
          format: r.format,
          difficulty: r.difficulty,
          timePerQuestion: r.timePerQuestion,
          isPublic: true,
          questions: r.questions,
          cnvData: r.cnvData,
        }))
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadQuizzes();
  }, [user?.id]);

  // Join via 6-digit PIN code
  const handleJoinByPin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPin = pinCode.trim();
    if (!cleanPin) return;

    sound.playClick();
    setIsJoiningPin(true);

    try {
      // 1. Try finding live room from PostgreSQL
      const res = await fetch(`/api/rooms?code=${cleanPin}`);
      const data = await res.json();

      if (data.success && data.data) {
        sound.playCorrect();
        // Send JOIN event so player appears in live lobby
        await fetch("/api/rooms", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "JOIN",
            roomId: data.data.id,
            player: {
              id: user?.id || `guest-${Date.now()}`,
              name: user?.username || guestName || "Thí sinh mới",
              avatar: user?.avatar || "⚡",
            },
          }),
        }).catch(() => {});

        router.push(`/room/${data.data.id}`);
        return;
      }

      // 2. Check local room store
      const localFound = getRoomByCodeLocal(cleanPin);
      if (localFound) {
        sound.playCorrect();
        router.push(`/room/${localFound.id}`);
        return;
      }

      sound.playWrong();
      alert("Mã PIN không tồn tại hoặc phòng đã đóng!");
    } catch {
      sound.playWrong();
      alert("Lỗi khi kiểm tra mã PIN.");
    } finally {
      setIsJoiningPin(false);
    }
  };

  // Host a live room lobby for a quiz
  const handleHostLobby = async (quiz: QuizItem) => {
    sound.playClick();
    setHostingQuizId(quiz.id);

    try {
      const res = await fetch("/api/rooms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quizId: quiz.id,
          hostId: user?.id || `host-${Date.now()}`,
          hostName: user?.username || guestName || "Chủ phòng",
          hostAvatar: user?.avatar || useAuthStore.getState().guestAvatar || (typeof window !== "undefined" ? localStorage.getItem("olympia_custom_avatar") : null) || undefined,
          title: quiz.title,
          topic: quiz.topic,
          format: quiz.format,
          isPublic: quiz.isPublic,
          questions: quiz.questions,
          cnvData: quiz.cnvData,
        }),
      });

      const data = await res.json();
      if (data.success && data.data?.id) {
        sound.playCorrect();
        router.push(`/room/${data.data.id}`);
      } else {
        router.push(`/room/${quiz.id}`);
      }
    } catch {
      router.push(`/room/${quiz.id}`);
    } finally {
      setHostingQuizId(null);
    }
  };

  // Edit a quiz: owner edits directly; other users clone to edit
  const handleEditQuiz = (quiz: QuizItem) => {
    sound.playClick();
    if (quiz.userId === user?.id) {
      router.push(`/rooms/create?editId=${quiz.id}`);
    } else {
      if (!user) {
        sound.playWrong();
        alert("Bạn cần đăng nhập tài khoản để chỉnh sửa hoặc nhân bản bộ câu hỏi này!");
        openAuthModal("LOGIN");
        return;
      }
      router.push(`/rooms/create?cloneId=${quiz.id}`);
    }
  };

  // Delete quiz from local store and database
  const handleDeleteQuiz = async (quizId: string) => {
    if (!confirm("Xóa bộ câu hỏi này khỏi tài khoản?")) return;
    sound.playClick();
    deleteRoomLocal(quizId);
    setQuizzes((prev) => prev.filter((q) => q.id !== quizId));
    try {
      await fetch(`/api/quizzes?id=${quizId}${user?.id ? `&userId=${user.id}` : ""}`, {
        method: "DELETE",
      });
    } catch (err) {
      console.warn("Failed to delete quiz:", err);
    }
  };

  // Clone / Duplicate a quiz to edit (Requires user to be logged in)
  const handleCloneQuiz = (quiz: QuizItem) => {
    if (!user) {
      sound.playWrong();
      alert("Bạn cần đăng nhập tài khoản để nhân bản (clone) và chỉnh sửa bộ câu hỏi này!");
      openAuthModal("LOGIN");
      return;
    }
    sound.playClick();
    router.push(`/rooms/create?cloneId=${quiz.id}`);
  };

  const filteredQuizzes = quizzes.filter((q) => {
    const matchesFormat = filterFormat === "ALL" || q.format === filterFormat;
    const matchesVisibility =
      filterVisibility === "ALL" ||
      (filterVisibility === "PUBLIC" && q.isPublic) ||
      (filterVisibility === "PRIVATE" && !q.isPublic);
    const matchesSearch =
      q.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.topic.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFormat && matchesVisibility && matchesSearch;
  });

  return (
    <div className="flex-1 bg-[#FDFBF7] py-8 px-4">
      <div className="max-w-5xl mx-auto flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-black pb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              KHO BỘ CÂU HỎI
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Chọn bộ câu hỏi công khai hoặc tạo bộ câu hỏi riêng để chia sẻ và thi đấu.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                if (!user) {
                  sound.playWrong();
                  alert("Bạn cần đăng nhập tài khoản để sử dụng AI tạo bộ câu hỏi!");
                  openAuthModal("LOGIN");
                  return;
                }
                sound.playClick();
                setShowAIModal(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#183A37] text-white font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <Bot className="w-3.5 h-3.5 text-[#FFB74D]" /> Tạo bằng AI
            </button>

            <button
              onClick={() => {
                if (!user) {
                  sound.playWrong();
                  alert("Bạn cần đăng nhập tài khoản để tạo bộ câu hỏi mới!");
                  openAuthModal("LOGIN");
                  return;
                }
                sound.playClick();
                router.push("/rooms/create");
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-slate-50 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <Plus className="w-3.5 h-3.5" /> Tạo bộ câu hỏi
            </button>
          </div>
        </div>

        {/* Enter PIN Row */}
        <div className="bg-[#FFA39E]/30 p-4 rounded-3xl border-2 border-black shadow-[3px_3px_0px_#000] flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xs font-black text-black">Tham gia bằng mã Game PIN:</span>
          <form onSubmit={handleJoinByPin} className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              maxLength={6}
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
              placeholder="123 456"
              className="px-4 py-1.5 rounded-full bg-white border-2 border-black text-xs font-black text-center tracking-widest uppercase focus:outline-none w-32"
            />
            <button
              type="submit"
              disabled={isJoiningPin}
              className="px-5 py-1.5 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[1px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none disabled:opacity-60"
            >
              {isJoiningPin ? "..." : "Vào"}
            </button>
          </form>
        </div>

        {/* Filters Bar */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {/* Format Tabs */}
            {[
              { id: "ALL", label: "Tất cả" },
              { id: "STANDARD", label: "Trắc nghiệm" },
              { id: "OLYMPIA", label: "Olympia" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  sound.playClick();
                  setFilterFormat(tab.id);
                }}
                className={cn(
                  "px-3 py-1.5 rounded-full text-xs font-black border-2 border-black transition-all",
                  filterFormat === tab.id
                    ? "bg-[#FFB74D] text-black shadow-[2px_2px_0px_#000]"
                    : "bg-white text-slate-700 hover:bg-slate-100"
                )}
              >
                {tab.label}
              </button>
            ))}

            <span className="text-slate-300 font-bold hidden sm:inline">|</span>

            {/* Visibility Tabs */}
            <button
              onClick={() => {
                sound.playClick();
                setFilterVisibility("ALL");
              }}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-black border-2 border-black transition-all",
                filterVisibility === "ALL"
                  ? "bg-[#C7F284] text-black shadow-[2px_2px_0px_#000]"
                  : "bg-white text-slate-700 hover:bg-slate-100"
              )}
            >
              Tất cả quyền
            </button>

            <button
              onClick={() => {
                sound.playClick();
                setFilterVisibility("PUBLIC");
              }}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-black border-2 border-black transition-all flex items-center gap-1",
                filterVisibility === "PUBLIC"
                  ? "bg-[#C7F284] text-black shadow-[2px_2px_0px_#000]"
                  : "bg-white text-slate-700 hover:bg-slate-100"
              )}
            >
              <Globe className="w-3 h-3" /> Công khai
            </button>

            <button
              onClick={() => {
                sound.playClick();
                if (!user) {
                  openAuthModal("LOGIN");
                  return;
                }
                setFilterVisibility("PRIVATE");
              }}
              className={cn(
                "px-3 py-1.5 rounded-full text-xs font-black border-2 border-black transition-all flex items-center gap-1",
                filterVisibility === "PRIVATE"
                  ? "bg-[#FFA39E] text-black shadow-[2px_2px_0px_#000]"
                  : "bg-white text-slate-700 hover:bg-slate-100"
              )}
            >
              <Lock className="w-3 h-3" /> Bộ câu hỏi của tôi {!user && "(🔒)"}
            </button>
          </div>

          {/* Search box */}
          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm bộ câu hỏi..."
              className="w-full pl-8 pr-3 py-1.5 rounded-full bg-white border-2 border-black text-xs font-bold focus:outline-none"
            />
          </div>
        </div>

        {/* Quizzes Grid */}
        {isLoading ? (
          <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
            <Loader2 className="w-6 h-6 animate-spin text-black" />
            <span className="text-xs font-bold">Đang tải bộ câu hỏi từ máy chủ...</span>
          </div>
        ) : filteredQuizzes.length === 0 ? (
          <div className="bg-white p-8 rounded-3xl border-2 border-black shadow-[3px_4px_0px_#000] text-center flex flex-col items-center gap-3">
            <span className="text-3xl">📂</span>
            <h3 className="text-sm font-black text-slate-900">Chưa có bộ câu hỏi nào phù hợp</h3>
            <p className="text-xs text-slate-500 max-w-sm">
              {filterVisibility === "PRIVATE" && !user
                ? "Đăng nhập để xem và lưu các bộ câu hỏi riêng tư của bạn."
                : "Hãy tạo bộ câu hỏi mới hoặc sử dụng tính năng tạo đề bằng AI."}
            </p>
            {filterVisibility === "PRIVATE" && !user ? (
              <button
                onClick={() => openAuthModal("LOGIN")}
                className="px-5 py-2 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] flex items-center gap-1.5"
              >
                <LogIn className="w-3.5 h-3.5" /> Đăng nhập ngay
              </button>
            ) : (
              <Link
                href="/rooms/create"
                className="px-5 py-2 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] flex items-center gap-1.5"
              >
                <Plus className="w-3.5 h-3.5" /> Tạo bộ câu hỏi ngay
              </Link>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredQuizzes.map((quiz) => {
              const isStandard = quiz.format === "STANDARD";
              const isHostingThis = hostingQuizId === quiz.id;

              return (
                <div
                  key={quiz.id}
                  className="bg-white rounded-3xl p-5 border-[2.5px] border-black shadow-[3px_4px_0px_#000] flex flex-col justify-between gap-4"
                >
                  <div>
                    {/* Tags */}
                    <div className="flex items-center justify-between mb-2 gap-2">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            "text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-black",
                            isStandard ? "bg-[#FF8E8E] text-black" : "bg-[#FFB74D] text-black"
                          )}
                        >
                          {isStandard ? "Trắc nghiệm" : "Olympia"}
                        </span>
                        <span
                          className={cn(
                            "text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-black flex items-center gap-1",
                            quiz.isPublic
                              ? "bg-slate-100 text-slate-700"
                              : "bg-[#FFA39E] text-black"
                          )}
                        >
                          {quiz.isPublic ? (
                            <>
                              <Globe className="w-2.5 h-2.5" /> Công khai
                            </>
                          ) : (
                            <>
                              <Lock className="w-2.5 h-2.5" /> Riêng tư
                            </>
                          )}
                        </span>
                      </div>

                      <span className="text-[11px] font-mono font-bold text-slate-400">
                        {quiz.questions?.length || 0} câu
                      </span>
                    </div>

                    <h3 className="text-sm font-black text-slate-900 leading-snug mb-1">
                      {quiz.title}
                    </h3>
                    <p className="text-xs text-slate-500 line-clamp-1 mb-2">{quiz.topic}</p>

                    <div className="text-[11px] font-bold text-slate-400 flex items-center gap-2">
                      <span>{quiz.timePerQuestion || 20}s/câu</span>
                      <span>•</span>
                      <span>{quiz.difficulty || "Trung bình"}</span>
                    </div>
                  </div>

                  {/* Action Buttons: Primary 2-column CTAs + Clean Secondary Utility Row */}
                  <div className="pt-3 border-t-2 border-slate-100 flex flex-col gap-2">
                    {/* Primary Actions: Equal-width 2-column grid */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => handleHostLobby(quiz)}
                        disabled={isHostingThis}
                        className="w-full py-2 px-3 rounded-xl bg-[#183A37] hover:bg-[#1f4b47] text-white font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-60"
                        title="Tạo phòng chờ để chia sẻ PIN và mời người chơi"
                      >
                        {isHostingThis ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#FFB74D] shrink-0" />
                        ) : (
                          <Users className="w-3.5 h-3.5 text-[#FFB74D] shrink-0" />
                        )}
                        <span>Mở phòng</span>
                      </button>

                      <Link
                        href={`/room/${quiz.id}`}
                        onClick={() => sound.playClick()}
                        className={cn(
                          "w-full py-2 px-3 rounded-xl font-black text-xs border-2 border-black text-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center justify-center gap-1.5 whitespace-nowrap",
                          isStandard
                            ? "bg-[#C7F284] hover:bg-[#b8eb6a]"
                            : "bg-[#FFB74D] hover:bg-[#ffa726]"
                        )}
                      >
                        <Play className="w-3.5 h-3.5 fill-black shrink-0" />
                        <span>Chơi ngay</span>
                      </Link>
                    </div>

                    {/* Secondary Utility Bar: Edit, Clone, Delete */}
                    <div className="flex items-center justify-between pt-0.5">
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => handleEditQuiz(quiz)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-amber-100 text-slate-700 hover:text-amber-950 font-bold text-[11px] border border-slate-300 hover:border-black transition-all flex items-center gap-1 whitespace-nowrap"
                          title={quiz.userId === user?.id ? "Chỉnh sửa bộ câu hỏi này" : "Nhân bản để sửa bộ câu hỏi"}
                        >
                          <Pencil className="w-3 h-3 shrink-0" />
                          <span>Sửa</span>
                        </button>

                        <button
                          onClick={() => handleCloneQuiz(quiz)}
                          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-black font-bold text-[11px] border border-slate-300 hover:border-black transition-all flex items-center gap-1 whitespace-nowrap"
                          title={user ? "Nhân bản để tạo bộ câu hỏi mới" : "Cần đăng nhập để nhân bản bộ đề"}
                        >
                          <Copy className="w-3 h-3 shrink-0" />
                          <span>Nhân bản</span>
                        </button>
                      </div>

                      {quiz.userId === user?.id && (
                        <button
                          onClick={() => handleDeleteQuiz(quiz.id)}
                          className="px-2 py-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 font-bold text-[11px] transition-colors flex items-center gap-1 shrink-0"
                          title="Xóa bộ câu hỏi khỏi tài khoản"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Xóa</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        <AIGeneratorModal
          isOpen={showAIModal}
          onClose={() => setShowAIModal(false)}
          onRoomCreated={() => loadQuizzes()}
        />
      </div>
    </div>
  );
}
