/**
 * Curated high-resolution Unsplash images organized by category and themes.
 * All URLs are verified and active (HTTP 200).
 */

export const FALLBACK_IMAGE_URL =
  "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&auto=format&fit=crop&q=80";

const CATEGORY_IMAGES: Record<string, string[]> = {
  "Lịch sử": [
    "https://images.unsplash.com/photo-1461360370896-922624d12aa1?w=800&auto=format&fit=crop&q=80", // Ancient manuscript
    "https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?w=800&auto=format&fit=crop&q=80", // Historical landmark
    "https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?w=800&auto=format&fit=crop&q=80", // Castle / History
    "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?w=800&auto=format&fit=crop&q=80", // Ancient sculpture
    "https://images.unsplash.com/photo-1599707367072-cd6ada2bc375?w=800&auto=format&fit=crop&q=80", // Museum artifact
    "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?w=800&auto=format&fit=crop&q=80", // Historic landscape
    "https://images.unsplash.com/photo-1590767950092-42b8362368da?w=800&auto=format&fit=crop&q=80", // Heritage architecture
  ],
  "Phim ảnh": [
    "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80", // Cinema seats
    "https://images.unsplash.com/photo-1517604931442-7e0c8ed2963c?w=800&auto=format&fit=crop&q=80", // Cinema auditorium
    "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=800&auto=format&fit=crop&q=80", // Film camera & clapper
    "https://images.unsplash.com/photo-1594909122845-11baa439b7bf?w=800&auto=format&fit=crop&q=80", // Film projector
    "https://images.unsplash.com/photo-1574375927938-d5a98e8ffe85?w=800&auto=format&fit=crop&q=80", // Movie screen
  ],
  "Khoa học": [
    "https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=800&auto=format&fit=crop&q=80", // AI neural network
    "https://images.unsplash.com/photo-1620712943543-bcc4688e7485?w=800&auto=format&fit=crop&q=80", // AI & Robotics
    "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80", // Galaxy space
    "https://images.unsplash.com/photo-1507413245164-6160d8298b31?w=800&auto=format&fit=crop&q=80", // Laboratory science
    "https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=800&auto=format&fit=crop&q=80", // Chemistry research
    "https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&auto=format&fit=crop&q=80", // Microchip technology
  ],
  "Công nghệ": [
    "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800&auto=format&fit=crop&q=80", // Coding matrix
    "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800&auto=format&fit=crop&q=80", // Cybersecurity
    "https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800&auto=format&fit=crop&q=80", // Futuristic robot
    "https://images.unsplash.com/photo-1581091226825-a6a2a5aee158?w=800&auto=format&fit=crop&q=80", // Engineering
  ],
  "Địa lý": [
    "https://images.unsplash.com/photo-1528127269322-539801943592?w=800&auto=format&fit=crop&q=80", // Halong bay Vietnam
    "https://images.unsplash.com/photo-1506744038136-46273834b3fb?w=800&auto=format&fit=crop&q=80", // Grand canyon river
    "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=800&auto=format&fit=crop&q=80", // Mountain peaks
    "https://images.unsplash.com/photo-1502602898657-3e91760cbb34?w=800&auto=format&fit=crop&q=80", // Paris Eiffel
    "https://images.unsplash.com/photo-1488646953014-85cb44e25828?w=800&auto=format&fit=crop&q=80", // Globe & Travel
  ],
  "Thể thao": [
    "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&auto=format&fit=crop&q=80", // Athletics race track
    "https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&auto=format&fit=crop&q=80", // Soccer football
    "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800&auto=format&fit=crop&q=80", // Soccer ball in goal
    "https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&auto=format&fit=crop&q=80", // Fitness athlete
    "https://images.unsplash.com/photo-1541534741688-6078c6bfb5c5?w=800&auto=format&fit=crop&q=80", // Training workout
  ],
  "Âm nhạc": [
    "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800&auto=format&fit=crop&q=80", // Microphone music
    "https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800&auto=format&fit=crop&q=80", // Concert crowd & lights
    "https://images.unsplash.com/photo-1470225620780-dba8ba36b745?w=800&auto=format&fit=crop&q=80", // Concert stage
    "https://images.unsplash.com/photo-1511379938547-c1f69419868d?w=800&auto=format&fit=crop&q=80", // Audio equipment
    "https://images.unsplash.com/photo-1510915361894-db8b60106cb1?w=800&auto=format&fit=crop&q=80", // Acoustic guitar
  ],
  "Đời sống": [
    "https://images.unsplash.com/photo-1457369804613-52c61a468e7d?w=800&auto=format&fit=crop&q=80", // Book library
    "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?w=800&auto=format&fit=crop&q=80", // Friends life
    "https://images.unsplash.com/photo-1513151233558-d860c5398176?w=800&auto=format&fit=crop&q=80", // Celebration
    "https://images.unsplash.com/photo-1586281380349-632531db7ed4?w=800&auto=format&fit=crop&q=80", // Lightbulb thinking
  ],
  "Văn học": [
    "https://images.unsplash.com/photo-1457369804613-52c61a468e7d?w=800&auto=format&fit=crop&q=80", // Open book
    "https://images.unsplash.com/photo-1455390582262-044cdead277a?w=800&auto=format&fit=crop&q=80", // Fountain pen & writing
    "https://images.unsplash.com/photo-1512820790803-83ca734da794?w=800&auto=format&fit=crop&q=80", // Classic books
  ],
  "Toán học": [
    "https://images.unsplash.com/photo-1509228468518-180dd4864904?w=800&auto=format&fit=crop&q=80", // Math chalkboard / geometry
    "https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=800&auto=format&fit=crop&q=80", // Math formulas
  ],
  "Sinh học": [
    "https://images.unsplash.com/photo-1530026405186-ed1f139313f8?w=800&auto=format&fit=crop&q=80", // DNA / Biology
    "https://images.unsplash.com/photo-1518531933037-91b2f5f229cc?w=800&auto=format&fit=crop&q=80", // Nature / Botany
  ],
  "Ẩm thực": [
    "https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800&auto=format&fit=crop&q=80", // Culinary dish
    "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800&auto=format&fit=crop&q=80", // Food
  ],
  "Game": [
    "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&auto=format&fit=crop&q=80", // Esports / Gaming
    "https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&auto=format&fit=crop&q=80", // Gaming setup
  ],
};

