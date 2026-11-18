"use client";

import React, { useState } from "react";
import { Question } from "@/features/questions/types";
import { getYouTubeEmbedUrl, isValidImageUrl } from "@/lib/media";
import { Volume2, VolumeX } from "lucide-react";
import { cn } from "@/lib/utils";

interface QuizMediaDisplayProps {
  question: Question;
  className?: string;
  maxDuration?: number;
}

export const QuizMediaDisplay: React.FC<QuizMediaDisplayProps> = ({
  question,
  className,
  maxDuration = 30,
}) => {
  const [isMuted, setIsMuted] = useState(false);

  const youtubeEmbed = question.youtubeUrl
    ? getYouTubeEmbedUrl(question.youtubeUrl, {
        start: question.youtubeStart || 0,
        end: question.youtubeEnd || (question.youtubeStart || 0) + maxDuration,
        autoplay: question.youtubeAutoplay !== false,
        mute: isMuted,
        hideControls: true,
      })
    : null;

  const hasImage = Boolean(question.imageUrl && isValidImageUrl(question.imageUrl));

  if (!youtubeEmbed && !hasImage) return null;

  return (
    <div className={cn("flex flex-col gap-1.5 w-full max-w-2xl mx-auto", className)}>
      {/* YouTube Video Player with Hidden Controls */}
      {youtubeEmbed ? (
        <div className="relative w-full aspect-video rounded-2xl overflow-hidden border-2 border-black shadow-[3px_3px_0px_#000] bg-black group">
          <iframe
            src={youtubeEmbed}
            title="Video minh họa câu hỏi"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            className="w-full h-full pointer-events-none"
          />
          {/* Transparent click blocker to completely hide YouTube hover controls and overlays */}
          <div className="absolute inset-0 z-10 pointer-events-auto bg-transparent select-none" />

          {/* Sound toggle button */}
          <button
            type="button"
            onClick={() => setIsMuted(!isMuted)}
            className="absolute top-3 right-3 z-20 px-3 py-1.5 rounded-xl bg-black/80 hover:bg-black text-white text-xs font-black border border-white/20 backdrop-blur-md flex items-center gap-1.5 shadow-md transition-all active:scale-95"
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
        <div className="relative w-full max-h-72 aspect-video rounded-2xl overflow-hidden border-2 border-black shadow-[3px_3px_0px_#000] bg-black flex items-center justify-center">
          <img
            src={question.imageUrl}
            alt="Minh họa câu hỏi"
            className="w-full h-full object-contain"
          />
        </div>
      ) : null}

      {youtubeEmbed && (
        <div className="text-[11px] font-bold text-slate-500 text-center">
          Clip phát từ {question.youtubeStart || 0}s đến {question.youtubeEnd || (question.youtubeStart || 0) + maxDuration}s (Tối đa {maxDuration}s)
        </div>
      )}
    </div>
  );
};
