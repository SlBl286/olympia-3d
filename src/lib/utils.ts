import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (typeof window === "undefined") return false;

  if (window.isSecureContext && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fallback to execCommand below
    }
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    textarea.setSelectionRange(0, text.length);
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
}

export function removeVietnameseTones(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d");
}

export function normalizeQuizText(str: string): string {
  if (!str) return "";
  return removeVietnameseTones(str)
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export function normalizeCnvAnswer(str: string): string {
  if (!str) return "";
  return removeVietnameseTones(str)
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "");
}

const VN_COMMON_PREFIXES = [
  "do la",
  "la",
  "banh",
  "con",
  "loai",
  "cay",
  "hoa",
  "qua",
  "trai",
  "thanh pho",
  "tp",
  "tinh",
  "thu do",
  "quoc gia",
  "dat nuoc",
  "nuoc",
  "nha tho",
  "nha van",
  "nhac si",
  "ca si",
  "dien vien",
  "dao dien",
  "hoa si",
  "vua",
  "hoang de",
  "dai de",
  "tuong",
  "dai tuong",
  "anh hung",
  "song",
  "nui",
  "ho",
  "bien",
  "dao",
  "vinh",
  "bai hat",
  "ca khuc",
  "bai tho",
  "bo phim",
  "phim",
  "cuon sach",
  "quyen sach",
  "sach",
  "chiec",
  "cai",
  "chu",
  "bac",
  "ong",
  "ba",
  "nguoi",
];

export function stripVietnamesePrefix(str: string): string {
  let text = normalizeQuizText(str);
  let changed = true;
  while (changed) {
    changed = false;
    for (const prefix of VN_COMMON_PREFIXES) {
      if (text.startsWith(prefix + " ")) {
        text = text.substring(prefix.length + 1).trim();
        changed = true;
        break;
      }
    }
  }
  return text;
}

export function isVietnameseAnswerMatch(
  userInput: string,
  correctAnswer: string,
  acceptedAnswers?: string[]
): boolean {
  if (!userInput || !correctAnswer) return false;

  // 0. Exact NFC-normalized match (handles identical NFC/NFD Vietnamese & special chars)
  const exactInput = userInput.normalize("NFC").trim().toLowerCase();
  const exactCorrect = correctAnswer.normalize("NFC").trim().toLowerCase();
  if (exactInput && exactInput === exactCorrect) return true;
  if (acceptedAnswers?.some((a) => a && a.normalize("NFC").trim().toLowerCase() === exactInput)) {
    return true;
  }

  const normInput = normalizeQuizText(userInput);
  const normCorrect = normalizeQuizText(correctAnswer);

  if (!normInput || !normCorrect) return false;

  // 1. Direct match (case-insensitive & accent-insensitive)
  if (normInput === normCorrect) return true;

  // 2. Prefix-stripped match (e.g. "bánh chưng" vs "chưng")
  const strippedInput = stripVietnamesePrefix(normInput);
  const strippedCorrect = stripVietnamesePrefix(normCorrect);

  if (strippedInput && strippedCorrect) {
    if (strippedInput === strippedCorrect) return true;
    if (strippedInput === normCorrect) return true;
    if (normInput === strippedCorrect) return true;
  }

  // 3. Accepted answers match
  const candidateTargets = [correctAnswer, ...(acceptedAnswers || [])];
  for (const target of candidateTargets) {
    const normTarget = normalizeQuizText(target);
    const strippedTarget = stripVietnamesePrefix(normTarget);

    if (normInput === normTarget) return true;
    if (strippedInput && strippedTarget && strippedInput === strippedTarget) return true;
    if (strippedInput && strippedInput === normTarget) return true;
    if (normInput === strippedTarget) return true;

    // Check if user answer is contained or contains the target (e.g. "Hồ Hoàn Kiếm (Hồ Gươm)")
    if (normTarget.length >= 4 && normInput.length >= 4) {
      if (normTarget.includes(normInput) || normInput.includes(normTarget)) {
        return true;
      }
    }
  }

  return false;
}