const DEFAULT_POOL = [
  "https://images.unsplash.com/photo-1457369804613-52c61a468e7d?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1507413245164-6160d8298b31?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1528127269322-539801943592?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800&auto=format&fit=crop&q=80",
  "https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800&auto=format&fit=crop&q=80",
];

/**
 * Returns a high-quality Unsplash image matching category & prompt
 */
export function getUnsplashImageForQuestion(category?: string, prompt?: string, index: number = 0): string {
  const normCategory = (category || "").toLowerCase();
  const normPrompt = (prompt || "").toLowerCase();

  // Keyword check
  if (normCategory.includes("lịch sử") || normPrompt.includes("triều đại") || normPrompt.includes("chiến thắng") || normPrompt.includes("kháng chiến") || normPrompt.includes("vua ")) {
    const list = CATEGORY_IMAGES["Lịch sử"];
    return list[index % list.length];
  }

  if (normCategory.includes("văn học") || normPrompt.includes("tác phẩm") || normPrompt.includes("nhà thơ") || normPrompt.includes("nhà văn") || normPrompt.includes("bài thơ") || normPrompt.includes("truyện")) {
    const list = CATEGORY_IMAGES["Văn học"];
    return list[index % list.length];
  }

  if (normCategory.includes("toán") || normPrompt.includes("hình học") || normPrompt.includes("phương trình") || normPrompt.includes("số nguyên tố") || normPrompt.includes("tam giác")) {
    const list = CATEGORY_IMAGES["Toán học"];
    return list[index % list.length];
  }

  if (normCategory.includes("sinh học") || normCategory.includes("y học") || normPrompt.includes("tế bào") || normPrompt.includes("động vật") || normPrompt.includes("thực vật") || normPrompt.includes("cơ thể")) {
    const list = CATEGORY_IMAGES["Sinh học"];
    return list[index % list.length];
  }

  if (normCategory.includes("ẩm thực") || normPrompt.includes("món ăn") || normPrompt.includes("đặc sản") || normPrompt.includes("nấu")) {
    const list = CATEGORY_IMAGES["Ẩm thực"];
    return list[index % list.length];
  }

  if (normCategory.includes("game") || normCategory.includes("esport") || normPrompt.includes("trò chơi") || normPrompt.includes("tướng")) {
    const list = CATEGORY_IMAGES["Game"];
    return list[index % list.length];
  }

  if (normCategory.includes("phim") || normCategory.includes("điện ảnh") || normPrompt.includes("oscar") || normPrompt.includes("đạo diễn") || normPrompt.includes("diễn viên")) {
    const list = CATEGORY_IMAGES["Phim ảnh"];
    return list[index % list.length];
  }

  if (normCategory.includes("vũ trụ") || normCategory.includes("khoa học") || normCategory.includes("vật lý") || normCategory.includes("hóa học") || normPrompt.includes("hành tinh") || normPrompt.includes("mặt trời") || normPrompt.includes("thuyết") || normPrompt.includes("nguyên tố")) {
    const list = CATEGORY_IMAGES["Khoa học"];
    return list[index % list.length];
  }

  if (normCategory.includes("công nghệ") || normCategory.includes("tin học") || normPrompt.includes("ai") || normPrompt.includes("máy tính") || normPrompt.includes("internet") || normPrompt.includes("lập trình")) {
    const list = CATEGORY_IMAGES["Công nghệ"];
    return list[index % list.length];
  }

  if (normCategory.includes("địa lý") || normPrompt.includes("núi") || normPrompt.includes("sông") || normPrompt.includes("thủ đô") || normPrompt.includes("kỳ quan") || normPrompt.includes("châu lục") || normPrompt.includes("tỉnh ")) {
    const list = CATEGORY_IMAGES["Địa lý"];
    return list[index % list.length];
  }

  if (normCategory.includes("thể thao") || normPrompt.includes("world cup") || normPrompt.includes("bóng đá") || normPrompt.includes("olympic")) {
    const list = CATEGORY_IMAGES["Thể thao"];
    return list[index % list.length];
  }

  if (normCategory.includes("âm nhạc") || normPrompt.includes("bài hát") || normPrompt.includes("ca sĩ") || normPrompt.includes("nhạc sĩ") || normPrompt.includes("đàn ")) {
    const list = CATEGORY_IMAGES["Âm nhạc"];
    return list[index % list.length];
  }

  const defaultList = CATEGORY_IMAGES["Đời sống"] || DEFAULT_POOL;
  return defaultList[index % defaultList.length];
}

