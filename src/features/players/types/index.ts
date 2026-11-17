export interface Player {
  id: string;
  name: string;
  school: string;
  avatar: string;
  score: number;
  podiumIndex: number; // 0, 1, 2, 3
  color: string;
  isBuzzed?: boolean;
  starOfHopeUsed?: boolean;
}

export const DEFAULT_PLAYERS: Player[] = [
  {
    id: "p1",
    name: "Nguyễn Lê Hoàng",
    school: "THPT Chuyên Hà Nội - Amsterdam",
    avatar: "👨‍🎓",
    score: 160,
    podiumIndex: 0,
    color: "#0284C7", // Cyan
  },
  {
    id: "p2",
    name: "Trần Minh Anh",
    school: "THPT Chuyên Quốc Học Huế",
    avatar: "👩‍🎓",
    score: 210,
    podiumIndex: 1,
    color: "#6366F1", // Indigo
  },
  {
    id: "p3",
    name: "Phạm Đức Thắng",
    school: "THPT Chuyên Lê Hồng Phong (TP.HCM)",
    avatar: "🧑‍🎓",
    score: 190,
    podiumIndex: 2,
    color: "#F59E0B", // Gold
  },
  {
    id: "p4",
    name: "Vũ Bảo Ngọc",
    school: "THPT Chuyên Lam Sơn (Thanh Hóa)",
    avatar: "👩‍💼",
    score: 140,
    podiumIndex: 3,
    color: "#10B981", // Emerald
  },
];

