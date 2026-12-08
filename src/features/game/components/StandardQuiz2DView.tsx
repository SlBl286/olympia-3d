"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { Question } from "@/features/questions/types";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { sound } from "@/lib/sound";
import { playConfetti, isVietnameseAnswerMatch } from "@/lib/utils";
import { getYouTubeEmbedUrl, isValidImageUrl } from "@/lib/media";
import { FALLBACK_IMAGE_URL } from "@/lib/unsplash";
import { AvatarDisplay } from "@/features/rooms/components/AvatarDisplay";
import {
  Clock,
  Flame,
  CheckCircle2,
  XCircle,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Trophy,
  ShieldAlert,
  CheckSquare,
  Keyboard,
  Send,
  ArrowUpDown,
  Sliders,
  Eye,
  Minus,
  Plus,
  Volume2,
  VolumeX,
  Pause,
  Play,
  FastForward,
  GripVertical,
  Sparkles,
  Music,
  Lightbulb,
  Image as ImageIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Link from "next/link";
import { RoundLeaderboardView } from "./RoundLeaderboardView";

export interface RoomGameState {
  phase: "WAITING" | "COUNTDOWN" | "QUESTION" | "ANSWER_REVEAL" | "ROUND_LEADERBOARD" | "FINISHED";
  phaseStartTime: number;
  phaseDuration: number;
  questionIndex: number;
  isPaused?: boolean;
  pausedRemaining?: number;
  answers: Record<
    string,
    {
      answer: any;
      isCorrect: boolean;
      points: number;
      timeTaken: number;
      submittedAt?: number;
    }
  >;
}

interface StandardQuiz2DViewProps {
  questions: Question[];
  roomTitle: string;
  timePerQuestion?: number;
  roomId?: string;
  pinCode?: string;
  players?: any[];
  isHost?: boolean;
  currentPlayerId?: string;
  currentPlayerName?: string;
  gameState?: RoomGameState;
  serverOffset?: number;
  onNextPhase?: () => void;
  onTogglePause?: () => void;
  onSkipQuestion?: () => void;
  onSubmitAnswerSync?: (answer: any, isCorrect: boolean, points: number, timeTaken: number) => void;
  onFinish?: (score: number, accuracy: number) => void;
  onExit?: () => void;
}

export const StandardQuiz2DView: React.FC<StandardQuiz2DViewProps> = ({
  questions,
  roomTitle,
  timePerQuestion = 20,
  roomId = "default-room",
  pinCode,
  players,
  isHost,
  currentPlayerId,
  currentPlayerName,
  gameState,
  serverOffset = 0,
  onNextPhase,
  onTogglePause,
  onSkipQuestion,
  onSubmitAnswerSync,
  onFinish,
  onExit,
}) => {
  const user = useAuthStore((s) => s.user);
  const guestName = useAuthStore((s) => s.guestName);
  const setGuestName = useAuthStore((s) => s.setGuestName);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);

  const [playerName, setPlayerName] = useState(currentPlayerName || (user ? user.username : guestName));
  const [isEditingName, setIsEditingName] = useState(false);

  const [localCurrentIndex, setLocalCurrentIndex] = useState(0);
  const currentIndex = typeof gameState?.questionIndex === "number" ? gameState.questionIndex : localCurrentIndex;
  const currentQIndexRef = useRef<number>(-1);
  const isTransitioningRef = useRef<boolean>(false);

  // Answering states for all 5 question types
  const [selectedOption, setSelectedOption] = useState<string | null>(null); // For SINGLE
  const [selectedMultiple, setSelectedMultiple] = useState<string[]>([]); // For MULTIPLE
  const [typedAnswer, setTypedAnswer] = useState(""); // For TYPE_ANSWER
  const [reorderItems, setReorderItems] = useState<string[]>([]); // For REORDER
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [revealedCorrectUpTo, setRevealedCorrectUpTo] = useState<number>(-1);
  const touchDragIndex = useRef<number | null>(null);
  const [sliderValue, setSliderValue] = useState<number>(0); // For RANGE

  // Media states
  const [manualUnveilImage, setManualUnveilImage] = useState(false);

  const [isAnswered, setIsAnswered] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);

  // Gamification metrics
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [highestStreak, setHighestStreak] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeRemaining, setTimeRemaining] = useState(timePerQuestion);
  const [earnedPoints, setEarnedPoints] = useState(0);
  const [lockedMarker, setLockedMarker] = useState<{ percent: number; points: number } | null>(null);
  const [isFinished, setIsFinished] = useState(false);
  const [savedStatus, setSavedStatus] = useState<{ saved: boolean; message: string } | null>(null);

  // Reveal correct answer and explanation right on the question board when timer expires, phase is ANSWER_REVEAL, or solo mode answered
  const showAnswerReveal =
    timeRemaining <= 0 ||
    gameState?.phase === "ANSWER_REVEAL" ||
    (!gameState && isAnswered);

  const currentQ = questions[currentIndex];
  const totalQuestions = questions.length;
  const qType = currentQ?.type || "SINGLE";
  const imageEffect = currentQ?.imageEffect || "NONE";

  const [isMuted, setIsMuted] = useState(false);
  const youtubeIframeRef = useRef<HTMLIFrameElement>(null);
  const explanationIframeRef = useRef<HTMLIFrameElement>(null);

  // Question Youtube Embed URL with start/end capping at max 30s & hidden controls
  const youtubeEmbed = getYouTubeEmbedUrl(currentQ?.youtubeUrl, {
    start: currentQ?.youtubeStart || 0,
    end: currentQ?.youtubeEnd || (currentQ?.youtubeStart || 0) + 30,
    autoplay: currentQ?.youtubeAutoplay !== false,
    mute: isMuted,
    hideControls: true,
    loop: false,
  });

  // Explanation Media Detection (Điền tiếp lời bài hát hoặc Video / Ảnh giải thích sau câu hỏi)
  const hasExplanationVideo = Boolean(
    currentQ?.explanationMediaType === "YOUTUBE" ||
    currentQ?.explanationYoutubeUrl ||
    currentQ?.youtubeUrl
  );

  const expVideoUrl = currentQ?.explanationYoutubeUrl || currentQ?.youtubeUrl;
  const cutPoint = currentQ?.youtubeEnd ?? ((currentQ?.youtubeStart || 0) + 20);
  // Replay cut section: play from 4s before cut point so contestants hear the lead-in to the answer!
  const expStart = currentQ?.explanationYoutubeStart !== undefined
    ? currentQ.explanationYoutubeStart
    : Math.max(0, cutPoint - 4);
  const expEnd = currentQ?.explanationYoutubeEnd !== undefined
    ? currentQ.explanationYoutubeEnd
    : Math.min(expStart + 25, cutPoint + 14);

  const explanationYoutubeEmbed =
    hasExplanationVideo && showAnswerReveal
      ? getYouTubeEmbedUrl(expVideoUrl, {
          start: expStart,
          end: expEnd,
          autoplay: true,
          mute: isMuted,
          hideControls: true,
          loop: false,
        })
      : null;

  const hasExplanationImage = Boolean(
    !hasExplanationVideo &&
    (currentQ?.explanationMediaType === "IMAGE" || currentQ?.explanationImageUrl)
  );
  const explanationImageUrl = currentQ?.explanationImageUrl;

  // Track if question video has reached the cut point (chỗ cần đoán)
  const [isClipPausedAtCutPoint, setIsClipPausedAtCutPoint] = useState(false);

  // Host Pause / Resume Video & Sound Synchronizer
  useEffect(() => {
    const iframes = [youtubeIframeRef.current, explanationIframeRef.current];
    if (gameState?.isPaused) {
      sound.pauseAll();
      iframes.forEach((iframe) => {
        try {
          iframe?.contentWindow?.postMessage(
            JSON.stringify({ event: "command", func: "pauseVideo", args: "" }),
            "*"
          );
        } catch {}
      });
    } else {
      sound.resumeAll();
      iframes.forEach((iframe) => {
        try {
          iframe?.contentWindow?.postMessage(
            JSON.stringify({ event: "command", func: "playVideo", args: "" }),
            "*"
          );
        } catch {}
      });
    }
  }, [gameState?.isPaused]);

  // Pause video ONLY when the question is a lyrics-fill / cut-point question
  const isLyricsCutPointQuestion = Boolean(
    currentQ?.youtubeEnd &&
      (currentQ?.explanationYoutubeStart !== undefined ||
        /(lời bài hát|điền lời|điền tiếp|hát tiếp|chỗ trống|\[\s*\?\s*\])/i.test(
          currentQ?.prompt || ""
        ))
  );

  useEffect(() => {
    if (!youtubeEmbed || !currentQ?.youtubeUrl || showAnswerReveal || !isLyricsCutPointQuestion) {
      setIsClipPausedAtCutPoint(false);
      return;
    }

    const startSec = currentQ.youtubeStart || 0;
    const endSec = currentQ.youtubeEnd || (startSec + 20);
    const clipDuration = Math.min(30, Math.max(4, endSec - startSec));

    let elapsed = 0;
    setIsClipPausedAtCutPoint(false);

    const checkTimer = setInterval(() => {
      if (gameState?.isPaused) return;
      elapsed += 1;
      if (elapsed >= clipDuration) {
        clearInterval(checkTimer);
        setIsClipPausedAtCutPoint(true);
        try {
          youtubeIframeRef.current?.contentWindow?.postMessage(
            JSON.stringify({ event: "command", func: "pauseVideo", args: "" }),
            "*"
          );
        } catch {}
      }
    }, 1000);

    const handleMessage = (event: MessageEvent) => {
      try {
        const data = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
        // YouTube Player state 0 is ENDED, 2 is PAUSED
        if (data?.event === "onStateChange" && (data?.info === 0 || data?.info === 2)) {
          setIsClipPausedAtCutPoint(true);
        }
      } catch {}
    };

    window.addEventListener("message", handleMessage);
    return () => {
      clearInterval(checkTimer);
      window.removeEventListener("message", handleMessage);
    };
  }, [currentIndex, currentQ?.youtubeUrl, currentQ?.youtubeStart, currentQ?.youtubeEnd, showAnswerReveal, gameState?.isPaused, isLyricsCutPointQuestion]);

  // Replay question audio clip if contestant wants to listen again
  const handleReplayClip = () => {
    sound.playClick();
    setIsClipPausedAtCutPoint(false);
    const startSec = currentQ?.youtubeStart || 0;
    try {
      youtubeIframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func: "seekTo", args: [startSec, true] }),
        "*"
      );
      youtubeIframeRef.current?.contentWindow?.postMessage(
        JSON.stringify({ event: "command", func: "playVideo", args: "" }),
        "*"
      );
    } catch {}
  };

  const toggleVideoMute = () => {
    const next = !isMuted;
    setIsMuted(next);
    [youtubeIframeRef.current, explanationIframeRef.current].forEach((iframe) => {
      try {
        iframe?.contentWindow?.postMessage(
          JSON.stringify({ event: "command", func: next ? "mute" : "unMute", args: "" }),
          "*"
        );
      } catch {}
    });
  };

  // Sync player name if user logs in or prop changes
  useEffect(() => {
    if (currentPlayerName) {
      setPlayerName(currentPlayerName);
    } else if (user) {
      setPlayerName(user.username);
    }
  }, [user, currentPlayerName]);

  // Synchronize player score from live room
  const myPlayerRecord = players?.find(
    (p) => p.id === currentPlayerId || p.name === playerName || p.id === playerName
  );
  const rawLiveScore = gameState ? (myPlayerRecord?.score ?? score) : score;
  const myAnswerKey = currentPlayerId || playerName || "unknown";
  const myCurrentAns = gameState?.answers?.[myAnswerKey];
  const myPendingPoints = myCurrentAns?.isCorrect && typeof myCurrentAns?.points === "number" ? myCurrentAns.points : 0;
  // During QUESTION phase, do not prematurely leak points in the header pill before the question timer runs out!
  const liveScore = (gameState && gameState.phase === "QUESTION")
    ? Math.max(0, rawLiveScore - myPendingPoints)
    : rawLiveScore;

  // Initialize question states when switching questions
  useEffect(() => {
    if (!currentQ) return;

    // Only reset user's local inputs when switching to a DIFFERENT question
    if (currentQIndexRef.current !== currentIndex) {
      currentQIndexRef.current = currentIndex;
      setIsClipPausedAtCutPoint(false);
      setManualUnveilImage(false);
      setSelectedOption(null);
      setSelectedMultiple([]);
      setTypedAnswer("");
      setIsAnswered(false);
      setIsCorrect(null);
      setEarnedPoints(0);
      setLockedMarker(null);
      setRevealedCorrectUpTo(-1);
      setDraggingIndex(null);

      // Initialize Reorder items with shuffle ONCE per question
      const sourceReorder =
        currentQ.options && currentQ.options.length > 0
          ? currentQ.options
          : currentQ.correctOrder || [];
      if (qType === "REORDER" && sourceReorder.length > 0) {
        const shuffled = [...sourceReorder].sort(() => Math.random() - 0.5);
        setReorderItems(shuffled);
      }

      // Initialize Range slider strictly to rangeMin (default 0), NOT midpoint and NOT correct answer!
      if (qType === "RANGE") {
        setSliderValue(currentQ.rangeMin ?? 0);
      }
    }

    // In multiplayer: check if current player already answered this question
    const myAnswer = gameState?.answers?.[currentPlayerId || playerName || ""];
    if (myAnswer) {
      setIsAnswered(true);
      setIsCorrect(myAnswer.isCorrect);
      setEarnedPoints(myAnswer.points);
      if (myAnswer.answer && typeof myAnswer.answer === "string") {
        setSelectedOption(myAnswer.answer);
      }
    }
  }, [currentIndex, qType, currentQ, gameState?.answers, currentPlayerId, playerName]);

  // Fast forward to round leaderboard when all players have answered
  const totalPlayersCount = players?.length || 1;
  const answeredCount = Object.keys(gameState?.answers || {}).length;
  const allPlayersAnswered = Boolean(
    gameState &&
    gameState.phase === "QUESTION" &&
    totalPlayersCount > 1 &&
    answeredCount >= totalPlayersCount
  );
  const [isFastForwarding, setIsFastForwarding] = useState(false);

  // Synchronized multiplayer timer across all devices
  useEffect(() => {
    if (!gameState) return;

    const syncTick = () => {
      // 1. If game is paused: freeze timer at pausedRemaining
      if (gameState.isPaused) {
        if (typeof gameState.pausedRemaining === "number") {
          setTimeRemaining(gameState.pausedRemaining);
        }
        return;
      }

      // 2. If fast-forwarding or all players answered: DO NOT overwrite fastDrainTimer!
      if (isFastForwarding || allPlayersAnswered) {
        return;
      }

      const nowSynced = Date.now() + (serverOffset || 0);
      const elapsed = (nowSynced - gameState.phaseStartTime) / 1000;
      const rem = Math.max(0, Math.ceil(gameState.phaseDuration - elapsed));
      setTimeRemaining(rem);

      if (rem <= 4 && rem > 0 && gameState.phase === "QUESTION" && !isAnswered) {
        sound.playTick(true);
      }

      // 1. Question phase timeout -> advances to ANSWER_REVEAL (5s)
      if (rem <= 0 && gameState.phase === "QUESTION") {
        if (!isAnswered) {
          sound.playWrong();
          setIsAnswered(true);
          setIsCorrect(false);
          setStreak(0);
          setEarnedPoints(0);
          onSubmitAnswerSync?.("TIMEOUT", false, 0, gameState.phaseDuration);
        }
        if (isHost && onNextPhase && !isTransitioningRef.current) {
          isTransitioningRef.current = true;
          onNextPhase();
          setTimeout(() => {
            isTransitioningRef.current = false;
          }, 1500);
        }
      }

      // 2. Answer Reveal phase timeout (5s) -> advances to ROUND_LEADERBOARD
      if (rem <= 0 && gameState.phase === "ANSWER_REVEAL") {
        if (isHost && onNextPhase && !isTransitioningRef.current) {
          isTransitioningRef.current = true;
          onNextPhase();
          setTimeout(() => {
            isTransitioningRef.current = false;
          }, 1500);
        }
      }

      // 3. Round Leaderboard timeout (7s) -> advances to NEXT QUESTION
      if (rem <= 0 && gameState.phase === "ROUND_LEADERBOARD") {
        if (isHost && onNextPhase && !isTransitioningRef.current) {
          isTransitioningRef.current = true;
          onNextPhase();
          setTimeout(() => {
            isTransitioningRef.current = false;
          }, 1500);
        }
      }
    };

    syncTick();
    const interval = setInterval(syncTick, 200);
    return () => clearInterval(interval);
  }, [gameState, isAnswered, isHost, onNextPhase, onSubmitAnswerSync, isFastForwarding, allPlayersAnswered, serverOffset]);

  // Solo countdown timer fallback
  useEffect(() => {
    if (gameState || isAnswered || isFinished || !currentQ) return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleTimeExpire();
          return 0;
        }
        if (prev <= 4) sound.playTick(true);
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [currentIndex, isAnswered, isFinished, currentQ, gameState]);

  // When all players have submitted: accelerate time smoothly to fast forward to next phase!
  useEffect(() => {
    if (!allPlayersAnswered || !gameState || gameState.phase !== "QUESTION" || gameState.isPaused) {
      setIsFastForwarding(false);
      return;
    }

    setIsFastForwarding(true);

    const fastDrainTimer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(fastDrainTimer);
          if (isHost && onNextPhase && !isTransitioningRef.current) {
            isTransitioningRef.current = true;
            onNextPhase();
            setTimeout(() => {
              isTransitioningRef.current = false;
            }, 1500);
          }
          return 0;
        }
        sound.playTick(true);
        return Math.max(0, prev - 2);
      });
    }, 100);

    return () => clearInterval(fastDrainTimer);
  }, [allPlayersAnswered, gameState?.phase, gameState?.isPaused, isHost, onNextPhase]);

  // Handle timeout
  const handleTimeExpire = () => {
    sound.playWrong();
    setIsAnswered(true);
    setIsCorrect(false);
    setSelectedOption(null);
    setStreak(0);
    setEarnedPoints(0);
  };

  // Central Answer Submission (Points, Streak, Sound, Multiplayer sync)
  // For SINGLE choice: as time decreases, points earned decrease accordingly
  const submitAnswer = (chosenAnswer: any, correct: boolean, bonusMultiplier = 1) => {
    let pts = 0;
    const timeTaken = Math.max(
      0.1,
      Number(((Date.now() - (gameState?.phaseStartTime || Date.now())) / 1000).toFixed(1))
    );

    if (correct) {
      sound.playCorrect();
      const nextStreak = streak + 1;
      setStreak(nextStreak);
      if (nextStreak > highestStreak) setHighestStreak(nextStreak);
      setCorrectCount((prev) => prev + 1);

      // Single choice speed scoring: points decrease as time decreases
      const totalQTime = currentQ.timeLimit || timePerQuestion || 20;
      const speedRatio = Math.max(0, Math.min(1, timeRemaining / Math.max(totalQTime, 1)));
      const basePts = (currentQ.points || 1000) * bonusMultiplier;
      const earnedBase =
        qType === "RANGE"
          ? Math.round(basePts)
          : qType === "SINGLE"
          ? Math.round(basePts * (0.5 + 0.5 * speedRatio))
          : Math.round(basePts * (0.6 + 0.4 * speedRatio));

      const streakBonus = Math.min(nextStreak * 25, 100);
      pts = Math.round(earnedBase + streakBonus);
      setEarnedPoints(pts);
      setScore((prev) => prev + pts);
    } else {
      setStreak(0);
      setEarnedPoints(0);
    }

    // Record pinned marker on the timer bar at the moment the player answered
    const qTotal = currentQ?.timeLimit || timePerQuestion || 20;
    const ratio = Math.max(0, Math.min(1, timeRemaining / Math.max(qTotal, 1)));
    const lockedPct = Math.round(ratio * 100);
    const lockedPts = Math.round(
      (currentQ?.points || 1000) * (qType === "SINGLE" ? 0.5 + 0.5 * ratio : 0.6 + 0.4 * ratio)
    );
    setLockedMarker({ percent: lockedPct, points: lockedPts });

    // Play neutral click when submitting early so nearby players don't hear ding/buzz!
    if (timeRemaining <= 0) {
      if (correct) sound.playCorrect();
      else sound.playWrong();
    } else {
      sound.playClick();
    }

    setIsAnswered(true);
    setIsCorrect(correct);

    if (onSubmitAnswerSync) {
      onSubmitAnswerSync(chosenAnswer, correct, pts, timeTaken);
    }
  };

  // 1. Single Choice
  const handleSelectSingle = (option: string) => {
    if (isAnswered || !currentQ || gameState?.isPaused) return;
    const correct = option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();
    setSelectedOption(option);
    submitAnswer(option, correct);
  };

  // 2. Multiple Choice Toggle
  const handleToggleMultiple = (option: string) => {
    if (isAnswered || gameState?.isPaused) return;
    sound.playClick();
    setSelectedMultiple((prev) =>
      prev.includes(option) ? prev.filter((o) => o !== option) : [...prev, option]
    );
  };

  // Submit Multiple Choice
  const handleConfirmMultiple = () => {
    if (isAnswered || selectedMultiple.length === 0 || gameState?.isPaused) return;

    const targetList =
      currentQ.correctAnswers && currentQ.correctAnswers.length > 0
        ? currentQ.correctAnswers
        : currentQ.correctAnswer.split(",").map((s) => s.trim());

    const normTarget = targetList.map((s) => s.toLowerCase().trim()).sort();
    const normSelected = selectedMultiple.map((s) => s.toLowerCase().trim()).sort();

    const correct =
      normTarget.length === normSelected.length &&
      normTarget.every((val, idx) => val === normSelected[idx]);

    submitAnswer(selectedMultiple, correct);
  };

  // 3. Reorder: Drag and Drop & Touch Handlers
  const handleReorderCards = (fromIdx: number, toIdx: number) => {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0) return;
    setReorderItems((prev) => {
      const next = [...prev];
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
  };

  const handleDragStart = (idx: number, e: React.DragEvent) => {
    if (isAnswered || gameState?.isPaused) return;
    setDraggingIndex(idx);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", idx.toString());
  };

  const handleDragOver = (idx: number, e: React.DragEvent) => {
    e.preventDefault();
    if (draggingIndex === null || draggingIndex === idx || isAnswered || gameState?.isPaused) return;
    handleReorderCards(draggingIndex, idx);
    setDraggingIndex(idx);
    sound.playClick();
  };

  const handleDragEnd = () => {
    setDraggingIndex(null);
  };

  const handleTouchStart = (idx: number) => {
    if (isAnswered || gameState?.isPaused) return;
    touchDragIndex.current = idx;
    setDraggingIndex(idx);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchDragIndex.current === null || isAnswered || gameState?.isPaused) return;
    const touch = e.touches[0];
    const el = document.elementFromPoint(touch.clientX, touch.clientY);
    const cardEl = el?.closest("[data-reorder-index]");
    if (cardEl) {
      const toIdx = parseInt(cardEl.getAttribute("data-reorder-index") || "-1", 10);
      if (toIdx !== -1 && toIdx !== touchDragIndex.current && toIdx < reorderItems.length) {
        handleReorderCards(touchDragIndex.current, toIdx);
        touchDragIndex.current = toIdx;
        setDraggingIndex(toIdx);
        sound.playClick();
      }
    }
  };

  const handleTouchEnd = () => {
    touchDragIndex.current = null;
    setDraggingIndex(null);
  };

  // Step-by-step gradual auto-reordering animation during ANSWER_REVEAL
  // Use serialized key so room polling (new currentQ object reference) never cancels running animation timers
  const rawTargetReorder = currentQ?.correctOrder?.length
    ? currentQ.correctOrder
    : currentQ?.options || [];
  const targetReorderKey = JSON.stringify(rawTargetReorder);
  const targetReorder = useMemo(() => rawTargetReorder, [targetReorderKey]);

  useEffect(() => {
    if (!showAnswerReveal || qType !== "REORDER" || !targetReorder.length) {
      setRevealedCorrectUpTo(-1);
      return;
    }

    const timers: ReturnType<typeof setTimeout>[] = [];
    const totalItems = targetReorder.length;

    for (let step = 0; step < totalItems; step++) {
      const delay = 350 + step * 450;
      const t = setTimeout(() => {
        setReorderItems((prev) => {
          const next = prev.length > 0 ? [...prev] : [...targetReorder];
          const targetItem = targetReorder[step];
          const currIdx = next.findIndex(
            (it) => it.trim().toLowerCase() === targetItem.trim().toLowerCase()
          );
          if (currIdx !== -1 && currIdx !== step) {
            const [moved] = next.splice(currIdx, 1);
            next.splice(step, 0, moved);
          }
          return next;
        });

        setRevealedCorrectUpTo(step);

        if (step === totalItems - 1) {
          sound.playCorrect();
        } else {
          sound.playClick();
        }
      }, delay);

      timers.push(t);
    }

    return () => {
      timers.forEach(clearTimeout);
    };
  }, [showAnswerReveal, qType, currentIndex, targetReorderKey]);

  // 3. Reorder: Move Item Up/Down (Keyboard/Buttons fallback)
  const handleMoveReorder = (idx: number, direction: "UP" | "DOWN") => {
    if (isAnswered || gameState?.isPaused) return;
    sound.playClick();
    const targetIdx = direction === "UP" ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= reorderItems.length) return;

    handleReorderCards(idx, targetIdx);
  };

  // Submit Reorder
  const handleConfirmReorder = () => {
    if (isAnswered || reorderItems.length === 0 || gameState?.isPaused) return;

    const targetOrder = currentQ.correctOrder || currentQ.options || [];
    const correct =
      targetOrder.length === reorderItems.length &&
      targetOrder.every((item, idx) => item.trim().toLowerCase() === reorderItems[idx].trim().toLowerCase());

    submitAnswer(reorderItems, correct);
  };

  // 4. Range: Adjust Slider
  const handleAdjustRange = (delta: number) => {
    if (isAnswered || gameState?.isPaused) return;
    sound.playClick();
    const min = currentQ.rangeMin ?? 0;
    const max = currentQ.rangeMax ?? 100;
    const nextVal = Math.min(max, Math.max(min, sliderValue + delta));
    setSliderValue(nextVal);
  };

  // Helper: resolve 1 or more tolerance tiers for RANGE questions
  const getRangeTiers = (q?: Question): { tolerance: number; ratio: number }[] => {
    if (!q) return [];
    if (Array.isArray(q.rangeTiers) && q.rangeTiers.length > 0) {
      return [...q.rangeTiers].sort((a, b) => a.tolerance - b.tolerance);
    }
    const tol = Math.max(0, q.rangeTolerance ?? 0);
    if (tol <= 0) return [];
    if (tol === 1) return [{ tolerance: 1, ratio: 0.8 }];
    if (tol === 2) {
      return [
        { tolerance: 1, ratio: 0.8 },
        { tolerance: 2, ratio: 0.6 },
      ];
    }
    const t1 = Math.max(1, Math.round(tol / 3));
    const t2 = Math.max(t1 + 1, Math.round((tol * 2) / 3));
    const t3 = Math.max(t2 + 1, tol);
    return [
      { tolerance: t1, ratio: 0.8 },
      { tolerance: t2, ratio: 0.6 },
      { tolerance: t3, ratio: 0.4 },
    ];
  };

  // Submit Range Slider
  const handleConfirmRange = () => {
    if (isAnswered || gameState?.isPaused) return;

    const target = currentQ.rangeCorrect ?? (parseInt(currentQ.correctAnswer) || 0);
    const diff = Math.abs(sliderValue - target);
    const tiers = getRangeTiers(currentQ);

    if (diff === 0) {
      submitAnswer(sliderValue, true, 1.0);
      return;
    }

    const matchedTier = tiers.find((t) => diff <= t.tolerance);
    if (matchedTier) {
      submitAnswer(sliderValue, true, matchedTier.ratio);
    } else {
      submitAnswer(sliderValue, false, 0);
    }
  };

  // 5. Type Answer (Vietnamese case-insensitive, tone-insensitive, prefix-stripped)
  const handleConfirmTypeAnswer = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isAnswered || !typedAnswer.trim() || gameState?.isPaused) return;

    const correct = isVietnameseAnswerMatch(
      typedAnswer,
      currentQ.correctAnswer,
      currentQ.acceptedAnswers
    );
    submitAnswer(typedAnswer.trim(), correct);
  };

  // Save to PostgreSQL leaderboard on finish
  const saveLeaderboardScore = async (finalScore: number, accuracy: number, maxStreak: number) => {
    try {
      const res = await fetch("/api/leaderboard", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id || null,
          username: playerName,
          roomId,
          roomTitle,
          format: "STANDARD",
          score: finalScore,
          accuracy,
          highestStreak: maxStreak,
        }),
      });
      const data = await res.json();
      setSavedStatus({
        saved: data.saved,
        message: data.message,
      });

      // Also sync score to live room for multiplayer PvP
      if (roomId && roomId !== "default-room") {
        fetch("/api/rooms", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "UPDATE_SCORE",
            roomId,
            playerId: user?.id || playerName,
            score: finalScore,
            accuracy,
            highestStreak: maxStreak,
          }),
        }).catch(() => {});
      }
    } catch {
      // ignore
    }
  };

  // Advance to next question
  const handleNext = () => {
    sound.playClick();
    if (gameState) {
      if (onNextPhase) onNextPhase();
      return;
    }
    if (currentIndex + 1 >= totalQuestions) {
      setIsFinished(true);
      sound.playVictory();
      playConfetti();
      const accuracy = Math.round(((correctCount + (isCorrect ? 1 : 0)) / totalQuestions) * 100);
      const finalScore = score + (isCorrect ? earnedPoints : 0);
      saveLeaderboardScore(finalScore, accuracy, highestStreak);
      onFinish?.(finalScore, accuracy);
    } else {
      const nextIdx = currentIndex + 1;
      setLocalCurrentIndex(nextIdx);
      setSelectedOption(null);
      setSelectedMultiple([]);
      setTypedAnswer("");
      setIsAnswered(false);
      setIsCorrect(null);
      setIsClipPausedAtCutPoint(false);
      setTimeRemaining(questions[nextIdx]?.timeLimit || timePerQuestion);
    }
  };

  // Restart quiz
  const handleRestart = () => {
    sound.playClick();
    setLocalCurrentIndex(0);
    setSelectedOption(null);
    setSelectedMultiple([]);
    setTypedAnswer("");
    setIsAnswered(false);
    setIsCorrect(null);
    setIsClipPausedAtCutPoint(false);
    setRevealedCorrectUpTo(-1);
    setDraggingIndex(null);
    setScore(0);
    setStreak(0);
    setHighestStreak(0);
    setCorrectCount(0);
    setIsFinished(false);
    setSavedStatus(null);
    setTimeRemaining(questions[0]?.timeLimit || timePerQuestion);
  };

  // Option theme palette (QUIZ.com-inspired high-contrast pastel pills)
  const optionThemes = [
    { bg: "bg-[#A8F5CF] hover:bg-[#91efc0] text-slate-950 border-2 border-black shadow-[0_3px_0_#000]", shape: "A" },
    { bg: "bg-[#CEEE7A] hover:bg-[#c1e85e] text-slate-950 border-2 border-black shadow-[0_3px_0_#000]", shape: "B" },
    { bg: "bg-[#FFC371] hover:bg-[#ffb552] text-slate-950 border-2 border-black shadow-[0_3px_0_#000]", shape: "C" },
    { bg: "bg-[#FFA3A3] hover:bg-[#ff8c8c] text-slate-950 border-2 border-black shadow-[0_3px_0_#000]", shape: "D" },
    { bg: "bg-[#D8B4FE] hover:bg-[#c89bfc] text-slate-950 border-2 border-black shadow-[0_3px_0_#000]", shape: "E" },
  ];

  // Dynamic Image Blur/Pixel reveal calculation linked to timer countdown
  const totalQTime = currentQ?.timeLimit || timePerQuestion;
  const timeProgress = Math.min(1, Math.max(0, timeRemaining / Math.max(totalQTime, 1))); // 1 -> 0
  const dynamicBlurPx = manualUnveilImage || (isAnswered && showAnswerReveal) ? 0 : Math.round(timeProgress * 22);

  // Sound and confetti when reveal triggers
  const hasRevealedSoundRef = useRef<number>(-1);
  useEffect(() => {
    if (showAnswerReveal && hasRevealedSoundRef.current !== currentIndex) {
      hasRevealedSoundRef.current = currentIndex;
      if (isCorrect) {
        sound.playCorrect();
        playConfetti();
      } else if (isCorrect === false) {
        sound.playWrong();
      }
    }
  }, [showAnswerReveal, currentIndex, isCorrect]);

  // Classify contestants for right/wrong breakdown
  const correctPlayers: { player: any; points: number; answer?: any }[] = [];
  const wrongPlayers: { player: any; answer?: any }[] = [];
  if (players && gameState?.answers) {
    players.forEach((p) => {
      const pAns = gameState.answers[p.id] || gameState.answers[p.name];
      if (pAns && pAns.isCorrect) {
        correctPlayers.push({ player: p, points: pAns.points, answer: pAns.answer });
      } else {
        wrongPlayers.push({ player: p, answer: pAns?.answer });
      }
    });
  }

  // --- ROUND LEADERBOARD VIEW (MULTIPLAYER REAL-TIME LEADERBOARD BETWEEN QUESTIONS) ---
  if (gameState && gameState.phase === "ROUND_LEADERBOARD") {
    const myAnswerKey = currentPlayerId || playerName || "";
    const myAnswer = gameState.answers?.[myAnswerKey];
    const formattedCorrect =
      currentQ?.type === "RANGE"
        ? `${currentQ.rangeCorrect ?? currentQ.correctAnswer} (Chấp nhận sai số ±${currentQ.rangeTolerance ?? 0})`
        : currentQ?.type === "REORDER"
        ? (currentQ.correctOrder || currentQ.options || []).join(" ➔ ")
        : currentQ?.correctAnswers && currentQ.correctAnswers.length > 0
        ? currentQ.correctAnswers.join(", ")
        : currentQ?.correctAnswer || "";

    return (
      <RoundLeaderboardView
        questionIndex={currentIndex}
        totalQuestions={totalQuestions}
        questionPrompt={currentQ?.prompt || ""}
        correctAnswer={formattedCorrect}
        explanation={currentQ?.explanation}
        players={players || []}
        roundAnswers={gameState?.answers}
        currentPlayerId={currentPlayerId || ""}
        currentPlayerName={playerName}
        myAnswer={myAnswer}
        secondsLeft={timeRemaining}
        isHost={Boolean(isHost)}
        pinCode={pinCode}
        roomTitle={roomTitle}
        onNextQuestion={() => onNextPhase?.()}
      />
    );
  }

  // --- GAME OVER VIEW ---
  const isGameOver = isFinished || gameState?.phase === "FINISHED";
  if (isGameOver) {
    const accuracy = Math.round((correctCount / Math.max(totalQuestions, 1)) * 100);
    return (
      <div className="w-full max-w-2xl mx-auto py-8 px-4 flex flex-col items-center">
        <div className="w-full bg-[#FFFDF9] rounded-3xl p-8 border-[3px] border-black shadow-[6px_7px_0px_#000] flex flex-col items-center text-center animate-scaleUp">
          <div className="w-20 h-20 rounded-full bg-[#FFB74D] border-[2.5px] border-black flex items-center justify-center text-4xl shadow-[3px_3px_0px_#000] mb-4 animate-bounce">
            🏆
          </div>

          <span className="text-xs font-black uppercase tracking-widest text-black bg-[#C7F284] px-3.5 py-1 rounded-full border-2 border-black shadow-[1px_1px_0px_#000] mb-2">
            HOÀN THÀNH BÀI THI
          </span>
          <h2 className="text-2xl sm:text-3xl font-black text-slate-900 mb-1">{roomTitle}</h2>

          <div className="text-xs font-bold text-slate-600 mb-5">
            Thí sinh: <span className="text-black font-black underline">{playerName}</span>
            {!user && <span className="text-rose-600 ml-1.5">(Chưa đăng nhập)</span>}
          </div>

          {/* Big Score Card */}
          <div className="w-full grid grid-cols-3 gap-2 p-4 rounded-2xl bg-white border-2 border-black shadow-[3px_3px_0px_#000] mb-5">
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-black text-slate-400 uppercase">Tổng điểm</span>
              <span className="text-2xl sm:text-3xl font-black text-[#B45309]">
                {liveScore.toLocaleString()}
              </span>
            </div>
            <div className="flex flex-col items-center border-x-2 border-slate-200">
              <span className="text-[10px] font-black text-slate-400 uppercase">Chính xác</span>
              <span className="text-2xl sm:text-3xl font-black text-emerald-600">{accuracy}%</span>
            </div>
            <div className="flex flex-col items-center">
              <span className="text-[10px] font-black text-slate-400 uppercase">Streak cao nhất</span>
              <span className="text-2xl sm:text-3xl font-black text-rose-500 flex items-center gap-1">
                🔥 {highestStreak}
              </span>
            </div>
          </div>

          {/* Saved Status Banner */}
          {savedStatus && (
            <div
              className={cn(
                "w-full p-4 rounded-2xl border-2 border-black shadow-[2px_2px_0px_#000] mb-6 text-left flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs",
                savedStatus.saved ? "bg-[#C7F284]/40 text-black" : "bg-[#FFA39E]/40 text-black"
              )}
            >
              <div className="flex items-start gap-2">
                {savedStatus.saved ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-rose-700 shrink-0 mt-0.5" />
                )}
                <span className="font-bold leading-relaxed">{savedStatus.message}</span>
              </div>

              {!user && (
                <button
                  onClick={() => openAuthModal("LOGIN")}
                  className="px-4 py-2 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none shrink-0"
                >
                  Đăng nhập ngay
                </button>
              )}
            </div>
          )}

          {/* PvP Room Leaderboard if multiplayer room */}
          {players && players.length > 1 && (
            <div className="w-full bg-[#183A37] text-white p-5 rounded-2xl border-2 border-black shadow-[3px_3px_0px_#000] mb-6 text-left">
              <div className="flex items-center justify-between border-b border-white/20 pb-2 mb-3">
                <span className="text-xs font-black uppercase text-[#C7F284] flex items-center gap-1.5">
                  <Trophy className="w-4 h-4 text-amber-400" /> Bảng xếp hạng phòng đấu PvP
                </span>
                <span className="text-[11px] text-slate-300 font-bold">{players.length} thí sinh</span>
              </div>
              <div className="flex flex-col gap-2">
                {[...players]
                  .sort((a, b) => {
                    const scoreA = a.name === playerName ? score : a.score || 0;
                    const scoreB = b.name === playerName ? score : b.score || 0;
                    return scoreB - scoreA;
                  })
                  .map((p, idx) => (
                    <div
                      key={p.id || idx}
                      className={cn(
                        "flex items-center justify-between p-2.5 rounded-xl border transition-all",
                        idx === 0
                          ? "bg-gradient-to-r from-[#FFB74D]/35 to-[#FFE58F]/20 border-[#FFB74D]"
                          : p.name === playerName
                          ? "bg-white/20 border-[#C7F284]"
                          : "bg-white/10 border-white/10"
                      )}
                    >
                      <div className="flex items-center gap-2.5">
                        <span className="w-6 h-6 rounded-full bg-[#FFB74D] text-black font-black text-xs flex items-center justify-center border border-black shrink-0">
                          {idx === 0 ? "🥇" : idx === 1 ? "🥈" : idx === 2 ? "🥉" : idx + 1}
                        </span>
                        <AvatarDisplay avatar={p.avatar} size="sm" />
                        <span className="text-xs font-bold text-white truncate max-w-[150px]">
                          {p.name}
                        </span>
                        {idx === 0 && (
                          <span className="text-[9px] font-black uppercase bg-[#FFB74D] text-black px-1.5 py-0.5 rounded">
                            👑 Vô địch
                          </span>
                        )}
                        {p.name === playerName && (
                          <span className="text-[9px] font-black uppercase bg-[#C7F284] text-black px-1.5 py-0.5 rounded">
                            Bạn
                          </span>
                        )}
                      </div>
                      <span className="text-xs font-mono font-black text-[#C7F284]">
                        {(p.name === playerName ? score : p.score || 0).toLocaleString()} đ
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center justify-center gap-3 w-full">
            <button
              onClick={handleRestart}
              className="flex items-center gap-2 px-6 py-3 rounded-full bg-[#FFB74D] hover:bg-[#ffa726] text-black font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <RotateCcw className="w-4 h-4" /> Làm lại bài thi
            </button>
            <Link
              href="/leaderboard"
              className="flex items-center gap-1.5 px-6 py-3 rounded-full bg-[#C7F284] hover:bg-[#bde672] text-black font-black text-xs border-2 border-black shadow-[2px_3px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
            >
              <Trophy className="w-4 h-4" /> Bảng xếp hạng
            </Link>
            {onExit && (
              <button
                onClick={onExit}
                className="px-5 py-3 rounded-full bg-white text-slate-700 font-bold text-xs border-2 border-black shadow-[2px_2px_0px_#000] hover:bg-slate-50 transition-colors"
              >
                Rời phòng
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  const timePercent = Math.round((timeRemaining / Math.max(totalQTime, 1)) * 100);
  const speedRatioNow = Math.max(0, Math.min(1, timeRemaining / Math.max(totalQTime, 1)));
  const currentPotentialPoints = Math.round(
    (currentQ?.points || 1000) * (qType === "SINGLE" ? 0.5 + 0.5 * speedRatioNow : 0.6 + 0.4 * speedRatioNow)
  );

  return (
    <div className="w-full max-w-7xl mx-auto py-3 px-2 sm:px-4 flex flex-col gap-3.5">
      {/* 1. COMPACT UNIFIED HEADER (Quiz.com Style - Gộp thông tin tinh gọn, không chiếm diện tích) */}
      <header className="w-full bg-white rounded-2xl sm:rounded-3xl border-[2.5px] border-black shadow-[3px_4px_0px_#000] p-2.5 sm:p-3.5 flex flex-col gap-2.5 relative select-none">
        <div className="flex items-center justify-between gap-2 sm:gap-4 flex-wrap">
          {/* Left section: Back button, Logo/Title & PIN code */}
          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={onExit}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-slate-100 hover:bg-slate-200 border-2 border-black text-xs font-black text-slate-800 shadow-[1.5px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
              title="Thoát phòng"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Phòng</span>
            </button>

            <div className="flex items-center gap-1 font-black text-slate-900 tracking-tight text-sm sm:text-base">
              <span>QUIZ<span className="text-[#10B981]">.com</span></span>
            </div>

            {pinCode && (
              <span className="text-[11px] sm:text-xs font-mono font-black text-slate-800 bg-[#FEF3C7] px-2.5 py-0.5 rounded-lg border border-black shadow-[1px_1px_0px_#000]">
                PIN {pinCode}
              </span>
            )}

            {roomTitle && (
              <span className="text-xs font-bold text-slate-600 truncate max-w-[120px] sm:max-w-[180px] hidden md:inline">
                {roomTitle}
              </span>
            )}
          </div>

          {/* Center section: Round counter */}
          <div className="flex items-center gap-2">
            <span className="text-xs sm:text-sm font-black text-slate-900 bg-slate-100 px-3 py-1 rounded-full border-2 border-black shadow-[1.5px_2px_0px_#000]">
              Câu {currentIndex + 1}/{totalQuestions}
            </span>
          </div>

          {/* Right section: Player Profile + Streak + Score + Host Actions */}
          <div className="flex items-center gap-2 sm:gap-3 ml-auto sm:ml-0">
            {streak > 1 && (
              <div className="hidden sm:flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFA39E] border border-black text-black text-xs font-black animate-pulse">
                <Flame className="w-3 h-3 text-rose-600 fill-rose-600" />
                <span>x{streak}</span>
              </div>
            )}

            <div className="flex items-center gap-1.5 pl-1 border-l-2 border-black/10">
              <AvatarDisplay avatar={myPlayerRecord?.avatar || "⚡"} size="sm" />
              <div className="flex flex-col text-left">
                {isEditingName && !user ? (
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={playerName}
                      onChange={(e) => {
                        setPlayerName(e.target.value);
                        setGuestName(e.target.value);
                      }}
                      onBlur={() => setIsEditingName(false)}
                      autoFocus
                      className="px-1.5 py-0.5 rounded border border-black text-xs font-black w-24"
                    />
                    <button
                      onClick={() => setIsEditingName(false)}
                      className="px-1.5 py-0.5 rounded bg-[#C7F284] text-black font-black text-[9px] border border-black"
                    >
                      ✓
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => !user && setIsEditingName(true)}
                    className="font-black text-xs text-slate-900 hover:underline flex items-center gap-1"
                    title={!user ? "Nhấn để đổi tên" : "Tài khoản của bạn"}
                  >
                    <span className="truncate max-w-[80px] sm:max-w-[110px]">{playerName}</span>
                    {!user && <span className="text-[10px] text-slate-400 font-normal">✎</span>}
                  </button>
                )}
                <span className="text-[10px] font-mono font-black text-emerald-700">
                  {liveScore.toLocaleString()} đ
                </span>
              </div>
            </div>

            {/* Host Controls */}
            {isHost && (
              <div className="flex items-center gap-1 pl-1">
                <button
                  type="button"
                  onClick={onTogglePause}
                  title={gameState?.isPaused ? "Tiếp tục trận đấu" : "Tạm dừng trận đấu"}
                  className={cn(
                    "p-1.5 sm:px-2.5 sm:py-1 rounded-xl border-2 border-black font-black text-xs shadow-[1.5px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center gap-1",
                    gameState?.isPaused
                      ? "bg-[#C7F284] text-black"
                      : "bg-[#FFE58F] text-amber-950"
                  )}
                >
                  {gameState?.isPaused ? (
                    <Play className="w-3.5 h-3.5 fill-black" />
                  ) : (
                    <Pause className="w-3.5 h-3.5 fill-amber-950" />
                  )}
                  <span className="hidden md:inline">{gameState?.isPaused ? "Tiếp tục" : "Tạm dừng"}</span>
                </button>

                <button
                  type="button"
                  onClick={onSkipQuestion}
                  title="Tua qua câu hỏi"
                  className="p-1.5 sm:px-2.5 sm:py-1 rounded-xl bg-[#FF8E8E] text-black border-2 border-black font-black text-xs shadow-[1.5px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all flex items-center gap-1"
                >
                  <FastForward className="w-3.5 h-3.5 fill-black" />
                  <span className="hidden md:inline">Tua câu</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Integrated Progress Bar with Live Points Thumb + Locked Player Marker */}
        <div className="relative w-full py-2.5 mt-0.5">
          <div className="w-full h-3 bg-slate-100 rounded-full border-2 border-black overflow-hidden">
            <div
              className={cn(
                "h-full transition-all duration-1000 linear",
                gameState?.isPaused
                  ? "bg-[#FFE58F]"
                  : timeRemaining <= 5
                  ? "bg-[#FFA39E]"
                  : "bg-[#10B981]",
                isAnswered && !showAnswerReveal && "opacity-45"
              )}
              style={{ width: `${timePercent}%` }}
            />
          </div>

          {/* Pinned Marker where this player locked in their answer */}
          {isAnswered && lockedMarker && !showAnswerReveal && (
            <div
              className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 z-20 pointer-events-none transition-all duration-300"
              style={{
                left: `clamp(42px, ${lockedMarker.percent}%, calc(100% - 42px))`,
              }}
            >
              <div className="px-2.5 py-0.5 rounded-full border-2 border-black bg-[#FFE58F] text-black shadow-[1.5px_2px_0px_#000] font-mono text-[11px] sm:text-xs font-black whitespace-nowrap flex items-center gap-1">
                <span>🔒 {lockedMarker.points} đ</span>
              </div>
            </div>
          )}

          {/* Live Points Thumb (dims after player answers so they can still track other players) */}
          <div
            className={cn(
              "absolute top-1/2 -translate-y-1/2 -translate-x-1/2 transition-all duration-1000 linear pointer-events-none",
              isAnswered && !showAnswerReveal ? "z-10 opacity-55" : "z-20"
            )}
            style={{
              left: `clamp(38px, ${timePercent}%, calc(100% - 38px))`,
            }}
          >
            <div
              className={cn(
                "px-2.5 py-0.5 rounded-full border-2 shadow-[1.5px_2px_0px_#000] font-mono text-[11px] sm:text-xs font-black whitespace-nowrap flex items-center gap-1",
                gameState?.isPaused
                  ? "border-black bg-[#FFE58F] text-amber-950"
                  : showAnswerReveal
                  ? "border-black bg-slate-200 text-slate-700"
                  : isAnswered
                  ? "border-slate-500 bg-white/85 text-slate-600 shadow-none"
                  : timeRemaining <= 5
                  ? "border-black bg-[#FFA39E] text-rose-950 animate-pulse"
                  : "border-black bg-[#C7F284] text-black"
              )}
            >
              {gameState?.isPaused ? (
                <span>⏸ {currentPotentialPoints}đ</span>
              ) : showAnswerReveal ? (
                <span>Hết giờ</span>
              ) : (
                <span>+{currentPotentialPoints} đ</span>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Paused Banner */}
      {gameState?.isPaused && (
        <div className="w-full bg-[#FFE58F] text-amber-950 p-3 sm:p-4 rounded-2xl border-2 border-black shadow-[3px_4px_0px_#000] flex items-center justify-between text-xs sm:text-sm font-black animate-pulse">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-xl bg-amber-400 border border-black flex items-center justify-center font-black">
              ⏸
            </div>
            <div>
              <div className="font-black">Trận đấu đang tạm dừng bởi chủ phòng</div>
              <div className="text-[11px] font-bold text-amber-800">
                {isHost
                  ? "Bấm nút 'Tiếp tục' ở góc trên để người chơi tiếp tục làm bài"
                  : "Vui lòng chờ chủ phòng tiếp tục ván đấu"}
              </div>
            </div>
          </div>
          <span className="font-mono text-xs bg-black text-[#FFE58F] px-2.5 py-1 rounded-lg border border-black">
            {timeRemaining}s còn lại
          </span>
        </div>
      )}

      {/* Fast Forwarding Acceleration Banner */}
      {isFastForwarding && (
        <div className="w-full bg-[#FFD166] text-black p-3 rounded-2xl border-2 border-black shadow-[3px_4px_0px_#000] flex items-center justify-between text-xs font-black animate-pulse">
          <span className="flex items-center gap-2">
            <span className="text-base">⏩</span>
            <span>Tất cả thí sinh đã nộp bài! Đang tua nhanh thời gian...</span>
          </span>
          <span className="font-mono text-sm bg-black text-[#FFD166] px-2.5 py-0.5 rounded-lg border border-black">
            {timeRemaining}s
          </span>
        </div>
      )}

      {/* 2. MAIN ARENA: Clean QUIZ.com-style Stage (Left: Question + Stacked Pill Answers + Score Bar | Right: Large 16:9 Media) */}
      {(() => {
        const hasQuestionImage = Boolean(currentQ?.imageUrl && isValidImageUrl(currentQ.imageUrl));
        const hasActiveMedia = Boolean(
          (showAnswerReveal && hasExplanationVideo && explanationYoutubeEmbed) ||
          (showAnswerReveal && hasExplanationImage && explanationImageUrl) ||
          (!showAnswerReveal && youtubeEmbed) ||
          hasQuestionImage
        );

        return (
          <div className="w-full bg-[#163C42] rounded-3xl border-[2.5px] border-black shadow-[4px_5px_0px_#000] p-5 sm:p-8 lg:p-10 min-h-[460px] flex flex-col justify-center gap-6 relative overflow-hidden">
            <div
              className={cn(
                "w-full mx-auto relative z-10",
                hasActiveMedia
                  ? "grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center max-w-6xl"
                  : "flex flex-col items-center max-w-2xl"
              )}
            >
              {/* --- LEFT / MAIN COLUMN: QUESTION PROMPT + STACKED ANSWERS + SCORE BAR --- */}
              <div
                className={cn(
                  "w-full flex flex-col items-center gap-4",
                  hasActiveMedia ? "lg:col-span-5" : "max-w-xl"
                )}
              >
                {/* Subtle Category & Question Type Badges */}
                <div className="flex items-center justify-center gap-2 flex-wrap">
                  <span className="text-[11px] font-black text-slate-950 bg-[#FFE58F] px-3 py-0.5 rounded-full border border-black shadow-[1px_1px_0px_#000]">
                    {currentQ.category || "Tổng hợp"}
                  </span>
                  <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-white/15 text-white/95 border border-white/25">
                    {qType === "MULTIPLE"
                      ? "Chọn nhiều đáp án"
                      : qType === "REORDER"
                      ? "Sắp xếp thứ tự"
                      : qType === "RANGE"
                      ? "Ước lượng con số"
                      : qType === "TYPE_ANSWER"
                      ? "Gõ câu trả lời"
                      : "Chọn 1 đáp án"}
                  </span>
                </div>

                {/* Bold High-Contrast Question Prompt (Always at TOP of Left Column) */}
                <h2 className="text-xl sm:text-2xl lg:text-[26px] font-black text-white leading-snug text-center drop-shadow-[0_2px_0_rgba(0,0,0,0.85)] px-1">
                  {currentQ.prompt}
                </h2>

                {/* Multiplayer Live Waiting Banner */}
                {isAnswered && !isFastForwarding && gameState && gameState.phase === "QUESTION" && !showAnswerReveal && (
                  <div className="w-full max-w-md bg-white/95 text-indigo-950 px-3.5 py-2.5 rounded-2xl border-2 border-black shadow-[2px_3px_0px_#000] flex items-center justify-between text-xs font-black animate-scaleUp">
                    <div className="flex items-center gap-2">
                      <span>🔒</span>
                      <span>
                        Đã khóa đáp án ({answeredCount}/{totalPlayersCount})
                      </span>
                    </div>
                    <span className="font-mono text-xs bg-[#FFE58F] text-black px-2 py-0.5 rounded-lg border border-black">
                      {timeRemaining}s
                    </span>
                  </div>
                )}

                {/* Solo Waiting Banner */}
                {isAnswered && !gameState && !showAnswerReveal && (
                  <div className="w-full max-w-md bg-white/95 text-indigo-950 px-3.5 py-2.5 rounded-2xl border-2 border-black shadow-[2px_3px_0px_#000] flex items-center justify-between text-xs font-black animate-scaleUp">
                    <span>🔒 Đã ghi nhận ({timeRemaining}s)</span>
                    <button
                      type="button"
                      onClick={() => setTimeRemaining(0)}
                      className="px-2.5 py-1 rounded-xl bg-[#C7F284] hover:bg-[#bde672] text-black font-black text-xs border border-black active:scale-95 transition-all"
                    >
                      Xem ngay ➔
                    </button>
                  </div>
                )}

                {/* --- 5 INTERACTIVE GAMEPLAY VIEWS (Vertically Stacked Pill Layout) --- */}
                <div className="w-full max-w-md flex flex-col gap-3">
                  {/* 1. SINGLE CHOICE */}
                  {qType === "SINGLE" && (
                    <div className="flex flex-col gap-2.5 w-full">
                      {currentQ.options?.map((option, idx) => {
                        const theme = optionThemes[idx % optionThemes.length];
                        const isSelected = selectedOption === option;
                        const isCorrectAnswer =
                          option.trim().toLowerCase() === currentQ.correctAnswer.trim().toLowerCase();

                        let cardStyle = theme.bg;

                        if (isAnswered) {
                          if (showAnswerReveal) {
                            if (isCorrectAnswer) {
                              cardStyle =
                                "bg-[#A8F5CF] text-slate-950 border-[2.5px] border-black ring-4 ring-emerald-300/90 shadow-[0_4px_0_#000] scale-[1.02]";
                            } else if (isSelected && !isCorrect) {
                              cardStyle = "bg-[#FF8E8E] text-slate-950 border-[2.5px] border-black opacity-90";
                            } else {
                              cardStyle =
                                "bg-white/15 text-white/50 border-2 border-white/15 opacity-55 cursor-not-allowed shadow-none";
                            }
                          } else {
                            if (isSelected) {
                              cardStyle =
                                "bg-white text-slate-950 border-[3px] border-black ring-4 ring-[#FFE58F] shadow-[0_3px_0_#000] scale-[1.01]";
                            } else {
                              cardStyle =
                                "bg-white/15 text-white/50 border-2 border-white/15 opacity-55 cursor-not-allowed shadow-none";
                            }
                          }
                        }

                        return (
                          <button
                            key={idx}
                            disabled={isAnswered || Boolean(gameState?.isPaused)}
                            onClick={() => handleSelectSingle(option)}
                            className={cn(
                              "w-full py-3.5 px-6 rounded-full flex items-center justify-center gap-2.5 text-center font-black text-sm sm:text-base transition-all duration-150 active:translate-y-[2px] active:shadow-none relative",
                              cardStyle,
                              gameState?.isPaused && "opacity-60 cursor-not-allowed"
                            )}
                          >
                            {isAnswered && !showAnswerReveal && isSelected && (
                              <span className="text-sm shrink-0">🔒</span>
                            )}
                            {showAnswerReveal && isCorrectAnswer && (
                              <CheckCircle2 className="w-5 h-5 text-emerald-800 shrink-0" />
                            )}
                            {showAnswerReveal && isSelected && !isCorrectAnswer && (
                              <XCircle className="w-5 h-5 text-rose-800 shrink-0" />
                            )}
                            <span className="leading-snug">{option}</span>
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* 2. MULTIPLE CHOICE */}
                  {qType === "MULTIPLE" && (
                    <div className="flex flex-col gap-2.5 w-full">
                      {currentQ.options?.map((option, idx) => {
                        const theme = optionThemes[idx % optionThemes.length];
                        const isChecked = selectedMultiple.includes(option);
                        const targetList =
                          currentQ.correctAnswers && currentQ.correctAnswers.length > 0
                            ? currentQ.correctAnswers
                            : currentQ.correctAnswer.split(",").map((s) => s.trim());
                        const isTargetAnswer = targetList.some(
                          (t) => t.trim().toLowerCase() === option.trim().toLowerCase()
                        );

                        let cardStyle = isChecked
                          ? `${theme.bg} ring-4 ring-white scale-[1.01]`
                          : "bg-white/95 hover:bg-white text-slate-950 border-2 border-black shadow-[0_3px_0_#000]";

                        if (isAnswered) {
                          if (showAnswerReveal) {
                            if (isTargetAnswer) {
                              cardStyle =
                                "bg-[#A8F5CF] text-slate-950 border-[2.5px] border-black ring-4 ring-emerald-300 shadow-[0_3px_0_#000]";
                            } else if (isChecked && !isTargetAnswer) {
                              cardStyle = "bg-[#FF8E8E] text-slate-950 border-[2.5px] border-black";
                            } else {
                              cardStyle = "bg-white/15 text-white/50 border-2 border-white/15 opacity-55 shadow-none";
                            }
                          } else {
                            if (isChecked) {
                              cardStyle =
                                "bg-white text-slate-950 border-[3px] border-black ring-4 ring-[#FFE58F] shadow-[0_3px_0_#000]";
                            } else {
                              cardStyle = "bg-white/15 text-white/50 border-2 border-white/15 opacity-55 shadow-none";
                            }
                          }
                        }

                        return (
                          <button
                            key={idx}
                            disabled={isAnswered || Boolean(gameState?.isPaused)}
                            onClick={() => handleToggleMultiple(option)}
                            className={cn(
                              "w-full py-3 px-5 rounded-full flex items-center gap-3 text-left font-black text-sm transition-all duration-150 active:translate-y-[2px] active:shadow-none",
                              cardStyle,
                              gameState?.isPaused && "opacity-60 cursor-not-allowed"
                            )}
                          >
                            <div className="w-6 h-6 rounded-full bg-black/10 border border-black flex items-center justify-center text-xs font-black shrink-0">
                              {isChecked ? "✓" : String.fromCharCode(65 + idx)}
                            </div>
                            <span className="flex-1 leading-snug">{option}</span>
                          </button>
                        );
                      })}

                      {!isAnswered && (
                        <button
                          type="button"
                          disabled={selectedMultiple.length === 0 || Boolean(gameState?.isPaused)}
                          onClick={handleConfirmMultiple}
                          className="mt-1 w-full py-3 rounded-full bg-[#FFE58F] hover:bg-[#ffd966] text-slate-950 font-black text-sm border-2 border-black shadow-[0_3px_0_#000] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          <CheckSquare className="w-4 h-4" /> Xác nhận ({selectedMultiple.length} đã chọn)
                        </button>
                      )}
                    </div>
                  )}

                  {/* 3. REORDER VIEW (Drag and Drop + Step-by-Step Reveal) */}
                  {qType === "REORDER" && (
                    <div className="w-full flex flex-col gap-2.5">
                      <div className="text-[11px] font-black text-white/85 text-center uppercase tracking-wider flex items-center justify-center gap-1.5">
                        {showAnswerReveal ? (
                          <span className="text-[#A8F5CF] font-black animate-pulse flex items-center gap-1">
                            <span className="w-2 h-2 rounded-full bg-[#A8F5CF] animate-ping inline-block" />
                            Đang đưa về đúng thứ tự...
                          </span>
                        ) : isAnswered ? (
                          <span className="text-[#FFE58F]">Đã khóa thứ tự của bạn 🔒</span>
                        ) : (
                          <span>Kéo & thả các thẻ theo đúng thứ tự:</span>
                        )}
                      </div>

                      <div
                        className="relative w-full"
                        style={{ height: `${reorderItems.length * 58}px` }}
                      >
                        {reorderItems.map((item, idx) => {
                          const isCorrectSlot = showAnswerReveal && idx <= revealedCorrectUpTo;
                          const reorderColors = [
                            "bg-[#A8F5CF]",
                            "bg-[#CEEE7A]",
                            "bg-[#FFC371]",
                            "bg-[#FFA3A3]",
                            "bg-[#D8B4FE]",
                            "bg-[#9BF6FF]",
                          ];
                          const origSrc = currentQ.options || currentQ.correctOrder || reorderItems;
                          const origIdx = origSrc.indexOf(item);
                          const itemBg = reorderColors[(origIdx !== -1 ? origIdx : idx) % reorderColors.length];

                          return (
                            <div
                              key={item}
                              data-reorder-index={idx}
                              draggable={!isAnswered && !gameState?.isPaused}
                              onDragStart={(e) => handleDragStart(idx, e)}
                              onDragOver={(e) => handleDragOver(idx, e)}
                              onDragEnd={handleDragEnd}
                              onTouchStart={() => handleTouchStart(idx)}
                              onTouchMove={handleTouchMove}
                              onTouchEnd={handleTouchEnd}
                              style={{
                                transform: `translateY(${idx * 58}px)`,
                                transition:
                                  "transform 450ms cubic-bezier(0.34, 1.25, 0.64, 1), background-color 300ms, border-color 300ms",
                              }}
                              className={cn(
                                "absolute left-0 right-0 h-[50px] px-4 rounded-full border-2 border-black flex items-center justify-between gap-2.5 shadow-[0_3px_0_#000] select-none touch-none",
                                isAnswered
                                  ? showAnswerReveal
                                    ? isCorrectSlot
                                      ? "bg-[#A8F5CF] text-black border-black ring-2 ring-white z-10"
                                      : `${itemBg} text-slate-800 border-dashed opacity-75`
                                    : `${itemBg} text-slate-900`
                                  : `${itemBg} text-slate-950 cursor-grab active:cursor-grabbing`,
                                draggingIndex === idx &&
                                  "opacity-85 scale-[1.02] shadow-[0_8px_16px_rgba(0,0,0,0.35)] ring-2 ring-white z-30"
                              )}
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <span
                                  className={cn(
                                    "w-6 h-6 rounded-full font-black text-xs flex items-center justify-center shrink-0 border border-black transition-colors",
                                    isCorrectSlot
                                      ? "bg-emerald-700 text-white border-emerald-900"
                                      : "bg-black text-white"
                                  )}
                                >
                                  {isCorrectSlot ? "✓" : idx + 1}
                                </span>
                                <span className="font-black text-xs sm:text-sm truncate leading-snug text-slate-950">
                                  {item}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                {showAnswerReveal ? (
                                  isCorrectSlot ? (
                                    <span className="text-[10px] font-black text-emerald-950 bg-white/90 px-2 py-0.5 rounded-full border border-emerald-600">
                                      #{idx + 1} ✓
                                    </span>
                                  ) : (
                                    <span className="text-[10px] font-bold text-amber-900 bg-amber-100 px-2 py-0.5 rounded-full animate-pulse">
                                      ...
                                    </span>
                                  )
                                ) : !isAnswered ? (
                                  <GripVertical className="w-4 h-4 text-black/70 shrink-0 cursor-grab" />
                                ) : null}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {!isAnswered && (
                        <button
                          type="button"
                          disabled={Boolean(gameState?.isPaused)}
                          onClick={handleConfirmReorder}
                          className="mt-1 w-full py-3 rounded-full bg-[#FFE58F] hover:bg-[#ffd966] text-slate-950 font-black text-sm border-2 border-black shadow-[0_3px_0_#000] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                        >
                          <ArrowUpDown className="w-4 h-4" /> Xác nhận thứ tự
                        </button>
                      )}
                    </div>
                  )}

                  {/* 4. RANGE VIEW */}
                  {qType === "RANGE" && (() => {
                    const tiers = getRangeTiers(currentQ);
                    const baseRangePts = currentQ.points || 1000;
                    const targetVal = currentQ.rangeCorrect ?? (parseInt(currentQ.correctAnswer) || 0);
                    const currentDiff = Math.abs(sliderValue - targetVal);

                    return (
                      <div className="w-full bg-white/95 rounded-2xl p-4 sm:p-5 border-2 border-black shadow-[0_4px_0_#000] flex flex-col gap-3.5">
                        <div className="flex flex-col items-center gap-1">
                          <span className="text-[11px] font-black text-slate-500 uppercase">
                            {isAnswered ? "Con số đã chọn:" : "Kéo thanh trượt chọn số:"}
                          </span>
                          <div className="px-6 py-1.5 rounded-full bg-[#D8B4FE] border-2 border-black shadow-[0_2px_0_#000] text-3xl font-black text-slate-950 font-mono">
                            {sliderValue}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-center gap-1.5">
                          <span
                            className={cn(
                              "px-2.5 py-0.5 rounded-full text-[11px] font-black border border-black",
                              showAnswerReveal && currentDiff === 0
                                ? "bg-[#A8F5CF] text-black ring-2 ring-emerald-600"
                                : "bg-emerald-50 text-emerald-900"
                            )}
                          >
                            Chuẩn ({showAnswerReveal ? targetVal : "?"}): {baseRangePts}đ
                          </span>
                          {tiers.map((tier, tIdx) => {
                            const prevTol = tIdx === 0 ? 0 : tiers[tIdx - 1].tolerance;
                            const isHit = showAnswerReveal && currentDiff > prevTol && currentDiff <= tier.tolerance;
                            return (
                              <span
                                key={tier.tolerance}
                                className={cn(
                                  "px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-black/60",
                                  isHit
                                    ? "bg-[#FFE58F] text-black font-black border-black ring-2 ring-amber-500"
                                    : "bg-slate-50 text-slate-700"
                                )}
                              >
                                ±{tier.tolerance}: {Math.round(baseRangePts * tier.ratio)}đ
                              </span>
                            );
                          })}
                        </div>

                        {!isAnswered && (
                          <div className="flex items-center justify-center gap-1.5">
                            <button
                              type="button"
                              disabled={Boolean(gameState?.isPaused)}
                              onClick={() => handleAdjustRange(-10)}
                              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 border-2 border-black font-black text-xs disabled:opacity-40"
                            >
                              -10
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(gameState?.isPaused)}
                              onClick={() => handleAdjustRange(-1)}
                              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 border-2 border-black font-black text-xs flex items-center justify-center disabled:opacity-40"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(gameState?.isPaused)}
                              onClick={() => handleAdjustRange(1)}
                              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 border-2 border-black font-black text-xs flex items-center justify-center disabled:opacity-40"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              disabled={Boolean(gameState?.isPaused)}
                              onClick={() => handleAdjustRange(10)}
                              className="px-2.5 py-1 rounded-full bg-slate-100 hover:bg-slate-200 border-2 border-black font-black text-xs disabled:opacity-40"
                            >
                              +10
                            </button>
                          </div>
                        )}

                        <div className="flex flex-col gap-1">
                          <input
                            type="range"
                            disabled={isAnswered || Boolean(gameState?.isPaused)}
                            min={currentQ.rangeMin ?? 0}
                            max={currentQ.rangeMax ?? 100}
                            value={sliderValue}
                            onChange={(e) => setSliderValue(parseInt(e.target.value) || 0)}
                            className="w-full h-2.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-black border border-black disabled:opacity-50"
                          />
                          <div className="flex justify-between text-[11px] font-black text-slate-500">
                            <span>{currentQ.rangeMin ?? 0}</span>
                            <span>{currentQ.rangeMax ?? 100}</span>
                          </div>
                        </div>

                        {!isAnswered && (
                          <button
                            type="button"
                            disabled={Boolean(gameState?.isPaused)}
                            onClick={handleConfirmRange}
                            className="w-full py-2.5 rounded-full bg-[#A8F5CF] hover:bg-[#91efc0] text-slate-950 font-black text-sm border-2 border-black shadow-[0_3px_0_#000] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                          >
                            <Sliders className="w-4 h-4" /> Xác nhận {sliderValue}
                          </button>
                        )}
                      </div>
                    );
                  })()}

                  {/* 5. TYPE ANSWER */}
                  {qType === "TYPE_ANSWER" && (
                    <form onSubmit={handleConfirmTypeAnswer} className="w-full flex flex-col gap-2.5">
                      <input
                        type="text"
                        disabled={isAnswered || Boolean(gameState?.isPaused)}
                        value={typedAnswer}
                        onChange={(e) => setTypedAnswer(e.target.value)}
                        autoFocus
                        placeholder="Gõ câu trả lời của bạn..."
                        className="w-full px-5 py-3.5 rounded-full bg-white border-2 border-black text-slate-950 font-black text-sm sm:text-base text-center focus:outline-none focus:ring-4 focus:ring-[#A8F5CF] shadow-[0_3px_0_#000] disabled:opacity-70"
                      />
                      {!isAnswered && (
                        <button
                          type="submit"
                          disabled={!typedAnswer.trim() || Boolean(gameState?.isPaused)}
                          className="w-full py-3 rounded-full bg-[#A8F5CF] hover:bg-[#91efc0] text-slate-950 font-black text-sm border-2 border-black shadow-[0_3px_0_#000] active:translate-y-[2px] active:shadow-none transition-all disabled:opacity-50 flex items-center justify-center gap-2"
                        >
                          <Send className="w-4 h-4" /> Gửi đáp án
                        </button>
                      )}
                      {isAnswered && (
                        <div className="text-xs font-bold text-white/90 text-center">
                          Đáp án của bạn: <span className="font-black text-[#FFE58F] underline">{typedAnswer}</span>
                        </div>
                      )}
                    </form>
                  )}
                </div>

                {/* Sleek Inline Score / Timer Progress Bar (QUIZ.com Style below options) */}
                <div className="w-full max-w-md pt-1">
                  <div className="relative w-full h-3.5 bg-black/45 rounded-full border-2 border-black overflow-visible flex items-center">
                    <div
                      className={cn(
                        "h-full rounded-full transition-all duration-1000 linear",
                        gameState?.isPaused
                          ? "bg-[#FFE58F]"
                          : timeRemaining <= 5
                          ? "bg-[#FFA3A3]"
                          : "bg-gradient-to-r from-[#A8F5CF] via-[#FFC371] to-[#FFA3A3]"
                      )}
                      style={{ width: `${timePercent}%` }}
                    />
                    <span
                      className="absolute inset-0 flex items-center justify-center font-mono font-black text-sm text-white select-none pointer-events-none"
                      style={{
                        textShadow:
                          "-1.5px -1.5px 0 #000, 1.5px -1.5px 0 #000, -1.5px 1.5px 0 #000, 1.5px 1.5px 0 #000",
                      }}
                    >
                      {gameState?.isPaused
                        ? `⏸ ${currentPotentialPoints}`
                        : showAnswerReveal
                        ? "0"
                        : isAnswered && lockedMarker
                        ? `🔒 ${lockedMarker.points}`
                        : currentPotentialPoints}
                    </span>
                  </div>
                </div>
              </div>

              {/* --- RIGHT COLUMN: LARGE CLEAN 16:9 MEDIA (Only rendered when media exists) --- */}
              {hasActiveMedia && (
                <div className="w-full lg:col-span-7 flex flex-col gap-3">
                  {/* 1. EXPLANATION VIDEO / SONG LYRICS CONTINUATION PLAYER */}
                  {showAnswerReveal && hasExplanationVideo && explanationYoutubeEmbed ? (
                    <div className="relative w-full aspect-video rounded-2xl overflow-hidden border-[2.5px] border-black shadow-[0_10px_28px_rgba(0,0,0,0.45)] bg-black animate-scaleUp">
                      <iframe
                        ref={explanationIframeRef}
                        src={explanationYoutubeEmbed}
                        title="Explanation Video"
                        referrerPolicy="strict-origin-when-cross-origin"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[135%] h-[135%] pointer-events-none select-none"
                      />
                      <div className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-b from-black via-black/85 to-transparent z-15 pointer-events-none flex items-center px-4">
                        <span className="text-[10px] font-black tracking-widest uppercase text-white/95 flex items-center gap-1.5 drop-shadow">
                          <Music className="w-3.5 h-3.5 text-[#C7F284] animate-bounce inline-block" />
                          {isLyricsCutPointQuestion
                            ? "🎬 Chiếu lại đoạn bị cắt & Hát tiếp câu đúng"
                            : "🎬 Video minh họa đáp án"}
                        </span>
                      </div>
                      <div className="absolute bottom-0 left-0 right-0 h-10 bg-gradient-to-t from-black/90 via-black/60 to-transparent z-15 pointer-events-none" />
                      <div className="absolute inset-0 z-20 pointer-events-auto bg-transparent select-none" />
                      <button
                        type="button"
                        onClick={toggleVideoMute}
                        className="absolute bottom-3 right-3 z-30 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-slate-950 border-2 border-black flex items-center justify-center shadow-md transition-all active:scale-95"
                        title={isMuted ? "Bật tiếng" : "Tắt tiếng"}
                      >
                        {isMuted ? (
                          <VolumeX className="w-4 h-4 text-rose-600" />
                        ) : (
                          <Volume2 className="w-4 h-4 text-slate-950" />
                        )}
                      </button>
                    </div>
                  ) : showAnswerReveal && hasExplanationImage && explanationImageUrl ? (
                    /* 2. EXPLANATION IMAGE DISPLAY */
                    <div className="relative w-full aspect-video rounded-2xl overflow-hidden border-[2.5px] border-black shadow-[0_10px_28px_rgba(0,0,0,0.45)] bg-slate-950 flex items-center justify-center animate-scaleUp">
                      <div className="absolute top-2.5 left-2.5 z-10 bg-black/85 text-white text-[10px] font-black uppercase px-2.5 py-1 rounded-full border border-white/20 flex items-center gap-1 shadow">
                        <ImageIcon className="w-3 h-3 text-[#C7F284]" />
                        <span>Ảnh giải thích đáp án</span>
                      </div>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={explanationImageUrl}
                        alt="Explanation Illustration"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (target.src !== FALLBACK_IMAGE_URL) {
                            target.src = FALLBACK_IMAGE_URL;
                          }
                        }}
                        className="w-full h-full object-contain"
                      />
                    </div>
                  ) : (
                    /* 3. ORIGINAL QUESTION MEDIA (Image or Video) */
                    <>
                      {hasQuestionImage && (
                        <div className="relative w-full aspect-video rounded-2xl overflow-hidden border-[2.5px] border-black shadow-[0_10px_28px_rgba(0,0,0,0.45)] bg-slate-950 flex items-center justify-center">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={currentQ.imageUrl}
                            alt="Question Illustration"
                            onError={(e) => {
                              const target = e.currentTarget;
                              if (target.src !== FALLBACK_IMAGE_URL) {
                                target.src = FALLBACK_IMAGE_URL;
                              }
                            }}
                            className="w-full h-full object-contain transition-all duration-700 ease-out"
                            style={{
                              filter:
                                imageEffect === "BLUR"
                                  ? `blur(${dynamicBlurPx}px)`
                                  : imageEffect === "PIXEL"
                                  ? `blur(${Math.ceil(timeProgress * 3) * 3}px) contrast(${manualUnveilImage || isAnswered ? 100 : 150}%)`
                                  : undefined,
                            }}
                          />
                          {imageEffect !== "NONE" && !isAnswered && (
                            <button
                              type="button"
                              onClick={() => setManualUnveilImage(!manualUnveilImage)}
                              className="absolute top-3 right-3 px-2.5 py-1 rounded-full bg-white/95 hover:bg-white text-black text-[10px] font-black border border-black shadow flex items-center gap-1"
                            >
                              <Eye className="w-3 h-3" />
                              {manualUnveilImage ? "Làm mờ lại" : "Mở rõ ảnh"}
                            </button>
                          )}
                          {imageEffect !== "NONE" && !manualUnveilImage && !isAnswered && (
                            <span className="absolute bottom-3 left-3 bg-black/75 text-white text-[10px] font-mono px-2.5 py-1 rounded-lg">
                              Ảnh mở rõ dần ({Math.round(timeRemaining)}s)
                            </span>
                          )}
                        </div>
                      )}

                      {youtubeEmbed && !showAnswerReveal && (
                        <div className="relative w-full aspect-video rounded-2xl overflow-hidden border-[2.5px] border-black shadow-[0_10px_28px_rgba(0,0,0,0.45)] bg-black">
                          <iframe
                            ref={youtubeIframeRef}
                            src={youtubeEmbed}
                            title="YouTube Video"
                            referrerPolicy="strict-origin-when-cross-origin"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[135%] h-[135%] pointer-events-none select-none"
                          />
                          <div className="absolute top-0 left-0 right-0 h-10 bg-gradient-to-b from-black/90 via-black/60 to-transparent z-15 pointer-events-none flex items-center px-4">
                            <span className="text-[10px] font-black tracking-widest uppercase text-white/90 flex items-center gap-1.5 drop-shadow">
                              <span className="w-2 h-2 rounded-full bg-rose-500 animate-ping inline-block" />
                              Video câu hỏi
                            </span>
                          </div>
                          <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-black/90 via-black/50 to-transparent z-15 pointer-events-none" />

                          {currentQ?.youtubeSpoilerMask && !isClipPausedAtCutPoint && (
                            <>
                              <div
                                className="absolute inset-0 z-18 pointer-events-none transition-all duration-700"
                                style={{
                                  backgroundColor: `rgba(0, 0, 0, ${
                                    manualUnveilImage || isAnswered ? 0 : Math.min(0.97, Math.max(0.15, timeProgress * 0.98))
                                  })`,
                                  backdropFilter:
                                    manualUnveilImage || isAnswered
                                      ? "none"
                                      : `blur(${Math.round(timeProgress * 14)}px)`,
                                }}
                              />
                              {!manualUnveilImage && !isAnswered && (
                                <span className="absolute bottom-3 left-3 z-30 bg-black/80 text-white text-[10px] font-mono px-2.5 py-1 rounded-lg border border-white/20">
                                  🎧 Che đáp án — mở dần ({Math.round(timeRemaining)}s)
                                </span>
                              )}
                              {!isAnswered && (
                                <button
                                  type="button"
                                  onClick={() => setManualUnveilImage(!manualUnveilImage)}
                                  className="absolute bottom-3 right-14 z-30 px-2.5 py-1.5 rounded-full bg-white/95 hover:bg-white text-black text-[10px] font-black border border-black shadow flex items-center gap-1"
                                >
                                  <Eye className="w-3 h-3" />
                                  {manualUnveilImage ? "Che lại" : "Mở rõ hình"}
                                </button>
                              )}
                            </>
                          )}

                          <div className="absolute inset-0 z-20 pointer-events-auto bg-transparent select-none" />

                          {isClipPausedAtCutPoint && !showAnswerReveal && (
                            <div className="absolute inset-0 z-25 bg-black/80 backdrop-blur-xs flex flex-col items-center justify-center p-4 text-center animate-fadeIn pointer-events-auto select-none">
                              <div className="px-4 py-2 rounded-2xl bg-[#FFE58F] border-2 border-black text-black font-black text-xs sm:text-sm shadow-[3px_3px_0px_#000] flex items-center gap-2 mb-2 animate-bounce">
                                <Pause className="w-4 h-4 fill-black" />
                                <span>ĐÃ ĐẾN ĐOẠN NGẮT BÀI HÁT</span>
                              </div>
                              <p className="text-xs text-white/95 font-bold max-w-sm drop-shadow mb-3 leading-relaxed">
                                Đoạn nhạc đã tạm dừng ngay trước lời cần đoán. Chọn đáp án trước khi hết giờ ({timeRemaining}s)!
                              </p>
                              <button
                                type="button"
                                onClick={handleReplayClip}
                                className="px-4 py-2 rounded-full bg-white hover:bg-slate-100 text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000] flex items-center gap-2 active:scale-95 transition-all"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Nghe lại đoạn nhạc</span>
                              </button>
                            </div>
                          )}

                          {/* Clean circular mute button at bottom-right (QUIZ.com style) */}
                          <button
                            type="button"
                            onClick={toggleVideoMute}
                            className="absolute bottom-3 right-3 z-30 w-9 h-9 rounded-full bg-white/95 hover:bg-white text-slate-950 border-2 border-black flex items-center justify-center shadow-md transition-all active:scale-95"
                            title={isMuted ? "Bật tiếng" : "Tắt tiếng"}
                          >
                            {isMuted ? (
                              <VolumeX className="w-4 h-4 text-rose-600" />
                            ) : (
                              <Volume2 className="w-4 h-4 text-slate-950" />
                            )}
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Post-Answer Feedback & Explanation Strip (Full-width below stage content, zero clutter during play) */}
            {showAnswerReveal && (
              <div className="w-full max-w-6xl mx-auto flex flex-col gap-3 pt-2 relative z-10 animate-scaleUp">
                <div
                  className={cn(
                    "p-4 sm:p-5 rounded-2xl border-[2.5px] border-black shadow-[3px_4px_0px_#000] flex flex-col sm:flex-row items-center justify-between gap-4",
                    isCorrect ? "bg-[#A8F5CF] text-slate-950" : "bg-[#FFA3A3] text-slate-950"
                  )}
                >
                  <div className="flex items-start gap-3">
                    {isCorrect ? (
                      <CheckCircle2 className="w-6 h-6 text-slate-950 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="w-6 h-6 text-slate-950 shrink-0 mt-0.5" />
                    )}
                    <div>
                      <div className="text-sm font-black flex items-center gap-2">
                        <span>{isCorrect ? "CHÍNH XÁC!" : "CHƯA CHÍNH XÁC!"}</span>
                        {isCorrect && (
                          <span className="text-xs bg-white text-black px-2.5 py-0.5 rounded-full border border-black font-black">
                            +{earnedPoints} điểm
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-bold text-slate-900 mt-1 leading-relaxed">
                        {isCorrect
                          ? "Xuất sắc! Bạn đã trả lời hoàn toàn chính xác."
                          : qType === "RANGE"
                          ? `Đáp án đúng là ${currentQ.rangeCorrect ?? currentQ.correctAnswer} (sai số ±${currentQ.rangeTolerance ?? 0}).`
                          : qType === "REORDER"
                          ? `Thứ tự đúng: ${(currentQ.correctOrder || currentQ.options || []).join(" ➔ ")}.`
                          : `Đáp án đúng: ${
                              currentQ.correctAnswers && currentQ.correctAnswers.length > 0
                                ? currentQ.correctAnswers.join(", ")
                                : currentQ.correctAnswer
                            }.`}
                      </p>
                    </div>
                  </div>

                  {gameState ? (
                    isHost ? (
                      <button
                        type="button"
                        onClick={handleNext}
                        className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-white hover:bg-slate-50 text-black font-black text-sm border-2 border-black shadow-[0_3px_0_#000] active:translate-y-[1px] active:shadow-none shrink-0 transition-transform"
                      >
                        <span>Bảng xếp hạng</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-black/10 border border-black/20 text-xs font-black text-black shrink-0">
                        <span className="w-2 h-2 rounded-full bg-emerald-700 animate-ping" />
                        <span>Bảng điểm sau {timeRemaining}s...</span>
                      </div>
                    )
                  ) : (
                    <button
                      type="button"
                      onClick={handleNext}
                      className="flex items-center gap-2 px-6 py-2.5 rounded-full bg-white text-black font-black text-sm border-2 border-black shadow-[0_3px_0_#000] active:translate-y-[1px] active:shadow-none shrink-0 transition-transform"
                    >
                      {currentIndex + 1 >= totalQuestions ? "Xem kết quả" : "Câu tiếp theo"}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  )}
                </div>

                {currentQ.explanation && (
                  <div className="w-full bg-[#FFF9E6] border-2 border-black rounded-2xl p-4 shadow-[2px_3px_0px_#000] flex items-start gap-2.5 text-left">
                    <Sparkles className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="text-xs sm:text-sm font-bold text-slate-900 leading-relaxed whitespace-pre-line">
                      <span className="font-black text-amber-950">
                        {isLyricsCutPointQuestion ? "🎵 Lời tiếp theo & Giải thích: " : "💡 Giải thích: "}
                      </span>
                      {currentQ.explanation}
                    </p>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })()}

      {/* --- 3. BOTTOM CONTESTANT TRAY: Minimalist Real-time Avatar & Name Bar --- */}
      {(() => {
        const allPlayerList = players && players.length > 0
          ? players
          : [{ id: currentPlayerId || "me", name: playerName, avatar: user?.avatar || "⚡", score: score }];

        // Only show contestants when they have already selected/submitted during QUESTION phase.
        // During ANSWER_REVEAL, show all so wrong ones can be dimmed and right ones get the checkmark badge.
        const displayContestants = showAnswerReveal
          ? allPlayerList
          : allPlayerList.filter((p) => {
              const isMe = p.id === currentPlayerId || p.name === playerName;
              const pAns = gameState?.answers?.[p.id] || gameState?.answers?.[p.name];
              return Boolean(pAns) || (!gameState && isAnswered && isMe);
            });

        return (
          <div className="w-full min-h-[90px] bg-white rounded-2xl border-2 border-black shadow-[3px_3px_0px_#000] p-3 flex items-center justify-center overflow-x-auto select-none">
            {displayContestants.length === 0 ? (
              <div className="flex items-center gap-2.5 text-xs font-bold text-slate-400 py-2 animate-pulse">
                <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping inline-block" />
                <span>Đang chờ các thí sinh chọn đáp án...</span>
              </div>
            ) : (
              <div className="flex items-center justify-center gap-5 sm:gap-7 flex-wrap">
                {displayContestants.map((p) => {
                  const isMe = p.id === currentPlayerId || p.name === playerName;
                  const pAns = gameState?.answers?.[p.id] || gameState?.answers?.[p.name];
                  const isCorrectAnswer = gameState
                    ? Boolean(pAns?.isCorrect)
                    : Boolean(isCorrect);

                  return (
                    <div
                      key={p.id}
                      className={cn(
                        "flex flex-col items-center gap-1 transition-all duration-500 animate-popIn",
                        showAnswerReveal && (
                          isCorrectAnswer
                            ? "scale-105"
                            : "opacity-35 grayscale brightness-50 scale-90"
                        )
                      )}
                    >
                      {/* Avatar with Status Badge */}
                      <div className="relative">
                        <div
                          className={cn(
                            "rounded-full p-0.5 transition-all duration-300",
                            showAnswerReveal && isCorrectAnswer && "ring-3 ring-emerald-500 shadow-[0_0_14px_rgba(16,185,129,0.5)]"
                          )}
                        >
                          <AvatarDisplay avatar={p.avatar} size="md" />
                        </div>

                        {/* Badges on Avatar corner */}
                        {showAnswerReveal ? (
                          isCorrectAnswer ? (
                            <span className="absolute -top-1 -right-1 w-5 h-5 bg-emerald-500 text-white rounded-full flex items-center justify-center text-xs font-black border-2 border-white shadow-md animate-bounce">
                              ✓
                            </span>
                          ) : (
                            <span className="absolute -top-1 -right-1 w-5 h-5 bg-rose-500 text-white rounded-full flex items-center justify-center text-[10px] font-black border-2 border-white shadow-sm">
                              ✕
                            </span>
                          )
                        ) : (
                          /* While answering: subtle green check badge indicating player locked in answer */
                          <span className="absolute -top-0.5 -right-0.5 w-4 h-4 bg-emerald-600 text-white rounded-full flex items-center justify-center text-[10px] font-black border border-white shadow-sm animate-popIn">
                            ✓
                          </span>
                        )}
                      </div>

                      {/* Contestant Name */}
                      <span
                        className={cn(
                          "text-xs font-black truncate max-w-[80px] sm:max-w-[100px] text-center",
                          showAnswerReveal && !isCorrectAnswer ? "text-slate-400" : "text-slate-900"
                        )}
                      >
                        {p.name} {isMe && "(Bạn)"}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })()}
    </div>
  );
};