const BAD_IMAGE_TITLE_PATTERN =
  /(\.svg(\?|$)|flag_of|map_of|locator|coat_of_arms|seal_of|emblem_of|logo|icon|disambig|blank|stub|diagram|chart|signature)/i;

/**
 * Search Wikipedia (en + vi) and Wikimedia Commons for a real photo matching a query.
 * Filters out SVGs, flags, maps, logos, and icons. Returns null if nothing relevant is found.
 */
export async function searchStrictImageForKeyword(query: string): Promise<string | null> {
  const cleanQuery = (query || "").trim();
  if (!cleanQuery) return null;

  // 1. Try English & Vietnamese Wikipedia pageimages first (usually clean subject photos)
  const wikiEndpoints = [
    `https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(cleanQuery)}&gsrlimit=6&prop=pageimages&piprop=thumbnail&pithumbsize=1000&format=json&origin=*`,
    `https://vi.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=${encodeURIComponent(cleanQuery)}&gsrlimit=6&prop=pageimages&piprop=thumbnail&pithumbsize=1000&format=json&origin=*`,
  ];

  for (const url of wikiEndpoints) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 3500);
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { "User-Agent": "OlympiaQuizApp/1.0" },
      });
      clearTimeout(timeout);
      if (!res.ok) continue;
      const data = await res.json();
      const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
      const sorted = (pages as any[]).sort((a, b) => (a.index || 99) - (b.index || 99));
      for (const page of sorted) {
        const src: string | undefined = page?.thumbnail?.source;
        if (src && !BAD_IMAGE_TITLE_PATTERN.test(src)) {
          return src;
        }
      }
    } catch {
      // try next endpoint
    }
  }

  // 2. Try Wikimedia Commons File search (great for descriptive English queries like "Muong Thanh valley mountains")
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    const commonsUrl = `https://commons.wikimedia.org/w/api.php?action=query&generator=search&gsrnamespace=6&gsrsearch=${encodeURIComponent(
      cleanQuery
    )}&gsrlimit=6&prop=imageinfo&iiprop=url|mime&iiurlwidth=1000&format=json&origin=*`;
    const res = await fetch(commonsUrl, {
      signal: controller.signal,
      headers: { "User-Agent": "OlympiaQuizApp/1.0" },
    });
    clearTimeout(timeout);
    if (res.ok) {
      const data = await res.json();
      const pages = data?.query?.pages ? Object.values(data.query.pages) : [];
      const sorted = (pages as any[]).sort((a, b) => (a.index || 99) - (b.index || 99));
      for (const page of sorted) {
        const info = page?.imageinfo?.[0];
        const src: string | undefined = info?.thumburl || info?.url;
        const mime: string = info?.mime || "";
        if (
          src &&
          /^image\/(jpeg|jpg|png|webp)$/i.test(mime) &&
          !BAD_IMAGE_TITLE_PATTERN.test(src) &&
          !BAD_IMAGE_TITLE_PATTERN.test(page?.title || "")
        ) {
          return src;
        }
      }
    }
  } catch {
    // ignore
  }

  return null;
}

/**
 * Search Wikipedia / Wikimedia Commons for a real high-resolution image matching the keyword.
 * Falls back to curated Unsplash pool if no image is found (used for CNV / CLUE_VIDEO).
 */
export async function searchImageForKeyword(
  query: string,
  fallbackCategory?: string
): Promise<string> {
  const strict = await searchStrictImageForKeyword(query);
  if (strict) return strict;
  return getUnsplashImageForQuestion(fallbackCategory, query, 0);
}
