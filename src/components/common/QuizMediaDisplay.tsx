"use client";

import React, { useState, useEffect, useRef } from "react";
import { Question } from "@/features/questions/types";
import { getYouTubeEmbedUrl, isValidImageUrl } from "@/lib/media";
import { FALLBACK_IMAGE_URL } from "@/lib/unsplash";
import { Volume2, VolumeX } from "lucide-react";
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
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const youtubeEmbed = question.youtubeUrl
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

  if (!youtubeEmbed && !hasImage) return null;

  return (
    <div className={cn("flex flex-col gap-1.5 w-full max-w-2xl mx-auto", className)}>
      {/* YouTube Video Player with Hidden Controls and Hidden Title Bar */}
      {youtubeEmbed ? (
        <div className="relative w-full aspect-video rounded-2xl overflow-hidden border-2 border-black shadow-[3px_3px_0px_#000] bg-black group">
          {/* Shift & scale iframe by 135% centered to completely crop out YouTube title, avatar, share buttons and bottom logo/controls */}
          <iframe
            ref={iframeRef}
            src={youtubeEmbed}
            title="Video minh họa câu hỏi"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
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

          {/* Sound toggle button */}
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            className="absolute top-2.5 right-3 z-30 px-3 py-1.5 rounded-xl bg-black/80 hover:bg-black text-white text-xs font-black border border-white/20 backdrop-blur-md flex items-center gap-1.5 shadow-md transition-all active:scale-95"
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
      ) : hasImage ? (
        <div className="relative w-full max-h-48 sm:max-h-52 aspect-video rounded-2xl overflow-hidden border-2 border-black shadow-[3px_3px_0px_#000] bg-black flex items-center justify-center">
          <img
            src={question.imageUrl}
            alt="Minh họa câu hỏi"
            onError={(e) => {
              const target = e.currentTarget;
              if (target.src !== FALLBACK_IMAGE_URL) {
                target.src = FALLBACK_IMAGE_URL;
              }
            }}
            className="w-full h-full object-contain"
          />
        </div>
      ) : null}
    </div>
  );
};
