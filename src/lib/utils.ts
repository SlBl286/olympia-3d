import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function playConfetti() {
  if (typeof window === "undefined") return;
  import("canvas-confetti").then((confettiModule) => {
    const confetti = confettiModule.default;
    const duration = 3 * 1000;
    const end = Date.now() + duration;

    (function frame() {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ["#F59E0B", "#FDE68A", "#0284C7", "#6366F1"],
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ["#F59E0B", "#FDE68A", "#0284C7", "#6366F1"],
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    })();
  });
}

