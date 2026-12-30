"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useGameStore } from "@/features/game/stores/useGameStore";
import { Question, OlympiaRoundType } from "@/features/questions/types";
import {
  HelpCircle,
  Plus,
  Search,
  Filter,
  Trash2,
  Zap,
  Gauge,
  Flag,
  CheckCircle,
  Lightbulb,
  ArrowLeft,
} from "lucide-react";
import { sound } from "@/lib/sound";
import { cn } from "@/lib/utils";

export default function QuestionsPage() {
  const questions = useGameStore((s) => s.questions);
  const setQuestions = (newQuestions: Question[]) => {
    useGameStore.setState({ questions: newQuestions });
  };

  const [selectedRoundFilter, setSelectedRoundFilter] = useState<string>("ALL");
  const [searchTerm, setSearchTerm] = useState("");
  const [showAddModal, setShowAddModal] = useState(false);

  // New question form state
  const [newRound, setNewRound] = useState<OlympiaRoundType>("KHOI_DONG");
  const [newCategory, setNewCategory] = useState("Lịch sử");
  const [newPrompt, setNewPrompt] = useState("");
  const [newOptions, setNewOptions] = useState(["", "", "", ""]);
  const [newCorrectAnswer, setNewCorrectAnswer] = useState("");
  const [newTimeLimit, setNewTimeLimit] = useState(10);
  const [newPoints, setNewPoints] = useState(10);
  const [newExplanation, setNewExplanation] = useState("");

  const filteredQuestions = questions.filter((q) => {
    const matchesRound = selectedRoundFilter === "ALL" || q.round === selectedRoundFilter;
    const matchesSearch =
      q.prompt.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.category?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      q.correctAnswer.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesRound && matchesSearch;
  });

  const handleDelete = (id: string) => {
    if (confirm("Bạn có muốn xóa câu hỏi này khỏi ngân hàng?")) {
      sound.playClick();
      setQuestions(questions.filter((q) => q.id !== id));
    }
  };

  const handleAddQuestion = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPrompt.trim() || !newCorrectAnswer.trim()) {
      alert("Vui lòng điền đầy đủ nội dung câu hỏi và đáp án đúng!");
      return;
    }

    const created: Question = {
      id: `custom-${Date.now()}`,
      round: newRound,
      category: newCategory,
      prompt: newPrompt,
      options: newOptions.filter((o) => o.trim().length > 0),
      correctAnswer: newCorrectAnswer,
      timeLimit: newTimeLimit,
      points: newPoints,
      explanation: newExplanation,
    };

    sound.playCorrect();
    setQuestions([created, ...questions]);
    setShowAddModal(false);

    // Reset form
    setNewPrompt("");
    setNewOptions(["", "", "", ""]);
    setNewCorrectAnswer("");
    setNewExplanation("");
  };

  return (
    <div className="flex-1 bg-slate-50 py-10 px-4">
      <div className="max-w-6xl mx-auto flex flex-col gap-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
          <div className="flex items-center gap-4">
            <Link
              href="/rooms"
              className="p-2.5 rounded-2xl bg-white border border-slate-200 text-slate-600 hover:text-black hover:bg-slate-100 transition-colors shadow-sm"
              title="Quay lại bộ câu hỏi"
            >
              <ArrowLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-bold mb-2">
                <HelpCircle className="w-3.5 h-3.5" /> Ngân Hàng Câu Hỏi
              </div>
              <h1 className="text-3xl font-black text-slate-900 tracking-tight">
                KHO TRI THỨC OLYMPIA
              </h1>
              <p className="text-sm text-slate-500">
                Quản lý, tìm kiếm và tạo mới ngân hàng câu hỏi đa dạng theo 4 vòng thi.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              sound.playClick();
              setShowAddModal(true);
            }}
            className="flex items-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-sky-500 to-indigo-600 text-white font-black text-sm shadow-lg shadow-sky-500/25 hover:scale-105 transition-all self-start sm:self-auto"
          >
            <Plus className="w-4 h-4" /> Thêm câu hỏi mới
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 bg-white p-4 rounded-2xl border border-slate-200 shadow-sm">
          {/* Round Filter Tabs */}
          <div className="flex flex-wrap md:flex-nowrap items-center gap-1.5 w-full md:w-auto no-scrollbar">
            {[
              { id: "ALL", label: "Tất cả" },
              { id: "KHOI_DONG", label: "Khởi Động" },
              { id: "VUOT_CNV", label: "Vượt CNV" },
              { id: "TANG_TOC", label: "Tăng Tốc" },
              { id: "VE_DICH", label: "Về Đích" },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  sound.playClick();
                  setSelectedRoundFilter(tab.id);
                }}
                className={cn(
                  "px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0",
                  selectedRoundFilter === tab.id
                    ? "bg-sky-500 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100"
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Search Input */}
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm kiếm câu hỏi, lĩnh vực..."
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-500"
            />
          </div>
        </div>

        {/* Questions Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredQuestions.map((q, idx) => (
            <div
              key={q.id}
              className="bg-white p-5 rounded-3xl border border-slate-200 shadow-sm hover:border-sky-300 transition-all flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800">
                      {q.round}
                    </span>
                    <span className="text-[10px] font-bold text-slate-500">
                      Lĩnh vực: {q.category || "Tổng hợp"}
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="text-xs font-black text-amber-600 bg-amber-50 px-2 py-0.5 rounded-full border border-amber-200">
                      {q.points}đ • {q.timeLimit}s
                    </span>
                    <button
                      onClick={() => handleDelete(q.id)}
                      className="p-1 text-slate-400 hover:text-red-500 transition-colors"
                      title="Xóa câu hỏi"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <h4 className="text-sm font-bold text-slate-900 leading-snug mb-3">
                  {idx + 1}. {q.prompt}
                </h4>

                {/* Options List */}
                {q.options && q.options.length > 0 && (
                  <div className="grid grid-cols-2 gap-1.5 mb-3">
                    {q.options.map((opt, oIdx) => {
                      const isCorrect =
                        opt.trim().toLowerCase() === q.correctAnswer.trim().toLowerCase();
                      return (
                        <div
                          key={oIdx}
                          className={cn(
                            "px-2.5 py-1 rounded-lg text-[11px] font-medium border truncate",
                            isCorrect
                              ? "bg-emerald-50 text-emerald-900 border-emerald-300 font-bold"
                              : "bg-slate-50 text-slate-600 border-slate-200"
                          )}
                        >
                          {String.fromCharCode(65 + oIdx)}. {opt}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Correct Answer & Explanation */}
              <div className="pt-3 border-t border-slate-100 flex flex-col gap-1 text-xs text-slate-600 bg-slate-50/70 p-2.5 rounded-xl">
                <div className="flex items-start gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div className="leading-tight">
                    <span className="font-bold text-emerald-700">Đáp án: {q.correctAnswer}.</span>{" "}
                    {q.explanation}
                  </div>
                </div>
                {(q.explanationMediaType === "YOUTUBE" || q.explanationYoutubeUrl) && (
                  <span className="text-[10px] font-bold text-indigo-600 flex items-center gap-1 mt-0.5">
                    🎵 Có video/nhạc phát tiếp giải thích ({q.explanationYoutubeStart || 0}s ➔ {q.explanationYoutubeEnd || 30}s)
                  </span>
                )}
                {(q.explanationMediaType === "IMAGE" || q.explanationImageUrl) && (
                  <span className="text-[10px] font-bold text-emerald-600 flex items-center gap-1 mt-0.5">
                    🖼️ Có ảnh minh họa giải thích
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Add Question Modal */}
        {showAddModal && (
          <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-white rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl border border-sky-100 flex flex-col gap-4 max-h-[90vh] overflow-y-auto">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-sky-500" /> Thêm Câu Hỏi Mới
                </h3>
                <button
                  onClick={() => setShowAddModal(false)}
                  className="text-xs font-bold text-slate-400 hover:text-slate-700"
                >
                  Đóng
                </button>
              </div>

              <form onSubmit={handleAddQuestion} className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                      Vòng thi:
                    </label>
                    <select
                      value={newRound}
                      onChange={(e) => setNewRound(e.target.value as OlympiaRoundType)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800"
                    >
                      <option value="KHOI_DONG">Vòng 1: Khởi Động</option>
                      <option value="VUOT_CNV">Vòng 2: Vượt Chướng Ngại Vật</option>
                      <option value="TANG_TOC">Vòng 3: Tăng Tốc</option>
                      <option value="VE_DICH">Vòng 4: Về Đích</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                      Lĩnh vực:
                    </label>
                    <input
                      type="text"
                      value={newCategory}
                      onChange={(e) => setNewCategory(e.target.value)}
                      placeholder="Lịch sử, Khoa học..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                    Nội dung câu hỏi:
                  </label>
                  <textarea
                    rows={3}
                    value={newPrompt}
                    onChange={(e) => setNewPrompt(e.target.value)}
                    placeholder="Nhập nội dung câu hỏi chi tiết..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-semibold focus:ring-2 focus:ring-sky-500"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[11px] font-bold text-slate-500 uppercase">
                    4 Phương án trắc nghiệm:
                  </label>
                  {newOptions.map((opt, idx) => (
                    <input
                      key={idx}
                      type="text"
                      value={opt}
                      onChange={(e) => {
                        const copy = [...newOptions];
                        copy[idx] = e.target.value;
                        setNewOptions(copy);
                      }}
                      placeholder={`Lựa chọn ${String.fromCharCode(65 + idx)}...`}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-200 text-xs font-medium"
                    />
                  ))}
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                    Đáp án chính xác:
                  </label>
                  <input
                    type="text"
                    value={newCorrectAnswer}
                    onChange={(e) => setNewCorrectAnswer(e.target.value)}
                    placeholder="Nhập chính xác đáp án..."
                    className="w-full px-3.5 py-2 rounded-xl border border-emerald-300 text-xs font-bold text-emerald-800"
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                      Thời gian (giây):
                    </label>
                    <input
                      type="number"
                      value={newTimeLimit}
                      onChange={(e) => setNewTimeLimit(parseInt(e.target.value) || 10)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                      Điểm số:
                    </label>
                    <input
                      type="number"
                      value={newPoints}
                      onChange={(e) => setNewPoints(parseInt(e.target.value) || 10)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-500 uppercase block mb-1">
                    Giải thích đáp án:
                  </label>
                  <input
                    type="text"
                    value={newExplanation}
                    onChange={(e) => setNewExplanation(e.target.value)}
                    placeholder="Giải thích chi tiết kiến thức..."
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-medium"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowAddModal(false)}
                    className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-2 rounded-xl text-xs font-bold bg-sky-500 hover:bg-sky-600 text-white shadow"
                  >
                    Lưu câu hỏi
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