export function resolveVeDichQuestion<T extends { starQuestion?: any; points?: number; timeLimit?: number }>(
  baseQ: T | null | undefined,
  starActive: boolean
): T | undefined {
  if (!baseQ) return undefined;
  if (starActive && baseQ.starQuestion && typeof baseQ.starQuestion === "object") {
    return {
      ...baseQ,
      ...baseQ.starQuestion,
      points: baseQ.points,
      timeLimit: baseQ.timeLimit,
    };
  }
  return baseQ;
}

export function shuffleQuestionOptions<T extends { type?: string; options?: string[]; starQuestion?: any }>(questions: T[]): T[] {
  const shuffleSingle = (item: any) => {
    const qType = item?.type || "SINGLE";
    if ((qType !== "SINGLE" && qType !== "MULTIPLE") || !Array.isArray(item.options) || item.options.length <= 1) {
      return item;
    }

    const hasPositionalOpt = item.options.some((opt: any) =>
      /(tất cả.*đúng|cả [a-d]|phương án trên|đáp án trên|tất cả các ý)/i.test(String(opt || ""))
    );
    if (hasPositionalOpt) return item;

    const shuffled = [...item.options];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return { ...item, options: shuffled };
  };

  return questions.map((q) => {
    const updated = shuffleSingle(q);
    if (updated.starQuestion && typeof updated.starQuestion === "object") {
      return { ...updated, starQuestion: shuffleSingle(updated.starQuestion) };
    }
    return updated;
  });
}

export function getKhoiDongTimeConfig(type?: string): {
  mainTime: number;
  answerTime: number;
} {
  switch (type) {
    case "MULTIPLE":
      return { mainTime: 20, answerTime: 10 };
    case "RANGE":
      return { mainTime: 20, answerTime: 10 };
    case "TYPE_ANSWER":
      return { mainTime: 20, answerTime: 12 };
    case "REORDER":
      return { mainTime: 25, answerTime: 15 };
    case "SINGLE":
    default:
      return { mainTime: 15, answerTime: 5 };
  }
}

export function gradeQuestionAnswer(question: any, answerVal: any): boolean {
  if (!question) return false;
  const qType = question.type || "SINGLE";

  if (qType === "MULTIPLE") {
    const expected: string[] = (
      Array.isArray(question.correctAnswers) && question.correctAnswers.length > 0
        ? question.correctAnswers
        : [question.correctAnswer]
    )
      .map((s: any) => String(s ?? "").normalize("NFC").trim().toLowerCase())
      .filter(Boolean);
    const chosen: string[] = (Array.isArray(answerVal) ? answerVal : [answerVal])
      .map((s: any) => String(s ?? "").normalize("NFC").trim().toLowerCase())
      .filter(Boolean);
    return (
      expected.length > 0 &&
      expected.length === chosen.length &&
      expected.every((item) => chosen.includes(item))
    );
  }

  if (qType === "REORDER") {
    const targetOrder: string[] = (
      Array.isArray(question.correctOrder) && question.correctOrder.length > 0
        ? question.correctOrder
        : Array.isArray(question.options)
        ? question.options
        : []
    ).map((s: any) => String(s ?? "").normalize("NFC").trim().toLowerCase());
    const chosenOrder: string[] = (Array.isArray(answerVal) ? answerVal : []).map((s: any) =>
      String(s ?? "").normalize("NFC").trim().toLowerCase()
    );
    return (
      targetOrder.length > 0 &&
      targetOrder.length === chosenOrder.length &&
      targetOrder.every((item, idx) => item === chosenOrder[idx])
    );
  }

  if (qType === "RANGE") {
    const numVal = Number(answerVal);
    if (!Number.isFinite(numVal)) return false;
    const target = Number(question.rangeCorrect ?? question.correctAnswer);
    if (!Number.isFinite(target)) return false;
    const tol = Math.max(0, Number(question.rangeTolerance ?? 2));
    return Math.abs(numVal - target) <= tol;
  }

  if (qType === "TYPE_ANSWER") {
    return isVietnameseAnswerMatch(
      String(answerVal ?? ""),
      String(question.correctAnswer ?? ""),
      question.acceptedAnswers
    );
  }

  // SINGLE (default)
  return (
    String(answerVal ?? "").normalize("NFC").trim().toLowerCase() ===
    String(question.correctAnswer ?? "").normalize("NFC").trim().toLowerCase()
  );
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

