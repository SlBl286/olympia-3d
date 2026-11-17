"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { QuizFormat } from "@/features/rooms/types";
import { AIGeneratorModal } from "@/features/ai/components/AIGeneratorModal";
import { sound } from "@/lib/sound";
import {
  Sparkles,
  Plus,
  Search,
  Key,
  Flame,
  Award,
  Users,
  Clock,
  ArrowRight,
  Bot,
  Play,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";

export default function RoomsPage() {
  const router = useRouter();
  const rooms = useRoomStore((s) => s.rooms);
  const deleteRoom = useRoomStore((s) => s.deleteRoom);
  const getRoomByCode = useRoomStore((s) => s.getRoomByCode);

  const [pinCode, setPinCode] = useState("");
  const [filterFormat, setFilterFormat] = useState<string>("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [showAIModal, setShowAIModal] = useState(false);

  const filteredRooms = rooms.filter((r) => {
    const matchesFormat = filterFormat === "ALL" || r.format === filterFormat;
    const matchesSearch =
      r.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.topic.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.code.includes(searchQuery);
    return matchesFormat && matchesSearch;
  });

  const handleJoinByPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pinCode.trim()) return;

    sound.playClick();
    const found = getRoomByCode(pinCode.trim());
    if (found) {
      sound.playCorrect();
      router.push(`/room/${found.id}`);
    } else {
      sound.playWrong();
      alert("Không tìm thấy phòng thi với mã PIN này. Vui lòng kiểm tra lại!");
    }
  };

  return (
    <div className="flex-1 bg-slate-50 py-10 px-4">
      <div className="max-w-6xl mx-auto flex flex-col gap-8">
        {/* Header & Quick Action */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 border-b border-slate-200 pb-8">
          <div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-bold mb-2">
              <Flame className="w-3.5 h-3.5 text-rose-500" /> Sảnh Phòng Thi 2D (Quizizz Style)
            </div>
            <h1 className="text-3xl font-black text-slate-900 tracking-tight">
              PHÒNG THI & BỘ ĐỀ TRẮC NGHIỆM
            </h1>
            <p className="text-sm text-slate-500">
              Chọn phòng thi theo Kiểu Bình Thường hoặc Format Olympia, hoặc tạo đề mới bằng DeepSeek AI.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={() => {
                sound.playClick();
                setShowAIModal(true);
              }}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-sky-500 via-indigo-600 to-amber-500 text-white font-black text-sm shadow-lg shadow-sky-500/25 hover:scale-105 transition-all"
            >
              <Bot className="w-4 h-4" /> Sinh đề AI DeepSeek
            </button>

            <Link
              href="/rooms/create"
              onClick={() => sound.playClick()}
              className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-sm border border-slate-200 shadow-sm transition-all"
            >
              <Plus className="w-4 h-4 text-slate-500" /> Tạo phòng thủ công
            </Link>
          </div>
        </div>

        {/* Enter PIN Code Box (Quizizz / Kahoot Style) */}
        <div className="w-full bg-gradient-to-r from-sky-500 via-indigo-600 to-amber-500 rounded-3xl p-6 sm:p-8 text-white shadow-xl flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="flex flex-col text-center sm:text-left">
            <span className="text-xs font-bold uppercase tracking-widest text-sky-200 mb-1">
              Tham gia nhanh bằng mã PIN
            </span>
            <h3 className="text-xl sm:text-2xl font-black">Nhập mã phòng thi 6 số</h3>
            <p className="text-xs text-sky-100 mt-1">
              Nhập mã game PIN do giáo viên hoặc chủ phòng cung cấp để vào thi ngay.
            </p>
          </div>

          <form onSubmit={handleJoinByPin} className="flex items-center gap-2 w-full sm:w-auto">
            <input
              type="text"
              maxLength={6}
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
              placeholder="VD: 202688"
              className="w-full sm:w-44 px-4 py-3 rounded-2xl bg-white text-slate-900 font-black text-base text-center uppercase tracking-widest shadow-inner focus:outline-none focus:ring-4 focus:ring-white/40"
            />
            <button
              type="submit"
              className="px-6 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-black text-sm shadow-md transition-all shrink-0 hover:scale-105"
            >
              Vào thi
            </button>
          </form>
        </div>

        {/* Filters & Search */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          {/* Format Tabs */}
          <div className="flex items-center gap-2 w-full sm:w-auto overflow-x-auto no-scrollbar">
            {[
              { id: "ALL", label: "Tất cả phòng" },
              { id: "STANDARD", label: "Kiểu Bình Thường (2D Quiz)" },
              { id: "OLYMPIA", label: "Format Olympia (4 Vòng)" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  sound.playClick();
                  setFilterFormat(tab.id);
                }}
                className={cn(
                  "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0",
                  filterFormat === tab.id
                    ? "bg-sky-500 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm theo tên, chủ đề, mã PIN..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        {/* Rooms Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredRooms.map((room) => {
            const isStandard = room.format === "STANDARD";

            return (
              <div
                key={room.id}
                className="bg-white rounded-3xl p-6 border border-slate-200 shadow-sm hover:border-sky-300 hover:shadow-md transition-all flex flex-col justify-between gap-4 group"
              >
                <div>
                  {/* Top Badges */}
                  <div className="flex items-center justify-between mb-3">
                    <span
                      className={cn(
                        "text-[10px] font-black uppercase px-2.5 py-1 rounded-full flex items-center gap-1",
                        isStandard
                          ? "bg-rose-50 text-rose-700 border border-rose-200"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      )}
                    >
                      {isStandard ? (
                        <>
                          <Flame className="w-3 h-3 text-rose-500" /> Kiểu Bình Thường
                        </>
                      ) : (
                        <>
                          <Award className="w-3 h-3 text-amber-600" /> Format Olympia
                        </>
                      )}
                    </span>

                    <span className="text-xs font-mono font-black text-slate-500 bg-slate-100 px-2.5 py-0.5 rounded-lg">
                      PIN: {room.code}
                    </span>
                  </div>

                  {/* Title & Topic */}
                  <h3 className="text-base font-black text-slate-900 group-hover:text-sky-600 transition-colors leading-snug mb-1">
                    {room.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-2 mb-3">{room.topic}</p>

                  {/* Metrics */}
                  <div className="grid grid-cols-3 gap-2 py-3 px-3.5 bg-slate-50 rounded-2xl border border-slate-100 text-center">
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Số câu</div>
                      <div className="text-xs font-black text-slate-800">
                        {room.questions.length} câu
                      </div>
                    </div>
                    <div className="border-x border-slate-200">
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Thời gian</div>
                      <div className="text-xs font-black text-slate-800">
                        {room.timePerQuestion}s/câu
                      </div>
                    </div>
                    <div>
                      <div className="text-[10px] text-slate-400 font-bold uppercase">Độ khó</div>
                      <div className="text-xs font-black text-slate-800">{room.difficulty}</div>
                    </div>
                  </div>
                </div>

                {/* Bottom Actions */}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    onClick={() => {
                      if (confirm("Bạn có chắc chắn muốn xóa phòng thi này?")) {
                        sound.playClick();
                        deleteRoom(room.id);
                      }
                    }}
                    className="p-2 text-slate-400 hover:text-rose-500 hover:bg-rose-50 rounded-xl transition-colors"
                    title="Xóa phòng thi"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <Link
                    href={`/room/${room.id}`}
                    onClick={() => sound.playClick()}
                    className={cn(
                      "flex items-center gap-1.5 px-4 py-2 rounded-xl text-white font-bold text-xs shadow transition-transform hover:scale-105",
                      isStandard ? "bg-sky-500 hover:bg-sky-600" : "bg-amber-500 hover:bg-amber-600"
                    )}
                  >
                    <Play className="w-3.5 h-3.5" /> Bắt đầu thi <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        {/* AI Generator Modal */}
        <AIGeneratorModal isOpen={showAIModal} onClose={() => setShowAIModal(false)} />
      </div>
    </div>
  );
}

