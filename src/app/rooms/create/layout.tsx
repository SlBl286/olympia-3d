import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Tạo Bộ Câu Hỏi Mới - OLYMPIA 3D",
  description: "Trình thiết kế và tạo bộ câu hỏi đa dạng theo chuẩn Olympia & trắc nghiệm hiện đại.",
};

export default function CreateRoomLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] antialiased">
      {children}
    </div>
  );
}
