import { extractYouTubeId } from "./media";

export interface YouTubeSearchResult {
  videoId: string;
  url: string;
  embedUrl: string;
}

/**
 * Search YouTube for a video ID matching a song title, artist, or query
 */
export async function searchYouTubeVideo(query: string): Promise<YouTubeSearchResult | null> {
  if (!query || !query.trim()) return null;
  const trimmed = query.trim();

  // If already an 11-char ID or YouTube URL
  const directId = extractYouTubeId(trimmed);
  if (directId) {
    return {
      videoId: directId,
      url: `https://www.youtube.com/watch?v=${directId}`,
      embedUrl: `https://www.youtube.com/embed/${directId}`,
    };
  }

  try {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(trimmed)}`;
    const res = await fetch(searchUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
      },
    });

    if (!res.ok) return null;

    const html = await res.text();
    // YouTube stores video IDs in JSON inside the HTML payload
    const matches = [...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
    const ids = [...new Set(matches.map((m) => m[1]))];

    if (ids.length > 0) {
      const videoId = ids[0];
      return {
        videoId,
        url: `https://www.youtube.com/watch?v=${videoId}`,
        embedUrl: `https://www.youtube.com/embed/${videoId}`,
      };
    }

    return null;
  } catch (err) {
    console.warn("Failed to search YouTube video for query:", query, err);
    return null;
  }
}
