import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Phòng Thi Đấu Trực Tiếp - OLYMPIA 3D",
  description: "Tranh tài trực tiếp giữa các thí sinh và phòng thi.",
};

export default function RoomLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col bg-[#FDFBF7] text-slate-900 antialiased">
      {children}
    </div>
  );
}
