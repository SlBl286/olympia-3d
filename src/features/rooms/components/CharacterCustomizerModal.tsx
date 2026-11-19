"use client";

import React, { useState } from "react";
import {
  X,
  ChevronLeft,
  ChevronRight,
  Shuffle,
  Palette,
  ZoomIn,
  ZoomOut,
  Trash2,
  RotateCcw,
} from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import {
  AvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  BG_COLORS,
  AvatarDisplay,
  serializeAvatar,
  parseAvatar,
} from "./AvatarDisplay";

// Catalog previews for the 5 rows
const HATS_CATALOG = [
  { id: 0, label: "Trống", icon: "🚫" },
  { id: 1, label: "Thủy thủ", icon: "⚓" },
  { id: 2, label: "Vương miện", icon: "👑" },
  { id: 3, label: "Phù thủy", icon: "🧙" },
  { id: 4, label: "Nơ đỏ", icon: "🎀" },
  { id: 5, label: "Mũ Fez", icon: "🎩" },
  { id: 6, label: "Mũ ảo thuật", icon: "🎩" },
  { id: 7, label: "Tốt nghiệp", icon: "🎓" },
  { id: 8, label: "Vòng thiên thần", icon: "😇" },
];

const HAIRS_CATALOG = [
  { id: 0, label: "Mái ngố nâu", icon: "👩" },
  { id: 1, label: "Nhím xanh", icon: "🦔" },
  { id: 2, label: "Đuôi ngựa hồng", icon: "👱‍♀️" },
  { id: 3, label: "Afro đen", icon: "👨‍🦱" },
  { id: 4, label: "Cắt ngắn", icon: "👦" },
  { id: 5, label: "Vàng anime", icon: "👱" },
  { id: 6, label: "Tai mèo", icon: "🐱" },
  { id: 7, label: "Trọc", icon: "👨‍🦲" },
];

const EYES_CATALOG = [
  { id: 0, label: "Mắt hoạt hình", icon: "👀" },
  { id: 1, label: "Kính cận", icon: "👓" },
  { id: 2, label: "Kính ngôi sao", icon: "⭐" },
  { id: 3, label: "Mặt nạ", icon: "🎭" },
  { id: 4, label: "Kính râm ngầu", icon: "🕶️" },
  { id: 5, label: "Mắt Cyclops", icon: "👁️" },
  { id: 6, label: "Chớp mắt", icon: "😉" },
  { id: 7, label: "Mắt rực lửa", icon: "🔥" },
];

const MOUTHS_CATALOG = [
  { id: 0, label: "Cười tươi", icon: "😁" },
  { id: 1, label: "Răng nanh", icon: "🧛" },
  { id: 2, label: "Ăn burger", icon: "🍔" },
  { id: 3, label: "Lè lưỡi cún", icon: "🐶" },
  { id: 4, label: "Sún răng", icon: "🦷" },
  { id: 5, label: "Cười lớn", icon: "😃" },
  { id: 6, label: "Huýt sáo", icon: "😗" },
  { id: 7, label: "Miệng mèo", icon: "🐱" },
];

const BODIES_CATALOG = [
  { id: 0, label: "Áo Hoodie", icon: "🧥" },
  { id: 1, label: "Siêu nhân", icon: "🦸" },
  { id: 2, label: "Slime xanh", icon: "🟢" },
  { id: 3, label: "Bộ đồ ong", icon: "🐝" },
  { id: 4, label: "Quả bí ngô", icon: "🎃" },
  { id: 5, label: "Nhà vô địch", icon: "🥇" },
  { id: 6, label: "Người máy", icon: "🤖" },
  { id: 7, label: "Áo pháp sư", icon: "🧙‍♂️" },
];

interface CharacterCustomizerModalProps {
  initialName: string;
  initialAvatar?: string;
  pinCode: string;
  onSave: (name: string, avatarCode: string) => void;
  onClose: () => void;
}

