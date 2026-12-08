"use client";

import React, { useState, useEffect, useRef } from "react";
import { Question } from "@/features/questions/types";
import { getYouTubeEmbedUrl, isValidImageUrl } from "@/lib/media";
import { FALLBACK_IMAGE_URL } from "@/lib/unsplash";
import { Volume2, VolumeX, Film, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuizMediaDisplayProps {
  question: Question;
  className?: string;
  maxDuration?: number;
  isPaused?: boolean;
}

export const QuizMediaDisplay: React.FC<QuizMediaDisplayProps> = ({
  question,
  className,
  maxDuration = 30,
  isPaused = false,
}) => {
  const [isMuted, setIsMuted] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const youtubeEmbed =
    mounted && question.youtubeUrl
      ? getYouTubeEmbedUrl(question.youtubeUrl, {
          start: question.youtubeStart || 0,
          end: question.youtubeEnd || (question.youtubeStart || 0) + maxDuration,
          autoplay: question.youtubeAutoplay !== false,
          mute: isMuted,
          hideControls: true,
        })
      : null;

  // Host pause / resume video control
  useEffect(() => {
    const iframe = iframeRef.current;
    if (!iframe || !youtubeEmbed) return;

    try {
      if (isPaused) {
        iframe.contentWindow?.postMessage(
          JSON.stringify({ event: "command", func: "pauseVideo", args: "" }),
          "*"
        );
      } else {
        iframe.contentWindow?.postMessage(
          JSON.stringify({ event: "command", func: "playVideo", args: "" }),
          "*"
        );
      }
    } catch {}
  }, [isPaused, youtubeEmbed]);

  // Automatic seamless looping
  useEffect(() => {
    if (!youtubeEmbed || !question.youtubeUrl) return;

    const startSec = question.youtubeStart || 0;
    const endSec = question.youtubeEnd || startSec + maxDuration;
    const duration = Math.min(maxDuration, Math.max(5, endSec - startSec));

    let elapsed = 0;
    const timer = setInterval(() => {
      if (isPaused) return;
      elapsed += 1;
      if (elapsed >= duration) {
        elapsed = 0;
        try {
          iframeRef.current?.contentWindow?.postMessage(
            JSON.stringify({ event: "command", func: "seekTo", args: [startSec, true] }),
            "*"
          );
          iframeRef.current?.contentWindow?.postMessage(
            JSON.stringify({ event: "command", func: "playVideo", args: "" }),
            "*"
          );
        } catch {}
      }
    }, 1000);

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        if (data?.event === "onStateChange" && data?.info === 0) {
          elapsed = 0;
          iframeRef.current?.contentWindow?.postMessage(
            JSON.stringify({ event: "command", func: "seekTo", args: [startSec, true] }),
            "*"
          );
          iframeRef.current?.contentWindow?.postMessage(
            JSON.stringify({ event: "command", func: "playVideo", args: "" }),
            "*"
          );
        }
      } catch {}
    };

    window.addEventListener("message", handleMessage);
    return () => {
      clearInterval(timer);
      window.removeEventListener("message", handleMessage);
    };
  }, [youtubeEmbed, question.youtubeUrl, question.youtubeStart, question.youtubeEnd, maxDuration, isPaused]);

  const hasImage = Boolean(question.imageUrl && isValidImageUrl(question.imageUrl));
  const clues = Array.isArray(question.videoClues)
    ? question.videoClues.filter((c) => typeof c === "string" && c.trim().length > 0)
    : [];
  const isClueVideo = question.mediaType === "CLUE_VIDEO" || clues.length > 0;
  const isImageClueSlideshow = isClueVideo && clues.length > 0 && clues.every((c) => isValidImageUrl(c));
  const imageEffect = question.imageEffect || "NONE";

  const [clueElapsed, setClueElapsed] = useState(0);

  useEffect(() => {
    setClueElapsed(0);
  }, [question.id]);

  useEffect(() => {
    if ((!isClueVideo && imageEffect === "NONE") || isPaused) return;
    const iv = setInterval(() => {
      setClueElapsed((prev) => (prev < maxDuration ? prev + 0.5 : maxDuration));
    }, 500);
    return () => clearInterval(iv);
  }, [isClueVideo, imageEffect, isPaused, maxDuration, question.id]);

  if (!youtubeEmbed && !hasImage && !isClueVideo) return null;

  const totalStages = Math.max(1, clues.length);
  const stageDuration = maxDuration / totalStages;
  const activeStage = Math.min(totalStages - 1, Math.floor(clueElapsed / Math.max(1, stageDuration)));
  const progressPct = Math.min(100, Math.round((clueElapsed / Math.max(1, maxDuration)) * 100));
  const remainingRatio = Math.max(0, Math.min(1, 1 - clueElapsed / Math.max(1, maxDuration)));
  const blurPx = Math.max(1, Math.round(18 - (activeStage / Math.max(1, totalStages - 1)) * 16));
  const scaleVal = (1.5 - (activeStage / Math.max(1, totalStages - 1)) * 0.45).toFixed(2);
  const brightnessVal = (0.4 + (activeStage / Math.max(1, totalStages - 1)) * 0.45).toFixed(2);

  return (
    <div className={cn("flex flex-col gap-1.5 w-full mx-auto", className)}>
      {/* YouTube Video Player with Hidden Controls and Hidden Title Bar */}
      {youtubeEmbed ? (
        <div className="relative w-full aspect-video rounded-2xl overflow-hidden border-2 border-black shadow-[3px_3px_0px_#000] bg-black group">
          {/* Shift & scale iframe by 135% centered to completely crop out YouTube title, avatar, share buttons and bottom logo/controls */}
          <iframe
            key={`${youtubeEmbed}-${reloadKey}`}
            ref={iframeRef}
            src={youtubeEmbed}
            title="Video minh họa câu hỏi"
            referrerPolicy="strict-origin-when-cross-origin"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[135%] h-[135%] pointer-events-none select-none"
          />

          {/* Top masking bar completely prevents any video title leak */}
          <div className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-b from-black via-black/90 to-transparent z-15 pointer-events-none flex items-center px-4">
            <span className="text-[10px] font-black tracking-widest uppercase text-white/90 flex items-center gap-1.5 drop-shadow">
              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping inline-block" />
              Clip âm thanh / Video câu hỏi
            </span>
          </div>

          {/* Bottom masking bar prevents any YouTube logo/controls leak */}
          <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-black/90 via-black/60 to-transparent z-15 pointer-events-none" />

          {/* Transparent click blocker to completely hide YouTube hover controls and overlays */}
          <div className="absolute inset-0 z-20 pointer-events-auto bg-transparent select-none" />

          {/* Controls: Reload + Sound toggle */}
          <div className="absolute top-2.5 right-3 z-30 flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setReloadKey((k) => k + 1)}
              title="Tải lại video"
              className="px-2.5 py-1.5 rounded-xl bg-black/80 hover:bg-black text-white text-xs font-black border border-white/20 backdrop-blur-md shadow-md transition-all active:scale-95"
            >
              ↻
            </button>
            <button
              type="button"
              onClick={() => setIsMuted(!isMuted)}
              className="px-3 py-1.5 rounded-xl bg-black/80 hover:bg-black text-white text-xs font-black border border-white/20 backdrop-blur-md flex items-center gap-1.5 shadow-md transition-all active:scale-95"
            >
              {isMuted ? (
                <>
                  <VolumeX className="w-3.5 h-3.5 text-rose-400" />
                  <span>Bật âm thanh</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-[#C7F284]" />
                  <span>Đang phát tiếng</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : isImageClueSlideshow ? (
        <div className="relative w-full aspect-video rounded-2xl overflow-hidden border-2 border-black shadow-[0_8px_24px_rgba(0,0,0,0.4)] bg-slate-950 flex flex-col justify-between select-none">
          {/* Progressive Image Clue Slideshow */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={clues[activeStage]}
            src={clues[activeStage]}
            alt={`Gợi ý hình ảnh ${activeStage + 1}/${totalStages}`}
            onError={(e) => {
              const target = e.currentTarget;
              if (target.src !== FALLBACK_IMAGE_URL) target.src = FALLBACK_IMAGE_URL;
            }}
            className="absolute inset-0 w-full h-full object-cover transition-all duration-700"
          />
          <div className="relative z-10 flex items-center justify-between gap-2 p-3 bg-gradient-to-b from-black/75 to-transparent">
            <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 border border-white/20 shadow">
              <Film className="w-3.5 h-3.5 animate-pulse" />
              <span>ĐÂY LÀ GÌ? • GỢI Ý {activeStage + 1}/{totalStages}</span>
            </span>
            <div className="flex items-center gap-1">
              {clues.map((_, idx) => (
                <span
                  key={idx}
                  className={cn(
                    "w-2.5 h-2.5 rounded-full border border-white/50 transition-all",
                    idx <= activeStage ? "bg-[#C7F284] scale-110" : "bg-white/25"
                  )}
                />
              ))}
            </div>
          </div>
          <div className="relative z-10 p-3 bg-gradient-to-t from-black/80 to-transparent">
            <div className="w-full h-2 rounded-full bg-white/25 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#A8F5CF] via-[#CEEE7A] to-[#FFA3A3] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      ) : isClueVideo ? (
        <div className="relative w-full aspect-video min-h-[210px] sm:min-h-[240px] rounded-2xl overflow-hidden border-2 border-black shadow-[0_8px_24px_rgba(0,0,0,0.4)] bg-slate-950 flex flex-col justify-between p-3.5 sm:p-4 select-none">
          {/* Progressive unblur & zoom-out background */}
          {hasImage && (
            <img
              src={question.imageUrl}
              alt="Video gợi ý Olympia"
              onError={(e) => {
                const target = e.currentTarget;
                if (target.src !== FALLBACK_IMAGE_URL) target.src = FALLBACK_IMAGE_URL;
              }}
              style={{
                filter: `blur(${blurPx}px) brightness(${brightnessVal})`,
                transform: `scale(${scaleVal})`,
              }}
              className="absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-out pointer-events-none"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/75 pointer-events-none" />

          {/* Top Bar */}
          <div className="relative z-10 flex items-center justify-between gap-2">
            <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[10px] font-black uppercase tracking-wider flex items-center gap-1.5 border border-white/20 shadow">
              <Film className="w-3.5 h-3.5 animate-pulse" />
              <span>VIDEO GỢI Ý • ĐÂY LÀ GÌ?</span>
            </span>
            <span className="px-2.5 py-1 rounded-lg bg-black/75 text-[#FFE58F] font-mono text-[11px] font-black border border-white/15">
              Dữ kiện {activeStage + 1}/{totalStages} • {Math.floor(clueElapsed)}s/{maxDuration}s
            </span>
          </div>

          {/* Center Revealed Clues */}
          <div className="relative z-10 flex flex-col gap-1.5 my-auto py-2">
            {clues.slice(0, activeStage + 1).map((clue, idx) => {
              const isLatest = idx === activeStage;
              return (
                <div
                  key={idx}
                  className={cn(
                    "px-3 py-2 rounded-xl border transition-all duration-500 flex items-start gap-2",
                    isLatest
                      ? "bg-white/95 text-slate-950 border-[#FFE58F] shadow-lg scale-[1.01]"
                      : "bg-black/65 text-slate-200 border-white/15 text-[11px]"
                  )}
                >
                  <span
                    className={cn(
                      "px-1.5 py-0.5 rounded-md text-[10px] font-black shrink-0",
                      isLatest ? "bg-indigo-600 text-white" : "bg-white/20 text-white"
                    )}
                  >
                    #{idx + 1}
                  </span>
                  <span className={cn("font-bold leading-snug", isLatest ? "text-xs sm:text-sm font-black" : "text-[11px]")}>
                    {clue}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Bottom Timeline Progress */}
          <div className="relative z-10 flex flex-col gap-1">
            <div className="w-full h-2 rounded-full bg-white/20 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-amber-400 via-[#C7F284] to-emerald-400 transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-[10px] font-bold text-slate-300">
              <span className="flex items-center gap-1">
                <Sparkles className="w-3 h-3 text-amber-400" />
                {isPaused ? "Đã tạm dừng video" : "Dữ kiện mới tự mở theo thời gian..."}
              </span>
              <span>{progressPct}%</span>
            </div>
          </div>
        </div>
      ) : hasImage ? (
        <div className="relative w-full aspect-video rounded-2xl overflow-hidden border-2 border-black shadow-[0_8px_24px_rgba(0,0,0,0.4)] bg-slate-950 flex items-center justify-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={question.imageUrl}
            alt="Minh họa câu hỏi"
            onError={(e) => {
              const target = e.currentTarget;
              if (target.src !== FALLBACK_IMAGE_URL) {
                target.src = FALLBACK_IMAGE_URL;
              }
            }}
            style={{
              filter:
                imageEffect === "BLUR"
                  ? `blur(${Math.round(remainingRatio * 18)}px)`
                  : imageEffect === "PIXEL"
                  ? `blur(${Math.ceil(remainingRatio * 3) * 3}px) contrast(${remainingRatio > 0.05 ? 145 : 100}%)`
                  : undefined,
            }}
            className="w-full h-full object-contain transition-all duration-700 ease-out"
          />
          {imageEffect !== "NONE" && remainingRatio > 0.05 && (
            <span className="absolute bottom-2.5 left-3 bg-black/75 text-white text-[10px] font-mono px-2.5 py-1 rounded-lg border border-white/15">
              Ảnh đang mở rõ dần...
            </span>
          )}
        </div>
      ) : null}
    </div>
  );
};
