import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Kho Tri Thức & Quản Lý Câu Hỏi - OLYMPIA 3D",
  description: "Quản lý, tìm kiếm và tạo mới ngân hàng câu hỏi đa dạng theo 4 vòng thi.",
};

export default function QuestionsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 antialiased">
      {children}
    </div>
  );
}
