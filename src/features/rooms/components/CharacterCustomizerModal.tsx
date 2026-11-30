"use client";

import React, { useState } from "react";
import {
  X,
  Shuffle,
  Palette,
  ZoomIn,
  ZoomOut,
  Trash2,
  RotateCcw,
  Sliders,
  Sparkles,
  EyeOff,
} from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";
import {
  AvatarConfig,
  DEFAULT_AVATAR_CONFIG,
  BG_COLORS,
  SKIN_TONES,
  AvatarDisplay,
  serializeAvatar,
  parseAvatar,
} from "./AvatarDisplay";

// Catalog previews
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

type CategoryType = "BODIES" | "HATS" | "HAIRS" | "EYES" | "MOUTHS" | "SKIN";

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
    if (parsed) return parsed;
    if (typeof window !== "undefined") {
      const saved = localStorage.getItem("olympia_custom_avatar");
      const fromSaved = parseAvatar(saved || undefined);
      if (fromSaved) return fromSaved;
    }
    return DEFAULT_AVATAR_CONFIG;
  });

  const [history, setHistory] = useState<AvatarConfig[]>([config]);
  const [zoomScale, setZoomScale] = useState(1);
  const [showAccessories, setShowAccessories] = useState(false); // Mặc định ẩn để ngắm outfit
  const [activeCategory, setActiveCategory] = useState<CategoryType>("BODIES");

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
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("olympia_custom_avatar", serialized);
      } catch {}
    }
    onSave(name.trim() || "Thí sinh", serialized);
    onClose();
  };

  const getActiveCatalog = () => {
    switch (activeCategory) {
      case "BODIES":
        return BODIES_CATALOG;
      case "HATS":
        return HATS_CATALOG;
      case "HAIRS":
        return HAIRS_CATALOG;
      case "EYES":
        return EYES_CATALOG;
      case "MOUTHS":
        return MOUTHS_CATALOG;
      default:
        return BODIES_CATALOG;
    }
  };

  const getActiveSelectedId = () => {
    switch (activeCategory) {
      case "BODIES":
        return config.body;
      case "HATS":
        return config.hat;
      case "HAIRS":
        return config.hair;
      case "EYES":
        return config.eyes;
      case "MOUTHS":
        return config.mouth;
      default:
        return config.body;
    }
  };

  const handleSelectCatalogItem = (id: number) => {
    sound.playClick();
    switch (activeCategory) {
      case "BODIES":
        updateConfig({ body: id });
        break;
      case "HATS":
        updateConfig({ hat: id });
        break;
      case "HAIRS":
        updateConfig({ hair: id });
        break;
      case "EYES":
        updateConfig({ eyes: id });
        break;
      case "MOUTHS":
        updateConfig({ mouth: id });
        break;
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 select-none animate-scaleUp">
      {/* Modal Container */}
      <div className="w-full max-w-xl bg-[#141738] text-white rounded-3xl border-[3.5px] border-black shadow-[6px_8px_0px_#000] flex flex-col overflow-hidden relative max-h-[92vh]">
        {/* --- 1. TOP HEADER: Clear, PIN code, Done --- */}
        <div className="w-full px-5 py-3.5 bg-[#0D0F26] border-b-2 border-black flex items-center justify-between shrink-0">
          <button
            type="button"
            onClick={handleClear}
            className="px-5 py-1.5 rounded-full bg-[#B34055] hover:bg-[#c94b63] text-white font-black text-xs sm:text-sm border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
          >
            Clear
          </button>

          <div className="flex flex-col items-center">
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">
              PIN code:
            </span>
            <span className="text-xl sm:text-2xl font-black font-mono tracking-widest text-[#A3E635] drop-shadow leading-tight">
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
        <div className="w-full pt-3 px-6 flex justify-center shrink-0">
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

        {/* --- 3. MAIN ARENA: CLEAN NON-OVERLAPPING STAGE --- */}
        <div
          className={cn(
            "w-full flex-1 px-3 sm:px-6 py-2 flex flex-col items-center overflow-y-auto min-h-[350px]",
            !showAccessories ? "justify-center" : "justify-start gap-1 sm:gap-2"
          )}
        >
          {/* AVATAR DISPLAY (Always unobstructed) */}
          <div
            onClick={() => {
              if (!showAccessories) {
                sound.playClick();
                setShowAccessories(true);
              }
            }}
            className={cn(
              "flex flex-col items-center justify-center transition-all duration-300 shrink-0",
              !showAccessories ? "my-auto cursor-pointer py-4" : "py-2 sm:py-3 mb-2"
            )}
            style={{
              transform: `scale(${!showAccessories ? zoomScale : Math.min(zoomScale, 1.0)})`,
            }}
          >
            <AvatarDisplay
              avatar={config}
              size={!showAccessories ? "2xl" : "lg"}
              className={cn(
                "transition-all duration-300",
                !showAccessories
                  ? "shadow-[0_0_50px_rgba(163,230,53,0.35)] ring-4 ring-[#A3E635]/60 hover:scale-105"
                  : "shadow-[0_0_24px_rgba(0,0,0,0.6)] ring-2 ring-black"
              )}
            />
            {!showAccessories && (
              <div className="mt-4 flex flex-col items-center gap-1.5 animate-in fade-in slide-in-from-bottom-2 duration-200">
                <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#1C2045] hover:bg-[#2A2F60] border-2 border-black text-xs font-black text-[#A3E635] shadow-[2px_2px_0px_#000] cursor-pointer transition-all hover:scale-105">
                  <Sparkles className="w-3.5 h-3.5 text-[#A3E635]" />
                  <span>Bấm vào nhân vật để mở tủ đồ phụ kiện</span>
                </span>
              </div>
            )}
          </div>

          {/* WARDROBE SECTION (Positioned cleanly below the avatar, with divider line and zero overlapping) */}
          {showAccessories && (
            <div className="w-full max-w-lg flex flex-col items-center gap-2.5 animate-in fade-in slide-in-from-bottom-2 duration-150 shrink-0 pt-3 border-t-2 border-white/10">
              {/* Category Tabs */}
              <div className="flex items-center justify-center gap-1 sm:gap-2 overflow-x-auto py-1 px-1 no-scrollbar w-full">
                {[
                  { id: "BODIES", label: "Trang phục", icon: "🧥" },
                  { id: "HATS", label: "Mũ", icon: "👑" },
                  { id: "HAIRS", label: "Tóc", icon: "💇" },
                  { id: "EYES", label: "Mắt/Kính", icon: "🕶️" },
                  { id: "MOUTHS", label: "Miệng", icon: "😁" },
                  { id: "SKIN", label: "Màu da", icon: "🎨" },
                ].map((tab) => {
                  const isActive = activeCategory === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        sound.playClick();
                        setActiveCategory(tab.id as CategoryType);
                      }}
                      className={cn(
                        "px-2 sm:px-2.5 py-1.5 rounded-xl text-[11px] sm:text-xs font-black border-2 border-black transition-all flex items-center gap-1 shrink-0",
                        isActive
                          ? "bg-[#FEF08A] text-black shadow-[2px_2px_0px_#000] ring-2 ring-[#A3E635]"
                          : "bg-[#1E234B] text-slate-300 hover:bg-[#2A3066] border-white/10 active:scale-95"
                      )}
                    >
                      <span>{tab.icon}</span>
                      <span>{tab.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Items Grid for Active Category */}
              {activeCategory === "SKIN" ? (
                /* Skin tones row */
                <div className="flex items-center justify-center gap-3 py-2">
                  {SKIN_TONES.map((color, idx) => {
                    const isSelected = config.skin === idx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          sound.playClick();
                          updateConfig({ skin: idx });
                        }}
                        className={cn(
                          "w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border-2 border-black shadow-[2px_2px_0px_#000] transition-all",
                          isSelected
                            ? "scale-115 ring-3 ring-[#A3E635] shadow-[3px_3px_0px_#000]"
                            : "hover:scale-105 opacity-80 hover:opacity-100"
                        )}
                        style={{ backgroundColor: color }}
                        title={`Tông da ${idx + 1}`}
                      />
                    );
                  })}
                </div>
              ) : (
                /* Accessory items grid */
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 w-full justify-items-center py-1">
                  {getActiveCatalog().map((item) => {
                    const isSelected = getActiveSelectedId() === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        title={item.label}
                        onClick={() => handleSelectCatalogItem(item.id)}
                        className={cn(
                          "w-12 h-14 sm:w-14 sm:h-16 rounded-2xl border-2 border-black flex flex-col items-center justify-center p-1 transition-all",
                          isSelected
                            ? "bg-[#FEF08A] text-black scale-105 shadow-[2px_2px_0px_#000] ring-2 ring-[#A3E635]"
                            : "bg-[#FFF8E7] hover:bg-white text-black shadow-[1.5px_1.5px_0px_#000] active:scale-95"
                        )}
                      >
                        <span className="text-xl sm:text-2xl leading-none">{item.icon}</span>
                        <span className="text-[8px] font-bold text-slate-700 truncate max-w-[44px] leading-tight mt-1">
                          {item.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* --- 4. BOTTOM ACTION DOCK --- */}
        <div className="w-full pb-4 pt-1 flex justify-center shrink-0">
          <div className="flex items-center gap-1.5 sm:gap-2 p-1.5 rounded-2xl bg-[#0D0F26] border-2 border-black shadow-[3px_3px_0px_#000]">
            {/* 1. Shuffle / Random */}
            <button
              type="button"
              onClick={handleRandomize}
              title="Phối ngẫu nhiên (Shuffle)"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFFDF5] text-black border-2 border-black shadow-[1px_1px_0px_#000] flex items-center justify-center hover:bg-amber-200 active:scale-95 transition-all"
            >
              <Shuffle className="w-4 h-4 sm:w-5 sm:h-5 text-amber-600" />
            </button>

            {/* 2. Color Palette (Cycle Background) */}
            <button
              type="button"
              onClick={handleCycleBg}
              title="Đổi màu nền avatar"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#20B2AA] text-white border-2 border-black shadow-[1px_1px_0px_#000] flex items-center justify-center hover:brightness-110 active:scale-95 transition-all"
            >
              <Palette className="w-4 h-4 sm:w-5 sm:h-5 text-white" />
            </button>

            {/* 3. Zoom In */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setZoomScale((z) => Math.min(1.25, z + 0.1));
              }}
              title="Phóng to"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFFDF5] text-black border-2 border-black shadow-[1px_1px_0px_#000] flex items-center justify-center hover:bg-slate-200 active:scale-95 transition-all"
            >
              <ZoomIn className="w-4 h-4 sm:w-5 sm:h-5 text-slate-800" />
            </button>

            {/* 4. Zoom Out */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setZoomScale((z) => Math.max(0.75, z - 0.1));
              }}
              title="Thu nhỏ"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFFDF5] text-black border-2 border-black shadow-[1px_1px_0px_#000] flex items-center justify-center hover:bg-slate-200 active:scale-95 transition-all"
            >
              <ZoomOut className="w-4 h-4 sm:w-5 sm:h-5 text-slate-800" />
            </button>

            {/* 5. Trash / Clear */}
            <button
              type="button"
              onClick={handleReset}
              title="Đặt lại về mặc định"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFFDF5] text-black border-2 border-black shadow-[1px_1px_0px_#000] flex items-center justify-center hover:bg-rose-100 active:scale-95 transition-all"
            >
              <Trash2 className="w-4 h-4 sm:w-5 sm:h-5 text-rose-600" />
            </button>

            {/* 6. Undo */}
            <button
              type="button"
              onClick={handleUndo}
              title="Hoàn tác (Undo)"
              className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-[#FFFDF5] text-black border-2 border-black shadow-[1px_1px_0px_#000] flex items-center justify-center hover:bg-sky-100 active:scale-95 transition-all"
            >
              <RotateCcw className="w-4 h-4 sm:w-5 sm:h-5 text-sky-600" />
            </button>

            {/* 7. Toggle Accessories (Show/Hide menu for outfit preview) */}
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setShowAccessories(!showAccessories);
              }}
              title={showAccessories ? "Ẩn menu phụ kiện (Ngắm outfit)" : "Mở tủ đồ phụ kiện"}
              className={cn(
                "w-9 h-9 sm:w-10 sm:h-10 rounded-xl text-black border-2 border-black shadow-[1px_1px_0px_#000] flex items-center justify-center active:scale-95 transition-all",
                showAccessories
                  ? "bg-[#FFFDF5] hover:bg-amber-100"
                  : "bg-[#A3E635] hover:bg-[#84cc16] ring-2 ring-white/60 animate-pulse"
              )}
            >
              {showAccessories ? (
                <EyeOff className="w-4 h-4 sm:w-5 sm:h-5 text-slate-800" />
              ) : (
                <Sliders className="w-4 h-4 sm:w-5 sm:h-5 text-black" />
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