export const CharacterCustomizerModal: React.FC<CharacterCustomizerModalProps> = ({
  initialName,
  initialAvatar,
  pinCode,
  onSave,
  onClose,
}) => {
  const [name, setName] = useState(initialName || "Thí sinh");

  const [config, setConfig] = useState<AvatarConfig>(() => {
    const parsed = parseAvatar(initialAvatar);
    return parsed || DEFAULT_AVATAR_CONFIG;
  });

  const [history, setHistory] = useState<AvatarConfig[]>([config]);
  const [zoomScale, setZoomScale] = useState(1);

  // Pagination index for 5 rows
  const [hatsPage, setHatsPage] = useState(0);
  const [hairsPage, setHairsPage] = useState(0);
  const [eyesPage, setEyesPage] = useState(0);
  const [mouthsPage, setMouthsPage] = useState(0);
  const [bodiesPage, setBodiesPage] = useState(0);

  const ITEMS_PER_ROW = 6;

  const updateConfig = (patch: Partial<AvatarConfig>) => {
    sound.playClick();
    setConfig((prev) => {
      const next = { ...prev, ...patch };
      setHistory((h) => [...h.slice(-10), next]);
      return next;
    });
  };

  const handleRandomize = () => {
    sound.playCorrect();
    const randomConfig: AvatarConfig = {
      hat: Math.floor(Math.random() * HATS_CATALOG.length),
      hair: Math.floor(Math.random() * HAIRS_CATALOG.length),
      eyes: Math.floor(Math.random() * EYES_CATALOG.length),
      mouth: Math.floor(Math.random() * MOUTHS_CATALOG.length),
      body: Math.floor(Math.random() * BODIES_CATALOG.length),
      skin: Math.floor(Math.random() * 6),
      bg: BG_COLORS[Math.floor(Math.random() * BG_COLORS.length)],
    };
    setConfig(randomConfig);
    setHistory((h) => [...h.slice(-10), randomConfig]);
  };

  const handleCycleBg = () => {
    sound.playClick();
    const currentIdx = BG_COLORS.indexOf(config.bg);
    const nextIdx = (currentIdx + 1) % BG_COLORS.length;
    updateConfig({ bg: BG_COLORS[nextIdx] });
  };

  const handleReset = () => {
    sound.playClick();
    setConfig(DEFAULT_AVATAR_CONFIG);
  };

  const handleUndo = () => {
    sound.playClick();
    if (history.length > 1) {
      const prev = history[history.length - 2];
      setHistory((h) => h.slice(0, -1));
      setConfig(prev);
    }
  };

  const handleClear = () => {
    sound.playClick();
    setName("");
  };

  const handleDone = () => {
    sound.playCorrect();
    const serialized = serializeAvatar(config);
    onSave(name.trim() || "Thí sinh", serialized);
    onClose();
  };

  // Helper row paginator
  const getVisibleItems = <T,>(list: T[], page: number) => {
    const start = page * ITEMS_PER_ROW;
    let slice = list.slice(start, start + ITEMS_PER_ROW);
    if (slice.length < ITEMS_PER_ROW && list.length > ITEMS_PER_ROW) {
      // wrap around
      slice = [...slice, ...list.slice(0, ITEMS_PER_ROW - slice.length)];
    }
    return slice;
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 select-none animate-scaleUp">
      {/* Modal Container */}
      <div className="w-full max-w-xl bg-[#141738] text-white rounded-3xl border-[3.5px] border-black shadow-[6px_8px_0px_#000] flex flex-col overflow-hidden relative max-h-[95vh]">
        {/* --- 1. TOP HEADER: Clear, PIN code, Done --- */}
        <div className="w-full px-5 py-3.5 bg-[#0D0F26] border-b-2 border-black flex items-center justify-between">
          <button
            type="button"
            onClick={handleClear}
            className="px-5 py-1.5 rounded-full bg-[#B34055] hover:bg-[#c94b63] text-white font-black text-xs sm:text-sm border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
          >
            Clear
          </button>

          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">
              PIN code:
            </span>
            <span className="text-xl sm:text-2xl font-black font-mono tracking-widest text-[#A3E635] drop-shadow">
              {pinCode}
            </span>
          </div>

          <button
            type="button"
            onClick={handleDone}
            className="px-6 py-1.5 rounded-full bg-[#10B981] hover:bg-[#059669] text-white font-black text-xs sm:text-sm border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
          >
            Done
          </button>
        </div>

        {/* --- 2. NAME INPUT BOX --- */}
        <div className="w-full pt-4 px-6 flex justify-center">
          <div className="relative w-full max-w-xs">
            <input
              type="text"
              maxLength={24}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Tên của bạn..."
              className="w-full px-4 py-2 pr-9 rounded-2xl bg-[#25284B] border-2 border-black text-white font-black text-center text-sm sm:text-base placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#A3E635] shadow-[2px_2px_0px_#000]"
            />
            {name && (
              <button
                type="button"
                onClick={() => setName("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-slate-600/80 hover:bg-slate-500 text-white flex items-center justify-center text-xs transition-colors"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>

        {/* --- 3. MAIN ARENA: CENTER PREVIEW + 5 ROWS OF ITEMS --- */}
        <div className="relative w-full flex-1 px-4 sm:px-6 py-3 flex flex-col items-center justify-center overflow-y-auto">
          {/* Centered Large Circular Character Preview (Underneath / Background Center) */}
          <div
            className="absolute z-0 pointer-events-none transition-transform duration-300"
            style={{ transform: `scale(${zoomScale})` }}
          >
            <AvatarDisplay avatar={config} size="xl" className="shadow-[0_0_30px_rgba(0,0,0,0.5)]" />
          </div>

          {/* 5 Rows overlaid across the view with < and > arrows */}
          <div className="relative z-10 w-full flex flex-col gap-2 my-auto">
            {/* ROW 1: HATS / HEADWEAR */}
            {renderRow({
              items: HATS_CATALOG,
              currentId: config.hat,
              page: hatsPage,
              onPageChange: (p) => setHatsPage(p),
              onSelect: (id) => updateConfig({ hat: id }),
            })}

            {/* ROW 2: HAIRSTYLES */}
            {renderRow({
              items: HAIRS_CATALOG,
              currentId: config.hair,
              page: hairsPage,
              onPageChange: (p) => setHairsPage(p),
              onSelect: (id) => updateConfig({ hair: id }),
            })}

            {/* ROW 3: EYES & GLASSES */}
            {renderRow({
              items: EYES_CATALOG,
              currentId: config.eyes,
              page: eyesPage,
              onPageChange: (p) => setEyesPage(p),
              onSelect: (id) => updateConfig({ eyes: id }),
            })}

            {/* ROW 4: MOUTHS */}
            {renderRow({
              items: MOUTHS_CATALOG,
              currentId: config.mouth,
              page: mouthsPage,
              onPageChange: (p) => setMouthsPage(p),
              onSelect: (id) => updateConfig({ mouth: id }),
            })}

            {/* ROW 5: BODIES / OUTFITS */}
            {renderRow({
              items: BODIES_CATALOG,
              currentId: config.body,
              page: bodiesPage,
              onPageChange: (p) => setBodiesPage(p),
              onSelect: (id) => updateConfig({ body: id }),
            })}
          </div>
        </div>

        {/* --- 4. BOTTOM ACTION DOCK (6 BUTTONS MATCHING SCREENSHOT) --- */}
        <div className="w-full pb-4 pt-1 flex justify-center">
          <div className="flex items-center gap-2 p-1.5 rounded-2xl bg-[#0D0F26] border-2 border-black shadow-[3px_3px_0px_#000]">
            {/* 1. Shuffle / Random */}
            <button
              type="button"
              onClick={handleRandomize}
              title="Phối ngẫu nhiên (Shuffle)"
              className="w-10 h-10 rounded-xl bg-[#FFFDF5] text-black border-2 border-black shadow-[1px_1px_0px_#000] flex items-center justify-center hover:bg-amber-200 active:scale-95 transition-all"
            >
              <Shuffle className="w-5 h-5 text-amber-600" />
            </button>

            {/* 2. Color Palette (Cycle Background) */}
            <button
              type="button"
              onClick={handleCycleBg}
              title="Đổi màu nền avatar"
              className="w-10 h-10 rounded-xl bg-[#20B2AA] text-white border-2 border-black shadow-[1px_1px_0px_#000] flex items-center justify-center hover:brightness-110 active:scale-95 transition-all"
            >
              <Palette className="w-5 h-5 text-white" />
            </button>

            {/* 3. Zoom In */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setZoomScale((z) => Math.min(1.25, z + 0.1));
              }}
              title="Phóng to"
              className="w-10 h-10 rounded-xl bg-[#FFFDF5] text-black border-2 border-black shadow-[1px_1px_0px_#000] flex items-center justify-center hover:bg-slate-200 active:scale-95 transition-all"
            >
              <ZoomIn className="w-5 h-5 text-slate-800" />
            </button>

            {/* 4. Zoom Out */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setZoomScale((z) => Math.max(0.75, z - 0.1));
              }}
              title="Thu nhỏ"
              className="w-10 h-10 rounded-xl bg-[#FFFDF5] text-black border-2 border-black shadow-[1px_1px_0px_#000] flex items-center justify-center hover:bg-slate-200 active:scale-95 transition-all"
            >
              <ZoomOut className="w-5 h-5 text-slate-800" />
            </button>

            {/* 5. Trash / Clear */}
            <button
              type="button"
              onClick={handleReset}
              title="Đặt lại về mặc định"
              className="w-10 h-10 rounded-xl bg-[#FFFDF5] text-black border-2 border-black shadow-[1px_1px_0px_#000] flex items-center justify-center hover:bg-rose-100 active:scale-95 transition-all"
            >
              <Trash2 className="w-5 h-5 text-rose-600" />
            </button>

            {/* 6. Undo */}
            <button
              type="button"
              onClick={handleUndo}
              title="Hoàn tác (Undo)"
              className="w-10 h-10 rounded-xl bg-[#FFFDF5] text-black border-2 border-black shadow-[1px_1px_0px_#000] flex items-center justify-center hover:bg-sky-100 active:scale-95 transition-all"
            >
              <RotateCcw className="w-5 h-5 text-sky-600" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

/* --- SUBCOMPONENT: 1 ROW WITH LEFT/RIGHT ARROWS AND 6 CARDS --- */

interface RowProps {
  items: Array<{ id: number; label: string; icon: string }>;
  currentId: number;
  page: number;
  onPageChange: (newPage: number) => void;
  onSelect: (id: number) => void;
}

function renderRow({ items, currentId, page, onPageChange, onSelect }: RowProps) {
  const maxPages = Math.ceil(items.length / 6);
  const start = (page % maxPages) * 6;
  const visible = items.slice(start, start + 6);
  if (visible.length < 6) {
    visible.push(...items.slice(0, 6 - visible.length));
  }

  return (
    <div className="flex items-center justify-center gap-1.5 sm:gap-2 w-full">
      {/* Left Arrow */}
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          onPageChange((page - 1 + maxPages) % maxPages);
        }}
        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#1C2045]/80 hover:bg-[#2A2F60] text-slate-300 flex items-center justify-center border border-white/10 active:scale-90 transition-all shrink-0"
      >
        <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
      </button>

      {/* 6 Cards */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {visible.map((it) => {
          const isSelected = it.id === currentId;
          return (
            <button
              key={it.id}
              type="button"
              title={it.label}
              onClick={() => onSelect(it.id)}
              className={cn(
                "w-10 h-10 sm:w-12 sm:h-12 rounded-2xl border-2 flex items-center justify-center text-xl sm:text-2xl transition-all",
                isSelected
                  ? "bg-[#FEF08A] border-black scale-110 shadow-[2px_2px_0px_#000] ring-2 ring-[#A3E635] z-10"
                  : "bg-[#FFF8E7] hover:bg-[#FFF] border-black shadow-[1.5px_1.5px_0px_#000] active:scale-95"
              )}
            >
              <span>{it.icon}</span>
            </button>
          );
        })}
      </div>

      {/* Right Arrow */}
      <button
        type="button"
        onClick={() => {
          sound.playClick();
          onPageChange((page + 1) % maxPages);
        }}
        className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-[#1C2045]/80 hover:bg-[#2A2F60] text-slate-300 flex items-center justify-center border border-white/10 active:scale-90 transition-all shrink-0"
      >
        <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
      </button>
    </div>
  );
}
