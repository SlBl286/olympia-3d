/**
 * Media utilities for Quiz image & YouTube video embeds
 */

export function extractYouTubeId(url?: string): string | null {
  if (!url) return null;
  const trimmed = url.trim();

  // If already an 11-char ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return trimmed;
  }

  // Standard match for youtube.com and youtu.be
  const match = trimmed.match(
    /(?:youtu\.be\/|youtube\.com\/(?:embed\/|v\/|watch\?v=|watch\?.+&v=))([\w-]{11})/
  );

  return match ? match[1] : null;
}

export interface YouTubeEmbedOptions {
  start?: number;
  end?: number;
  autoplay?: boolean;
  mute?: boolean;
  hideControls?: boolean;
  loop?: boolean;
}

export function getYouTubeEmbedUrl(url?: string, options?: YouTubeEmbedOptions): string | null {
  const id = extractYouTubeId(url);
  if (!id) return null;

  const params = new URLSearchParams();

  // Autoplay enabled by default
  if (options?.autoplay !== false) {
    params.set("autoplay", "1");
  }

  // Mute control
  if (options?.mute !== undefined) {
    params.set("mute", options.mute ? "1" : "0");
  }

  // Start time in seconds
  const startSec = typeof options?.start === "number" && options.start >= 0 ? Math.floor(options.start) : 0;
  if (startSec > 0) {
    params.set("start", startSec.toString());
  }

  // End time in seconds: rule of MAX 30 seconds duration
  if (typeof options?.end === "number" && options.end > startSec) {
    const maxAllowedEnd = startSec + 30; // Max 30s playback
    const finalEnd = Math.min(Math.floor(options.end), maxAllowedEnd);
    params.set("end", finalEnd.toString());
  } else if (startSec >= 0) {
    // If no end provided, cap at start + 30s
    params.set("end", (startSec + 30).toString());
  }

  // Hide controls completely during gameplay (default true)
  if (options?.hideControls !== false) {
    params.set("controls", "0");
    params.set("disablekb", "1");
    params.set("fs", "0");
    params.set("iv_load_policy", "3");
    params.set("autohide", "1");
    params.set("cc_load_policy", "0");
  }

  // Enable JS API only in secure contexts (HTTPS or localhost) because YouTube rejects
  // enablejsapi=1 + non-HTTPS LAN IP origins with "Video unavailable"
  const isSecure =
    typeof window !== "undefined" &&
    (window.isSecureContext ||
      window.location?.hostname === "localhost" ||
      window.location?.hostname === "127.0.0.1");

  if (isSecure) {
    params.set("enablejsapi", "1");
    if (window.location?.origin) {
      params.set("origin", window.location.origin);
      params.set("widget_referrer", window.location.origin);
    }
  }

  // Only enable native looping if explicitly requested (so videos pause at the cut point for guessing)
  if (options?.loop === true) {
    params.set("loop", "1");
    params.set("playlist", id);
  }

  params.set("rel", "0");
  params.set("modestbranding", "1");
  params.set("playsinline", "1");
  params.set("showinfo", "0");

  const query = params.toString();
  return `https://www.youtube.com/embed/${id}${query ? `?${query}` : ""}`;
}

export function isValidImageUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim().toLowerCase();
  return (
    trimmed.startsWith("http://") ||
    trimmed.startsWith("https://") ||
    trimmed.startsWith("data:image/") ||
    trimmed.startsWith("/")
  );
}
