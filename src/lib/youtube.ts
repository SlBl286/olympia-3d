import { extractYouTubeId } from "./media";

export interface YouTubeSearchResult {
  videoId: string;
  title?: string;
  hasSpoilerTitle?: boolean;
  url: string;
  embedUrl: string;
}

const SPOILER_OR_LYRIC_PATTERN =
  /\b(lyric|lyrics|karaoke|vietsub|engsub|thuyết minh|reaction|cover|remix|speed\s*up|nightcore|parody|nhạc chế|mashup|1\s*hour|1\s*giờ|full\s*album|lời bài hát)\b/i;

const PREFERRED_AUDIO_PATTERN =
  /\b(official\s*audio|audio|official\s*m\/?v|official\s*music\s*video|topic)\b/i;

function checkSpoilerTitle(title: string, answerHint?: string): boolean {
  if (!title) return false;
  if (SPOILER_OR_LYRIC_PATTERN.test(title)) return true;
  if (answerHint && answerHint.trim().length >= 3) {
    const normTitle = title.toLowerCase();
    const normAns = answerHint.trim().toLowerCase();
    if (normTitle.includes(normAns)) return true;
  }
  return false;
}

/**
 * Verify that a YouTube video exists, is public, and allows embedding via oEmbed.
 * YouTube oEmbed returns 401/403 when embedding is disabled and 404 when unavailable.
 */
export async function verifyYouTubeEmbeddable(videoId: string): Promise<boolean> {
  if (!videoId || !/^[a-zA-Z0-9_-]{11}$/.test(videoId)) return false;
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 2500);
    const oembedUrl = `https://www.youtube.com/oembed?url=${encodeURIComponent(
      `https://www.youtube.com/watch?v=${videoId}`
    )}&format=json`;
    const res = await fetch(oembedUrl, {
      signal: controller.signal,
      headers: { "User-Agent": "OlympiaQuizApp/1.0" },
    });
    clearTimeout(timeout);
    return res.ok;
  } catch {
    return false;
  }
}

/**
 * Search YouTube for a clean, embeddable video ID matching a song title, artist, or query.
 * Filters out lyric/karaoke/cover/reaction videos and unavailable/non-embeddable videos.
 */
export async function searchYouTubeVideo(
  query: string,
  answerHint?: string
): Promise<YouTubeSearchResult | null> {
  if (!query || !query.trim()) return null;
  const trimmed = query.trim();

  // If already an 11-char ID or YouTube URL, verify it is embeddable
  const directId = extractYouTubeId(trimmed);
  if (directId) {
    const ok = await verifyYouTubeEmbeddable(directId);
    if (!ok) return null;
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

    // Extract videoRenderer blocks containing both videoId and title
    const candidates: { videoId: string; title: string; score: number }[] = [];
    const seen = new Set<string>();

    const rendererRegex = /"videoRenderer":\{"videoId":"([a-zA-Z0-9_-]{11})"[\s\S]*?"title":\{"runs":\[\{"text":"([^"]+)"/g;
    let match: RegExpExecArray | null;
    while ((match = rendererRegex.exec(html)) !== null && candidates.length < 15) {
      const videoId = match[1];
      const title = match[2] || "";
      if (seen.has(videoId)) continue;
      seen.add(videoId);

      let score = 0;
      if (PREFERRED_AUDIO_PATTERN.test(title)) score += 10;
      if (/\bofficial\s*audio\b/i.test(title)) score += 8;
      if (SPOILER_OR_LYRIC_PATTERN.test(title)) score -= 25;

      candidates.push({ videoId, title, score });
    }

    if (candidates.length > 0) {
      candidates.sort((a, b) => b.score - a.score);
      // Verify top 6 candidates via oEmbed so we never pick an unavailable/unembeddable video
      const topCandidates = candidates.slice(0, 6);
      const checks = await Promise.all(
        topCandidates.map(async (c) => ({ c, ok: await verifyYouTubeEmbeddable(c.videoId) }))
      );
      const best = checks.find((x) => x.ok)?.c;
      if (best) {
        return {
          videoId: best.videoId,
          title: best.title,
          hasSpoilerTitle: checkSpoilerTitle(best.title, answerHint),
          url: `https://www.youtube.com/watch?v=${best.videoId}`,
          embedUrl: `https://www.youtube.com/embed/${best.videoId}`,
        };
      }
    }

    // Fallback: plain videoId regex if YouTube payload structure differs
    const fallbackMatches = [...html.matchAll(/"videoId":"([a-zA-Z0-9_-]{11})"/g)];
    const ids = [...new Set(fallbackMatches.map((m) => m[1]))].slice(0, 5);
    for (const videoId of ids) {
      if (await verifyYouTubeEmbeddable(videoId)) {
        return {
          videoId,
          url: `https://www.youtube.com/watch?v=${videoId}`,
          embedUrl: `https://www.youtube.com/embed/${videoId}`,
        };
      }
    }

    return null;
  } catch (err) {
    console.warn("Failed to search YouTube video for query:", query, err);
    return null;
  }
}
