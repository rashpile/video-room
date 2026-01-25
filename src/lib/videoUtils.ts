// Video type detection utilities for client-side use
// Note: This duplicates logic from shared/ws-types.ts for client build compatibility

export interface VideoDetectionResult {
  type: 'youtube' | 'direct' | 'invalid'
  videoId?: string  // Present when type is 'youtube'
  videoUrl?: string // Present when type is 'direct'
}

/**
 * Checks if a hostname belongs to YouTube.
 */
function isYouTubeHost(hostname: string): boolean {
  const lowerHost = hostname.toLowerCase()
  return (
    lowerHost === 'youtube.com' ||
    lowerHost === 'www.youtube.com' ||
    lowerHost === 'm.youtube.com' ||
    lowerHost === 'youtu.be' ||
    lowerHost === 'www.youtu.be' ||
    lowerHost === 'youtube-nocookie.com' ||
    lowerHost === 'www.youtube-nocookie.com' ||
    lowerHost === 'music.youtube.com'
  )
}

/**
 * Detects video type from user input.
 * Handles YouTube URLs, YouTube video IDs, and direct video URLs.
 */
export function detectVideoType(input: string): VideoDetectionResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { type: 'invalid' }
  }

  // Try to extract YouTube video ID from various URL formats
  const youtubeVideoId = extractYouTubeVideoId(trimmed)
  if (youtubeVideoId) {
    return { type: 'youtube', videoId: youtubeVideoId }
  }

  // Check if it's a bare 11-char YouTube video ID
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
    return { type: 'youtube', videoId: trimmed }
  }

  // Check if it's a valid HTTP/HTTPS URL (direct video)
  try {
    const url = new URL(trimmed)
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      // Reject YouTube URLs that didn't match valid video patterns above
      // This prevents malformed YouTube URLs from being treated as direct videos
      if (isYouTubeHost(url.hostname)) {
        return { type: 'invalid' }
      }
      return { type: 'direct', videoUrl: trimmed }
    }
  } catch {
    // Not a valid URL
  }

  return { type: 'invalid' }
}

/**
 * Extracts YouTube video ID from various URL formats.
 * Returns null if the URL is not a YouTube URL.
 */
function extractYouTubeVideoId(input: string): string | null {
  // youtube.com/watch?v=VIDEO_ID (also matches music.youtube.com)
  const watchMatch = input.match(/youtube\.com\/watch\?.*v=([a-zA-Z0-9_-]{11})/)
  if (watchMatch) return watchMatch[1]

  // youtu.be/VIDEO_ID
  const shortMatch = input.match(/youtu\.be\/([a-zA-Z0-9_-]{11})/)
  if (shortMatch) return shortMatch[1]

  // youtube.com/embed/VIDEO_ID
  const embedMatch = input.match(/youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/)
  if (embedMatch) return embedMatch[1]

  // youtube-nocookie.com/embed/VIDEO_ID (privacy-enhanced mode)
  const nocookieMatch = input.match(/youtube-nocookie\.com\/embed\/([a-zA-Z0-9_-]{11})/)
  if (nocookieMatch) return nocookieMatch[1]

  // youtube.com/v/VIDEO_ID
  const vMatch = input.match(/youtube\.com\/v\/([a-zA-Z0-9_-]{11})/)
  if (vMatch) return vMatch[1]

  return null
}
