import type { Metadata } from "next";
import { Be_Vietnam_Pro } from "next/font/google";
import "./globals.css";
import { Navbar } from "@/components/layout/Navbar";

const beVietnamPro = Be_Vietnam_Pro({
  weight: ["300", "400", "500", "600", "700", "800", "900"],
  subsets: ["latin", "vietnamese"],
  display: "swap",
  variable: "--font-be-vietnam-pro",
});

export const metadata: Metadata = {
  title: "OLYMPIA 3D - Đấu Trường Trí Tuệ 3D Next.js Ecosystem",
  description:
    "Nền tảng gameshow Đường Lên Đỉnh Olympia với không gian 3D tương tác chân thực xây dựng trên Next.js 16+, Three.js, React Three Fiber và Tailwind CSS.",
  keywords: [
    "Đường lên đỉnh Olympia",
    "Olympia 3D",
    "Next.js 16",
    "React Three Fiber",
    "Three.js",
    "Gameshow 3D",
    "Học tập tương tác",
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" className={beVietnamPro.variable}>
      <body className="min-h-screen flex flex-col bg-slate-50/70 text-slate-900 selection:bg-amber-400/30 selection:text-amber-900 font-sans">
        <Navbar />
        <main className="flex-1 flex flex-col">{children}</main>
      </body>
    </html>
  );
}

