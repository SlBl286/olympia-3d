"use client";

import React, { useState } from "react";
import { useAuthStore } from "@/features/auth/stores/useAuthStore";
import { sound } from "@/lib/sound";
import { X, LogIn, UserPlus, Sparkles, Check, AlertCircle, Key, Mail, User } from "lucide-react";
import { cn } from "@/lib/utils";

export const AuthModal: React.FC = () => {
  const showAuthModal = useAuthStore((s) => s.showAuthModal);
  const authMode = useAuthStore((s) => s.authMode);
  const closeAuthModal = useAuthStore((s) => s.closeAuthModal);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const loginUser = useAuthStore((s) => s.login);

  const [mode, setMode] = useState<"LOGIN" | "REGISTER">(authMode);
  const [email, setEmail] = useState("");
  const [username, setUsername] = useState("");
  const [loginKey, setLoginKey] = useState("");
  const [password, setPassword] = useState("");
  const [avatar, setAvatar] = useState("⚡");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Sync mode with store when opened
  React.useEffect(() => {
    setMode(authMode);
    setErrorMsg(null);
    setSuccessMsg(null);
  }, [authMode, showAuthModal]);

  if (!showAuthModal) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    sound.playClick();
    setIsLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      if (mode === "LOGIN") {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ loginKey, password }),
        });
        const data = await res.json();
        if (data.success && data.user) {
          sound.playCorrect();
          setSuccessMsg(data.message);
          loginUser(data.user);
          setTimeout(() => {
            closeAuthModal();
          }, 600);
        } else {
          sound.playWrong();
          setErrorMsg(data.message || "Đăng nhập thất bại");
        }
      } else {
        // Register
        const res = await fetch("/api/auth/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, username, password, avatar }),
        });
        const data = await res.json();
        if (data.success && data.user) {
          sound.playCorrect();
          setSuccessMsg("Tạo tài khoản thành công! Tự động đăng nhập...");
          loginUser(data.user);
          setTimeout(() => {
            closeAuthModal();
          }, 600);
        } else {
          sound.playWrong();
          setErrorMsg(data.message || "Đăng ký thất bại");
        }
      }
    } catch (err: any) {
      sound.playWrong();
      setErrorMsg("Lỗi kết nối máy chủ. Vui lòng thử lại!");
    } finally {
      setIsLoading(false);
    }
  };

  const avatarsList = ["⚡", "👑", "🚀", "🎯", "🧠", "🔥", "🏆", "🌟"];

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
      {/* Pop Neo-Brutalist Modal Container */}
      <div className="bg-[#FFFDF9] rounded-3xl p-6 sm:p-8 max-w-md w-full border-[3px] border-black shadow-[6px_7px_0px_#000] flex flex-col gap-5 animate-scaleUp relative">
        {/* Close Button */}
        <button
          onClick={closeAuthModal}
          className="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 hover:bg-slate-200 border-2 border-black flex items-center justify-center shadow-[2px_2px_0px_#000] active:translate-x-[1px] active:translate-y-[1px] active:shadow-none transition-all"
        >
          <X className="w-5 h-5 text-black" />
        </button>

        {/* Header Tabs */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-[#FF9E9E] border border-black" />
            <span className="text-xs font-black uppercase tracking-wider text-slate-500">
              Tài Khoản & Bảng Xếp Hạng
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-2xl border-2 border-black mt-1">
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setMode("LOGIN");
                setErrorMsg(null);
              }}
              className={cn(
                "py-2 rounded-xl text-xs font-black transition-all",
                mode === "LOGIN"
                  ? "bg-[#C7F284] text-black border-2 border-black shadow-[2px_2px_0px_#000]"
                  : "text-slate-600 hover:text-black"
              )}
            >
              Đăng Nhập
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playClick();
                setMode("REGISTER");
                setErrorMsg(null);
              }}
              className={cn(
                "py-2 rounded-xl text-xs font-black transition-all",
                mode === "REGISTER"
                  ? "bg-[#FF9E9E] text-black border-2 border-black shadow-[2px_2px_0px_#000]"
                  : "text-slate-600 hover:text-black"
              )}
            >
              Tạo Tài Khoản
            </button>
          </div>
        </div>

        {/* Benefits Note */}
        <div className="p-3 bg-[#183A37] text-white rounded-2xl border-2 border-black flex items-center gap-2.5 text-xs shadow-[2px_2px_0px_#000]">
          <Sparkles className="w-4 h-4 text-[#FFB74D] shrink-0" />
          <span className="leading-snug font-medium">
            <strong>Đăng nhập</strong> để tự động lưu điểm số và leo rank trên{" "}
            <span className="text-[#C7F284] font-bold">Bảng Xếp Hạng Toàn Quốc</span>!
          </span>
        </div>

        {/* Alerts */}
        {errorMsg && (
          <div className="p-3 rounded-2xl bg-rose-100 border-2 border-black text-rose-950 text-xs font-bold flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="p-3 rounded-2xl bg-emerald-100 border-2 border-black text-emerald-950 text-xs font-bold flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {mode === "LOGIN" ? (
            <>
              <div>
                <label className="text-xs font-black text-slate-800 uppercase block mb-1">
                  Email hoặc Tên đăng nhập:
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={loginKey}
                    onChange={(e) => setLoginKey(e.target.value)}
                    placeholder="VD: hoangnam hoặc nam@gmail.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border-2 border-black text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#C7F284]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black text-slate-800 uppercase block mb-1">
                  Mật khẩu:
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border-2 border-black text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#C7F284]"
                  />
                </div>
              </div>
            </>
          ) : (
            <>
              <div>
                <label className="text-xs font-black text-slate-800 uppercase block mb-1">
                  Email của bạn:
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="tenban@gmail.com"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border-2 border-black text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#FF9E9E]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black text-slate-800 uppercase block mb-1">
                  Tên hiển thị (Nickname):
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="VD: Nguyễn Lê Hoàng"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border-2 border-black text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#FF9E9E]"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-black text-slate-800 uppercase block mb-1">
                  Mật khẩu (ít nhất 6 ký tự):
                </label>
                <div className="relative">
                  <Key className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-10 pr-4 py-2.5 rounded-2xl bg-white border-2 border-black text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#FF9E9E]"
                  />
                </div>
              </div>

              <div>
                <label className="text-[11px] font-black text-slate-600 uppercase block mb-1">
                  Chọn Avatar:
                </label>
                <div className="flex gap-2">
                  {avatarsList.map((av) => (
                    <button
                      key={av}
                      type="button"
                      onClick={() => setAvatar(av)}
                      className={cn(
                        "w-8 h-8 rounded-xl flex items-center justify-center text-base border-2 transition-all",
                        avatar === av
                          ? "bg-[#C7F284] border-black shadow-[2px_2px_0px_#000]"
                          : "bg-white border-slate-300"
                      )}
                    >
                      {av}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          {/* Submit Action */}
          <button
            type="submit"
            disabled={isLoading}
            className={cn(
              "w-full py-3 mt-2 rounded-2xl border-2 border-black font-black text-sm shadow-[3px_4px_0px_#000] active:translate-x-[2px] active:translate-y-[2px] active:shadow-none transition-all flex items-center justify-center gap-2",
              mode === "LOGIN"
                ? "bg-[#C7F284] hover:bg-[#bde672] text-black"
                : "bg-[#FF9E9E] hover:bg-[#ff8e8e] text-black"
            )}
          >
            {mode === "LOGIN" ? (
              <>
                <LogIn className="w-4 h-4" /> Đăng Nhập Ngay
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" /> Đăng Ký Tài Khoản Mới
              </>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};

