"use client";

import React, { useEffect, useState, useRef, useCallback } from "react";
import { useParams, useRouter } from "next/navigation";
import { useRoomStore } from "@/features/rooms/stores/useRoomStore";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { StandardQuiz2DView } from "@/features/game/components/StandardQuiz2DView";
import { Olympia2DArenaView } from "@/features/game/components/Olympia2DArenaView";
import { LobbyView } from "@/features/rooms/components/LobbyView";
import { DEFAULT_SERIALIZED_AVATAR } from "@/features/rooms/components/AvatarDisplay";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { sound } from "@/lib/sound";

export default function ActiveRoomPage() {
  const params = useParams();
  const router = useRouter();
  const roomId = params?.roomId as string;

  const user = useAuthStore((s) => s.user);
  const guestName = useAuthStore((s) => s.guestName);
  const setGuestName = useAuthStore((s) => s.setGuestName);
  const guestAvatar = useAuthStore((s) => s.guestAvatar);
  const updateAvatar = useAuthStore((s) => s.updateAvatar);

  const effectiveAvatar =
    user?.avatar ||
    guestAvatar ||
    (typeof window !== "undefined" ? localStorage.getItem("olympia_custom_avatar") : null) ||
    DEFAULT_SERIALIZED_AVATAR;

  const getRoomById = useRoomStore((s) => s.getRoomById);
  const getRoomByCode = useRoomStore((s) => s.getRoomByCode);

  const [room, setRoom] = useState<any>(getRoomById(roomId) || getRoomByCode(roomId));
  const [roomStatus, setRoomStatus] = useState<"WAITING" | "STARTING" | "PLAYING" | "FINISHED">(
    room?.status || "WAITING"
  );
  const [playersList, setPlayersList] = useState<any[]>(room?.players || []);
  const [gameState, setGameState] = useState<any>(room?.gameState || null);
  const [countdown, setCountdown] = useState<number | null>(null);

  // Stable client-side player ID for PvP tracking
  const [clientPlayerId, setClientPlayerId] = useState<string>("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      let stored = localStorage.getItem("olympia_client_player_id");
      if (!stored) {
        stored = `p-${Date.now().toString(36)}-${Math.random().toString(36).substring(2, 6)}`;
        localStorage.setItem("olympia_client_player_id", stored);
      }
      setClientPlayerId(stored);
    }
  }, []);

  const currentPlayerId = user?.id || clientPlayerId;
  const currentPlayerName = user?.username || guestName || "Thí sinh";

  // Check if current client is the host
  const isHost = Boolean(
    (user?.id && room?.hostId && user.id === room.hostId) ||
    (user?.username && room?.hostName && user.username === room.hostName) ||
    (guestName && room?.hostName && guestName === room.hostName) ||
    (playersList.length > 0 && playersList[0]?.id === currentPlayerId && playersList[0]?.isHost)
  );

  const serverOffsetRef = useRef<number>(0);
  const hasJoinedRef = useRef(false);
  const isTransitioningRef = useRef(false);
  const hasLoadedOnceRef = useRef(false);
  const hasLeftRef = useRef(false);

  // Advance server phase (Host authority)
  const handleNextPhase = useCallback(async () => {
    if (!room?.id || isTransitioningRef.current) return;
    isTransitioningRef.current = true;
    try {
      const res = await fetch("/api/rooms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "NEXT_PHASE", roomId: room.id }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.gameState) setGameState(data.gameState);
        if (data.players) setPlayersList(data.players);
        if (data.status) setRoomStatus(data.status);
      }
    } catch (err) {
      console.warn("handleNextPhase failed:", err);
    } finally {
      setTimeout(() => {
        isTransitioningRef.current = false;
      }, 1200);
    }
  }, [room?.id]);

  // Host toggles pause / resume
  const handleTogglePause = useCallback(async () => {
    if (!room?.id || !isHost) return;
    const isCurrentlyPaused = Boolean(gameState?.isPaused);
    sound.playClick();
    try {
      const res = await fetch("/api/rooms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: isCurrentlyPaused ? "RESUME_GAME" : "PAUSE_GAME",
          roomId: room.id,
        }),
      });
      const data = await res.json();
      if (data.success && data.gameState) {
        setGameState(data.gameState);
      }
    } catch (err) {
      console.warn("handleTogglePause failed:", err);
    }
  }, [room?.id, isHost, gameState?.isPaused]);

  // Host skips question immediately to round leaderboard / next question
  const handleSkipQuestion = useCallback(async () => {
    if (!room?.id || !isHost) return;
    sound.playClick();
    try {
      const res = await fetch("/api/rooms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "SKIP_QUESTION",
          roomId: room.id,
        }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.gameState) setGameState(data.gameState);
        if (data.players) setPlayersList(data.players);
        if (data.status) setRoomStatus(data.status);
      }
    } catch (err) {
      console.warn("handleSkipQuestion failed:", err);
    }
  }, [room?.id, isHost]);

  // Submit player answer synchronously to server
  const handleSubmitAnswerSync = useCallback(
    async (answer: any, isCorrect: boolean, points: number, timeTaken: number) => {
      if (!room?.id) return;
      try {
        const res = await fetch("/api/rooms", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "SUBMIT_ANSWER",
            roomId: room.id,
            playerId: currentPlayerId,
            playerName: currentPlayerName,
            answer,
            isCorrect,
            points,
            timeTaken,
          }),
        });
        const data = await res.json();
        if (data.success) {
          if (data.gameState) setGameState(data.gameState);
          if (data.players) setPlayersList(data.players);
        }
      } catch (err) {
        console.warn("handleSubmitAnswerSync failed:", err);
      }
    },
    [room?.id, currentPlayerId, currentPlayerName]
  );

  // Olympia realtime action handler (Buzzer, Answer, Advance, Pause, Score)
  const handleOlympiaAction = useCallback(
    async (subAction: string, extra?: Record<string, any>) => {
      if (!room?.id) return null;
      try {
        const reqStart = Date.now();
        const res = await fetch("/api/rooms", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "OLYMPIA_ACTION",
            subAction,
            roomId: room.id,
            playerId: currentPlayerId,
            ...extra,
          }),
        });
        const data = await res.json();
        const reqEnd = Date.now();
        if (data.success) {
          if (typeof data.serverTime === "number") {
            serverOffsetRef.current = data.serverTime - Math.round((reqStart + reqEnd) / 2);
          }
          if (data.gameState) setGameState(data.gameState);
          if (data.players) setPlayersList(data.players);
        }
        return data;
      } catch (err) {
        console.warn("handleOlympiaAction failed:", err);
        return null;
      }
    },
    [room?.id, currentPlayerId]
  );

  // Poll room data for lockstep multiplayer synchronization
  // Uses fast 350ms adaptive polling during active matches (STARTING/PLAYING) and 1000ms during lobby/finished
  useEffect(() => {
    if (!roomId) return;

    let isMounted = true;

    async function syncRoom() {
      try {
        const reqStart = Date.now();
        const res = await fetch(`/api/rooms?id=${roomId}`);
        if (res.status === 404 || !res.ok) {
          if (!hasLeftRef.current && hasLoadedOnceRef.current) {
            hasLeftRef.current = true;
            alert("Phòng chơi đã kết thúc hoặc không còn người trong phòng.");
            router.push("/rooms");
          }
          return;
        }

        const data = await res.json();
        const reqEnd = Date.now();
        if (!isMounted) return;
        if (!data.success || !data.data) {
          if (!hasLeftRef.current && hasLoadedOnceRef.current) {
            hasLeftRef.current = true;
            alert("Phòng chơi đã kết thúc hoặc không còn người trong phòng.");
            router.push("/rooms");
          }
          return;
        }

        hasLoadedOnceRef.current = true;

        // Synchronize server time offset with RTT/2 compensation to eliminate cross-device clock skew
        if (typeof data.serverTime === "number") {
          serverOffsetRef.current = data.serverTime - Math.round((reqStart + reqEnd) / 2);
        }

        const liveRoom = data.data;
        setRoom(liveRoom);
        const livePlayers = liveRoom.players || [];
        setPlayersList(livePlayers);

        const liveGameState = liveRoom.gameState;
        if (liveGameState) {
          setGameState(liveGameState);
        }

        const nowSynced = Date.now() + serverOffsetRef.current;

        // 1. Synchronized state & countdown check across devices
        if (liveRoom.status === "STARTING" || liveGameState?.phase === "COUNTDOWN") {
          const startTime = liveGameState?.phaseStartTime || nowSynced;
          const elapsed = (nowSynced - startTime) / 1000;
          const rem = Math.max(0, Math.ceil((liveGameState?.phaseDuration || 3) - elapsed));
          setRoomStatus("STARTING");
          setCountdown(rem);

          if (rem <= 0 && isHost && !isTransitioningRef.current) {
            handleNextPhase();
          }
        } else if (
          liveRoom.status === "PLAYING" ||
          liveGameState?.phase === "QUESTION" ||
          liveGameState?.phase === "ANSWER_REVEAL" ||
          liveGameState?.phase === "ROUND_LEADERBOARD"
        ) {
          setCountdown(null);
          setRoomStatus("PLAYING");
        } else if (liveRoom.status === "FINISHED" || liveGameState?.phase === "FINISHED") {
          setCountdown(null);
          setRoomStatus("FINISHED");
        } else if (liveRoom.status !== roomStatus) {
          setRoomStatus(liveRoom.status);
        }

        // 2. Auto-join guest or returning player/host within 5-minute rejoin window
        const hasPendingRejoin = Boolean(
          liveRoom.gameState?.leftPlayers?.[currentPlayerId] ||
            Object.values<any>(liveRoom.gameState?.leftPlayers || {}).some(
              (e) => e?.player?.name && e.player.name === currentPlayerName
            )
        );
        const canAutoJoin =
          liveRoom.status === "WAITING" ||
          liveRoom.status === "STARTING" ||
          (liveRoom.status === "PLAYING" && (isHost || hasPendingRejoin));

        if (!hasJoinedRef.current && currentPlayerId && canAutoJoin) {
          const alreadyIn = livePlayers.some(
            (p: any) => p.id === currentPlayerId || (p.name === currentPlayerName && p.name !== "Thí sinh")
          );
          if (!alreadyIn && (!isHost || liveRoom.status !== "WAITING" || hasPendingRejoin)) {
            hasJoinedRef.current = true;
            try {
              const joinRes = await fetch("/api/rooms", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  action: "JOIN",
                  roomId: liveRoom.id,
                  player: {
                    id: currentPlayerId,
                    name: currentPlayerName === "Thí sinh" ? `Thí sinh ${livePlayers.length + 1}` : currentPlayerName,
                    avatar: effectiveAvatar,
                  },
                }),
              });
              const joinData = await joinRes.json();
              if (joinData.success && joinData.players) {
                setPlayersList(joinData.players);
              }
            } catch (err) {
              console.warn("Auto-join failed:", err);
            }
          }
        }
      } catch (err) {
        // network error / fallback
      }
    }

    syncRoom();
    const pollInterval = (roomStatus === "STARTING" || roomStatus === "PLAYING") ? 200 : 1000;
    const interval = setInterval(syncRoom, pollInterval);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [roomId, roomStatus, currentPlayerId, currentPlayerName, isHost, handleNextPhase]);

  // High-frequency synchronized start countdown ticker (100ms) for lockstep countdown across all devices
  useEffect(() => {
    if (roomStatus !== "STARTING" || !gameState || gameState.phase !== "COUNTDOWN") {
      return;
    }

    const timer = setInterval(() => {
      const nowSynced = Date.now() + serverOffsetRef.current;
      const startTime = gameState.phaseStartTime || nowSynced;
      const elapsed = (nowSynced - startTime) / 1000;
      const rem = Math.max(0, Math.ceil((gameState.phaseDuration || 3) - elapsed));

      setCountdown((prev) => {
        if (prev !== rem) {
          if (rem > 0) {
            sound.playTick(true);
          } else {
            sound.playCorrect();
          }
        }
        return rem;
      });

      if (rem <= 0 && isHost && !isTransitioningRef.current) {
        handleNextPhase();
      }
    }, 100);

    return () => clearInterval(timer);
  }, [roomStatus, gameState?.phase, gameState?.phaseStartTime, gameState?.phaseDuration, isHost, handleNextPhase]);

  // Sync to Olympia store if format is Olympia (authoritative server state + scores)
  const olympiaInitializedRef = useRef<string | null>(null);
  useEffect(() => {
    if (room && room.format === "OLYMPIA") {
      const store = useGameStore.getState();
      const isNewRoom = olympiaInitializedRef.current !== room.id;
      const oly = gameState?.olympia;

      if (isNewRoom) {
        olympiaInitializedRef.current = room.id;
        useGameStore.setState({
          gameId: room.id,
          gameTitle: room.title,
          questions: room.questions,
          cnv: room.cnvData || store.cnv,
          players: playersList.length > 0 ? playersList : store.players,
          currentRound: oly?.round || "KHOI_DONG",
          currentQuestionIndex: oly?.questionIndex ?? 0,
        });
      } else {
        const patch: any = {};
        if (playersList.length > 0) {
          const scoreById = new Map(store.players.map((p) => [p.id, p.score]));
          patch.players = playersList.map((p: any) => ({
            ...p,
            score: oly ? (p.score || 0) : Math.max(p.score || 0, scoreById.get(p.id) || 0),
          }));
        }
        if (oly?.round && oly.round !== store.currentRound) {
          patch.currentRound = oly.round;
        }
        if (typeof oly?.questionIndex === "number" && oly.questionIndex !== store.currentQuestionIndex) {
          patch.currentQuestionIndex = oly.questionIndex;
        }
        if (Object.keys(patch).length > 0) {
          useGameStore.setState(patch);
        }
      }
    }
  }, [room, playersList, gameState?.olympia]);

  // Auto-cleanup on window / tab close or navigation away (must be called unconditionally before early returns)
  useEffect(() => {
    const handleUnload = () => {
      if (hasLeftRef.current || !roomId) return;
      const targetRoomId = room?.id || roomId;
      const payload = JSON.stringify({
        action: "LEAVE",
        roomId: targetRoomId,
        playerId: currentPlayerId,
      });
      if (typeof navigator !== "undefined" && navigator.sendBeacon) {
        const blob = new Blob([payload], { type: "application/json" });
        navigator.sendBeacon("/api/rooms", blob);
      }
    };

    window.addEventListener("pagehide", handleUnload);
    window.addEventListener("beforeunload", handleUnload);
    return () => {
      window.removeEventListener("pagehide", handleUnload);
      window.removeEventListener("beforeunload", handleUnload);
    };
  }, [roomId, room?.id, isHost, currentPlayerId]);

  if (!room) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center p-8 bg-[#FDFBF7] text-center min-h-screen">
        <h2 className="text-xl font-black text-slate-900 mb-2">Không tìm thấy phòng thi</h2>
        <p className="text-xs text-slate-500 max-w-sm mb-6">
          Mã phòng hoặc đường dẫn không hợp lệ. Vui lòng kiểm tra lại mã PIN phòng thi.
        </p>
        <Link
          href="/rooms"
          className="px-5 py-2.5 rounded-full bg-[#C7F284] text-black font-black text-xs border-2 border-black shadow-[2px_2px_0px_#000]"
        >
          Quay lại danh sách phòng
        </Link>
      </div>
    );
  }

  // Host clicks "Start Game": notifies server so ALL players start countdown simultaneously!
  const handleHostStartGame = async () => {
    sound.playClick();
    setRoomStatus("STARTING");
    setCountdown(3);
    sound.playTick(true);
    try {
      const res = await fetch("/api/rooms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "STARTING", roomId: room.id }),
      });
      const data = await res.json();
      if (data.success) {
        if (data.gameState) setGameState(data.gameState);
        if (data.players) setPlayersList(data.players);
      }
    } catch {
      // ignore
    }
  };

  // Player edits their character name & avatar directly in the lobby
  const handleUpdatePlayer = async (newName: string, newAvatar: string) => {
    setGuestName(newName);
    updateAvatar(newAvatar);
    if (typeof window !== "undefined") {
      try {
        localStorage.setItem("olympia_custom_avatar", newAvatar);
      } catch {}
    }
    // Optimistic local update
    setPlayersList((prev) =>
      prev.map((p) =>
        p.id === currentPlayerId || p.name === currentPlayerName
          ? { ...p, name: newName, avatar: newAvatar }
          : p
      )
    );

    try {
      await fetch("/api/rooms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "UPDATE_PLAYER",
          roomId: room.id,
          playerId: currentPlayerId,
          name: newName,
          avatar: newAvatar,
        }),
      });
    } catch (err) {
      console.warn("Failed to update player profile:", err);
    }
  };

  // Player leaves room or host closes room
  const handleLeaveRoom = async () => {
    if (hasLeftRef.current) return;
    hasLeftRef.current = true;
    sound.playClick();
    const targetRoomId = room?.id || roomId;

    try {
      if (isHost && roomStatus === "WAITING") {
        await fetch("/api/rooms", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "CLOSE_ROOM", roomId: targetRoomId }),
        });
      } else {
        await fetch("/api/rooms", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "LEAVE",
            roomId: targetRoomId,
            playerId: currentPlayerId,
          }),
        });
      }
    } catch {}
    router.push("/rooms");
  };

  // Host permanently cancels/deletes current room so nobody can join/re-enter
  const handleCancelRoom = async () => {
    if (!isHost) return;
    sound.playClick();
    hasLeftRef.current = true;
    const targetRoomId = room?.id || roomId;
    try {
      await fetch("/api/rooms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "CLOSE_ROOM", roomId: targetRoomId }),
      });
    } catch {}
    router.push("/rooms");
  };

  // Host kicks a participant
  const handleKickPlayer = async (targetPlayerId: string) => {
    sound.playClick();
    setPlayersList((prev) => prev.filter((p) => p.id !== targetPlayerId));
    try {
      await fetch("/api/rooms", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "LEAVE",
          roomId: room.id,
          playerId: targetPlayerId,
        }),
      });
    } catch {}
  };

  const myPlayer = playersList.find(
    (p) => p.id === currentPlayerId || p.name === currentPlayerName
  );

  // 1. LOBBY STATE (Full-screen Quiz.com style!)
  if (roomStatus === "WAITING" || roomStatus === "STARTING") {
    return (
      <LobbyView
        room={{ ...room, players: playersList }}
        isHost={isHost}
        currentPlayerId={currentPlayerId}
        currentPlayerName={myPlayer?.name || currentPlayerName}
        currentPlayerAvatar={myPlayer?.avatar || effectiveAvatar}
        countdown={countdown}
        onStartGame={handleHostStartGame}
        onUpdatePlayer={handleUpdatePlayer}
        onLeaveRoom={handleLeaveRoom}
        onKickPlayer={isHost ? handleKickPlayer : undefined}
      />
    );
  }

  // 2. ACTIVE GAME STATE (Full-width, minimal chrome)
  return (
    <div className="flex-1 bg-[#FDFBF7] py-1.5 px-2 sm:px-3 min-h-screen w-full">
      <div className="w-full flex flex-col gap-1.5">
        {room.format === "STANDARD" ? (
          /* ACTIVE QUIZ (Format Trắc Nghiệm PvP với Header tích hợp) */
          <StandardQuiz2DView
            questions={room.questions}
            roomTitle={room.title}
            timePerQuestion={room.timePerQuestion}
            roomId={room.id}
            pinCode={room.code}
            players={playersList}
            isHost={isHost}
            currentPlayerId={currentPlayerId}
            currentPlayerName={myPlayer?.name || currentPlayerName}
            gameState={gameState}
            serverOffset={serverOffsetRef.current}
            onNextPhase={handleNextPhase}
            onTogglePause={handleTogglePause}
            onSkipQuestion={handleSkipQuestion}
            onSubmitAnswerSync={handleSubmitAnswerSync}
            onExit={handleLeaveRoom}
          />
        ) : (
          /* ACTIVE OLYMPIA (Format Olympia - Full-width với Header gộp) */
          <Olympia2DArenaView
            roomTitle={room.title}
            pinCode={room.code}
            onExit={handleLeaveRoom}
            isHost={isHost}
            currentPlayerId={currentPlayerId}
            gameState={gameState}
            serverOffset={serverOffsetRef.current}
            onTogglePause={handleTogglePause}
            onCancelRoom={isHost ? handleCancelRoom : undefined}
            onOlympiaAction={handleOlympiaAction}
          />
        )}
      </div>
    </div>
  );
}
