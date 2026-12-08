"use client";

import React, { useEffect, useState } from "react";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { copyTextToClipboard } from "@/lib/utils";
import { sound } from "@/lib/sound";
import {
  X,
  Plug,
  Copy,
  Check,
  RefreshCw,
  Eye,
  EyeOff,
  ShieldCheck,
  Sparkles,
  Terminal,
} from "lucide-react";

interface MCPConnectModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface TokenData {
  id: string;
  userId: string;
  token: string;
  label: string;
  lastUsedAt: string | null;
  createdAt: string;
}

export const MCPConnectModal: React.FC<MCPConnectModalProps> = ({ isOpen, onClose }) => {
  const user = useAuthStore((s) => s.user);

  const [tokenData, setTokenData] = useState<TokenData | null>(null);
  const [loading, setLoading] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSecret, setShowSecret] = useState(false);
  const [copiedKey, setCopiedKey] = useState<"url" | "config" | null>(null);

  useEffect(() => {
    if (!isOpen || !user) return;

    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/api/mcp/token?userId=${encodeURIComponent(user.id)}`)
      .then((res) => res.json())
      .then((json) => {
        if (cancelled) return;
        if (json.success && json.data) {
          setTokenData(json.data);
        } else {
          setError(json.message || "Không thể tải mã MCP.");
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err?.message || "Lỗi kết nối máy chủ.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, user]);

  if (!isOpen || !user) return null;

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";
  const mcpUrl = tokenData ? `${origin}/api/mcp/${tokenData.token}` : "";
  const maskedUrl = tokenData
    ? `${origin}/api/mcp/${tokenData.token.slice(0, 12)}••••••••••••••••`
    : "";

  const safeServerKey = `olympia-${user.username
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "") || "account"}`;

  const mcpConfigJson = JSON.stringify(
    {
      mcpServers: {
        [safeServerKey]: {
          url: mcpUrl,
        },
      },
    },
    null,
    2
  );

  const maskedConfigJson = JSON.stringify(
    {
      mcpServers: {
        [safeServerKey]: {
          url: maskedUrl,
        },
      },
    },
    null,
    2
  );

  const handleCopy = async (text: string, type: "url" | "config") => {
    sound.playClick();
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(type);
      setTimeout(() => setCopiedKey(null), 2000);
    }
  };

  const handleRotate = async () => {
    if (
      !confirm(
        "Bạn có chắc muốn tạo lại mã MCP mới? Mã cũ đang gắn trên Antigravity sẽ ngừng hoạt động ngay lập tức."
      )
    ) {
      return;
    }
    sound.playClick();
    setRotating(true);
    setError(null);
    try {
      const res = await fetch("/api/mcp/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ userId: user.id }),
      });
      const json = await res.json();
      if (json.success && json.data) {
        sound.playCorrect();
        setTokenData(json.data);
        setShowSecret(true);
      } else {
        sound.playWrong();
        setError(json.message || "Không thể tạo lại mã MCP.");
      }
    } catch (err: any) {
      sound.playWrong();
      setError(err?.message || "Lỗi kết nối máy chủ.");
    } finally {
      setRotating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl bg-[#FFFDF9] rounded-3xl border-2 border-black shadow-[6px_6px_0px_#000] overflow-hidden max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 bg-[#C7F284] border-b-2 border-black">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white border-2 border-black shadow-[2px_2px_0px_#000] flex items-center justify-center">
              <Plug className="w-5 h-5 text-black" />
            </div>
            <div>
              <h2 className="font-black text-base text-black leading-tight">
                Kết nối MCP cho Antigravity
              </h2>
              <p className="text-xs font-bold text-slate-800">
                Tài khoản: <span className="underline">{user.username}</span> ({user.email})
              </p>
            </div>
          </div>
          <button
            onClick={() => {
              sound.playClick();
              onClose();
            }}
            className="w-8 h-8 rounded-full bg-white hover:bg-slate-100 border-2 border-black flex items-center justify-center"
            title="Đóng"
          >
            <X className="w-4 h-4 text-black" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          <div className="rounded-2xl bg-sky-50 border-2 border-black p-3.5 text-xs text-slate-800 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              Dán cấu hình bên dưới vào <strong>Antigravity</strong> (
              <code className="px-1.5 py-0.5 bg-white border border-slate-300 rounded font-mono text-[11px]">
                ~/.gemini/config/mcp_config.json
              </code>{" "}
              hoặc mục <strong>MCP Servers</strong>). Từ đó bạn chỉ cần nhắn Antigravity tạo đề, sửa đề, kiểm tra trùng lặp, tìm ảnh & YouTube thật — bộ đề sẽ lưu thẳng vào tài khoản của bạn mà không cần đụng code!
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border-2 border-rose-500 px-4 py-2.5 text-xs font-bold text-rose-700">
              {error}
            </div>
          )}

          {loading ? (
            <div className="py-10 text-center text-sm font-bold text-slate-500">
              Đang tải mã kết nối MCP của tài khoản...
            </div>
          ) : tokenData ? (
            <>
              {/* Personal Endpoint URL */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-900 uppercase tracking-wide">
                    1. Đường dẫn MCP cá nhân (Streamable HTTP)
                  </label>
                  <button
                    onClick={() => setShowSecret((s) => !s)}
                    className="text-xs font-bold text-slate-600 hover:text-black flex items-center gap-1"
                  >
                    {showSecret ? (
                      <>
                        <EyeOff className="w-3.5 h-3.5" /> Ẩn mã
                      </>
                    ) : (
                      <>
                        <Eye className="w-3.5 h-3.5" /> Hiện mã
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={showSecret ? mcpUrl : maskedUrl}
                    className="flex-1 px-3 py-2 rounded-xl bg-white border-2 border-black font-mono text-xs text-slate-800 focus:outline-none"
                  />
                  <button
                    onClick={() => handleCopy(mcpUrl, "url")}
                    className="px-3.5 py-2 rounded-xl bg-[#FFB74D] hover:bg-[#ffa726] border-2 border-black shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none font-black text-xs text-black flex items-center gap-1.5"
                  >
                    {copiedKey === "url" ? (
                      <>
                        <Check className="w-3.5 h-3.5" /> Đã chép
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" /> Copy URL
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Ready-to-paste Antigravity mcp_config.json */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-black text-slate-900 uppercase tracking-wide flex items-center gap-1.5">
                    <Terminal className="w-3.5 h-3.5" /> 2. Cấu hình dán vào Antigravity (mcp_config.json)
                  </label>
                  <button
                    onClick={() => handleCopy(mcpConfigJson, "config")}
                    className="px-3 py-1 rounded-lg bg-[#C7F284] hover:bg-[#b5e46d] border-2 border-black font-black text-[11px] text-black flex items-center gap-1"
                  >
                    {copiedKey === "config" ? (
                      <>
                        <Check className="w-3 h-3" /> Đã chép JSON
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" /> Copy JSON
                      </>
                    )}
                  </button>
                </div>

                <pre className="p-3.5 rounded-2xl bg-slate-900 text-emerald-300 font-mono text-xs overflow-x-auto border-2 border-black leading-relaxed">
                  {showSecret ? mcpConfigJson : maskedConfigJson}
                </pre>
              </div>

              {/* Available Tools */}
              <div className="space-y-1.5">
                <div className="text-xs font-black text-slate-900 uppercase tracking-wide">
                  3. Công cụ AI sẽ có khi kết nối
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 text-[11px]">
                  {[
                    ["create_quiz", "Tạo & lưu bộ đề mới"],
                    ["update_quiz", "Chỉnh sửa bộ đề của bạn"],
                    ["list_quizzes", "Xem danh sách bộ đề"],
                    ["get_used_content", "Chống trùng đáp án & CNV"],
                    ["search_youtube", "Tìm MV YouTube nhúng được"],
                    ["search_image", "Tìm ảnh thật chất lượng cao"],
                    ["validate_quiz", "Chấm điểm & soát lỗi đề"],
                    ["delete_quiz", "Xóa bộ đề của bạn"],
                    ["get_account_info", "Thông tin tài khoản"],
                  ].map(([name, desc]) => (
                    <div
                      key={name}
                      className="px-2.5 py-1.5 rounded-xl bg-white border border-slate-300"
                    >
                      <div className="font-mono font-bold text-indigo-700">{name}</div>
                      <div className="text-slate-600">{desc}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Security & Rotate */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-200">
                <div className="flex items-center gap-2 text-[11px] text-slate-600">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    Mã này gắn riêng với tài khoản <strong>{user.username}</strong> — không chia sẻ công khai.
                    {tokenData.lastUsedAt && (
                      <>
                        {" "}
                        Dùng gần nhất:{" "}
                        <strong>
                          {new Date(tokenData.lastUsedAt).toLocaleString("vi-VN")}
                        </strong>
                      </>
                    )}
                  </span>
                </div>

                <button
                  onClick={handleRotate}
                  disabled={rotating}
                  className="px-3.5 py-2 rounded-xl bg-rose-100 hover:bg-rose-200 border-2 border-black font-black text-xs text-rose-800 flex items-center gap-1.5 shrink-0 disabled:opacity-50"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${rotating ? "animate-spin" : ""}`} />
                  <span>{rotating ? "Đang tạo lại..." : "Tạo lại mã"}</span>
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
};
