import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Đấu Trường Olympia 3D - Sân Khấu Thi Đấu Trực Tiếp",
  description: "Trực tiếp 4 vòng thi: Khởi Động, Vượt Chướng Ngại Vật, Tăng Tốc, Về Đích trên sân khấu 3D.",
};

export default function GameLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-slate-100 text-slate-900 antialiased">
      {children}
    </div>
  );
}
