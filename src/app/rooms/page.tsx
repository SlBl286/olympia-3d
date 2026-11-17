"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { AIGeneratorModal } from "@/features/ai/components/AIGeneratorModal";
import { sound } from "@/lib/sound";
import { Plus, Search, Flame, Award, Play, Trash2, Bot } from "lucide-react";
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
      alert("Mã PIN không tồn tại!");
    }
  };

  return (
    <div className="flex-1 bg-[#FDFBF7] py-8 px-4">
      <div className="max-w-5xl mx-auto flex flex-col gap-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b-2 border-black pb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              PHÒNG THI
            </h1>
            <p className="text-xs text-slate-500 font-medium">Chọn phòng hoặc nhập mã PIN để vào thi.</p>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                sound.playClick();
                setShowAIModal(true);
              }}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#183A37] text-white font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <Bot className="w-3.5 h-3.5 text-[#FFB74D]" /> Tạo bằng AI
            </button>

            <Link
              href="/rooms/create"
              onClick={() => sound.playClick()}
              className="flex items-center gap-1.5 px-4 py-2 rounded-full bg-white text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-slate-50 active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <Plus className="w-3.5 h-3.5" /> Tạo thủ công
            </Link>
          </div>
        </div>

        {/* Enter PIN Row */}
        <div className="bg-[#FFA39E]/30 p-4 rounded-3xl border-2 border-black shadow-[3px_3px_0px_#000] flex flex-col sm:flex-row items-center justify-between gap-3">
          <span className="text-xs font-black text-black">Vào phòng bằng mã PIN:</span>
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
              className="px-5 py-1.5 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[1px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none"
            >
              Vào
            </button>
          </form>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 w-full sm:w-auto">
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
                  "px-3.5 py-1.5 rounded-full text-xs font-black border-2 border-black transition-all",
                  filterFormat === tab.id
                    ? "bg-[#FFB74D] text-black shadow-[2px_2px_0px_#000]"
                    : "bg-white text-slate-700 hover:bg-slate-100"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:w-60">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm phòng..."
              className="w-full pl-8 pr-3 py-1.5 rounded-full bg-white border-2 border-black text-xs font-bold focus:outline-none"
            />
          </div>
        </div>

        {/* Rooms Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredRooms.map((room) => {
            const isStandard = room.format === "STANDARD";

            return (
              <div
                key={room.id}
                className="bg-white rounded-3xl p-5 border-[2.5px] border-black shadow-[3px_4px_0px_#000] flex flex-col justify-between gap-4"
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span
                      className={cn(
                        "text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-black",
                        isStandard ? "bg-[#FF8E8E] text-black" : "bg-[#FFB74D] text-black"
                      )}
                    >
                      {isStandard ? "Trắc nghiệm" : "Olympia"}
                    </span>
                    <span className="text-[11px] font-mono font-black text-slate-500">
                      PIN: {room.code}
                    </span>
                  </div>

                  <h3 className="text-sm font-black text-slate-900 leading-snug mb-1">
                    {room.title}
                  </h3>
                  <p className="text-xs text-slate-500 line-clamp-1 mb-2">{room.topic}</p>

                  <div className="text-[11px] font-bold text-slate-400 flex items-center gap-2">
                    <span>{room.questions.length} câu</span>
                    <span>•</span>
                    <span>{room.timePerQuestion}s/câu</span>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    onClick={() => {
                      if (confirm("Xóa phòng thi này?")) {
                        sound.playClick();
                        deleteRoom(room.id);
                      }
                    }}
                    className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                    title="Xóa"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>

                  <Link
                    href={`/room/${room.id}`}
                    onClick={() => sound.playClick()}
                    className={cn(
                      "px-4 py-1.5 rounded-full font-black text-xs border-2 border-black text-black shadow-[1px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center gap-1",
                      isStandard ? "bg-[#C7F284]" : "bg-[#FFB74D]"
                    )}
                  >
                    <Play className="w-3 h-3" /> Vào thi
                  </Link>
                </div>
              </div>
            );
          })}
        </div>

        <AIGeneratorModal isOpen={showAIModal} onClose={() => setShowAIModal(false)} />
      </div>
    </div>
  );
}
