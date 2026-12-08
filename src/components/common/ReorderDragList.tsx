"use client";

import React, { useRef, useState } from "react";
import { GripVertical } from "lucide-react";
import { cn } from "@/lib/utils";
import { sound } from "@/lib/sound";

const ITEM_COLORS = [
  "bg-[#FFADAD] text-slate-950", // Coral Red
  "bg-[#9BF6FF] text-slate-950", // Sky Cyan
  "bg-[#FFD6A5] text-slate-950", // Warm Peach
  "bg-[#BDB2FF] text-slate-950", // Soft Lavender
  "bg-[#FDFFB6] text-slate-950", // Lemon Cream
  "bg-[#FFC6FF] text-slate-950", // Pastel Pink
];

interface ReorderDragListProps {
  items: string[];
  originalItems?: string[];
  canInteract: boolean;
  showReveal?: boolean;
  revealedUpTo?: number;
  onReorder: (nextItems: string[]) => void;
}

export const ReorderDragList: React.FC<ReorderDragListProps> = ({
  items,
  originalItems,
  canInteract,
  showReveal = false,
  revealedUpTo = -1,
  onReorder,
}) => {
  const [draggingIdx, setDraggingIdx] = useState<number | null>(null);
  const touchDragIdxRef = useRef<number | null>(null);

  const moveItem = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= items.length || toIdx >= items.length) {
      return;
    }
    sound.playClick();
    const next = [...items];
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    onReorder(next);
  };

  const getItemColorClass = (item: string, fallbackIdx: number) => {
    const source = originalItems && originalItems.length > 0 ? originalItems : items;
    const origIdx = source.indexOf(item);
    const colorIdx = origIdx !== -1 ? origIdx : fallbackIdx;
    return ITEM_COLORS[colorIdx % ITEM_COLORS.length];
  };

  return (
    <div className="flex flex-col gap-2">
      {canInteract && (
        <span className="text-[11px] font-bold text-slate-500">
          ↕️ Kéo thả các thẻ màu để sắp xếp đúng thứ tự:
        </span>
      )}
      <div className="relative w-full" style={{ height: `${items.length * 56}px` }}>
        {items.map((item, idx) => {
          const isCorrectSlot = showReveal && idx <= revealedUpTo;
          const isDragging = draggingIdx === idx;
          const colorClass = isCorrectSlot ? "bg-[#C7F284] text-black" : getItemColorClass(item, idx);

          return (
            <div
              key={item}
              data-reorder-index={idx}
              draggable={canInteract}
              onDragStart={(e) => {
                if (!canInteract) return;
                setDraggingIdx(idx);
                e.dataTransfer.effectAllowed = "move";
              }}
              onDragOver={(e) => {
                if (!canInteract) return;
                e.preventDefault();
                if (draggingIdx !== null && draggingIdx !== idx) {
                  moveItem(draggingIdx, idx);
                  setDraggingIdx(idx);
                }
              }}
              onDragEnd={() => setDraggingIdx(null)}
              onTouchStart={() => {
                if (!canInteract) return;
                touchDragIdxRef.current = idx;
                setDraggingIdx(idx);
              }}
              onTouchMove={(e) => {
                if (!canInteract || touchDragIdxRef.current === null) return;
                const touch = e.touches[0];
                const el = document.elementFromPoint(touch.clientX, touch.clientY);
                const cardEl = el?.closest("[data-reorder-index]");
                if (cardEl) {
                  const toIdx = parseInt(cardEl.getAttribute("data-reorder-index") || "-1", 10);
                  if (toIdx !== -1 && toIdx !== touchDragIdxRef.current && toIdx < items.length) {
                    moveItem(touchDragIdxRef.current, toIdx);
                    touchDragIdxRef.current = toIdx;
                    setDraggingIdx(toIdx);
                  }
                }
              }}
              onTouchEnd={() => {
                touchDragIdxRef.current = null;
                setDraggingIdx(null);
              }}
              style={{
                transform: `translateY(${idx * 56}px)`,
                transition: isDragging ? "none" : "transform 350ms cubic-bezier(0.34, 1.25, 0.64, 1)",
                zIndex: isDragging ? 30 : 10,
              }}
              className={cn(
                "absolute left-0 right-0 h-[48px] px-3.5 rounded-xl border-2 border-black flex items-center justify-between gap-2 select-none touch-none",
                colorClass,
                canInteract ? "cursor-grab active:cursor-grabbing" : "cursor-default",
                isDragging
                  ? "shadow-[4px_6px_0px_#000] scale-[1.01] ring-2 ring-black"
                  : "shadow-[2px_2px_0px_#000]"
              )}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-6 h-6 rounded-lg bg-black text-white text-xs font-black flex items-center justify-center shrink-0">
                  {isCorrectSlot ? "✓" : idx + 1}
                </span>
                <span className="text-xs sm:text-sm font-black truncate">{item}</span>
              </div>
              {canInteract && (
                <GripVertical className="w-5 h-5 text-black/70 shrink-0" />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
