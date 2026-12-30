const YOUTUBE_ID_REGEX = /^[a-zA-Z0-9_-]{11}$/;

/**
 * Extracts and validates an 11-character YouTube video ID from common official URL formats.
 * Returns null if the input is not a valid YouTube video URL or ID.
 */
export function extractYouTubeVideoId(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  // Direct 11-char ID
  if (YOUTUBE_ID_REGEX.test(trimmed)) {
    return trimmed;
  }

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null;
  }

  const host = url.hostname.replace(/^www\./, '').toLowerCase();

  // youtu.be/<id>
  if (host === 'youtu.be') {
    const candidate = url.pathname.split('/').filter(Boolean)[0] ?? '';
    return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
  }

  // youtube.com / m.youtube.com / youtube-nocookie.com
  if (
    host === 'youtube.com' ||
    host === 'm.youtube.com' ||
    host === 'youtube-nocookie.com'
  ) {
    // /watch?v=<id>
    const vParam = url.searchParams.get('v');
    if (vParam && YOUTUBE_ID_REGEX.test(vParam)) {
      return vParam;
    }

    // /shorts/<id> or /embed/<id> or /live/<id>
    const segments = url.pathname.split('/').filter(Boolean);
    if (
      segments.length >= 2 &&
      (segments[0] === 'shorts' || segments[0] === 'embed' || segments[0] === 'live')
    ) {
      const candidate = segments[1];
      return YOUTUBE_ID_REGEX.test(candidate) ? candidate : null;
    }
  }

  return null;
}

export function buildYouTubeEmbedUrl(videoId: string, startSec?: number): string {
  const params = new URLSearchParams({
    rel: '0',
    modestbranding: '1',
  });
  if (typeof startSec === 'number' && Number.isFinite(startSec) && startSec > 0) {
    params.set('start', String(Math.floor(startSec)));
  }
  return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(videoId)}?${params.toString()}`;
}

export function buildYouTubeWatchUrl(videoId: string, startSec?: number): string {
  const base = `https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`;
  if (typeof startSec === 'number' && Number.isFinite(startSec) && startSec > 0) {
    return `${base}&t=${Math.floor(startSec)}s`;
  }
  return base;
}

export function buildYouTubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}
