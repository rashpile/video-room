// WebSocket message types shared between client and server

// Fixed emoji set for reactions - must be validated server-side
export const REACTION_EMOJIS = ['👍', '❤️', '😂', '😮', '😢', '🔥', '👏', '🎉'] as const
export type ReactionEmoji = (typeof REACTION_EMOJIS)[number]

// ============= Client -> Server Messages =============

export interface JoinMessage {
  type: 'join'
  roomId: string
  displayName: string
  passcode?: string | null
}

export interface LeaveMessage {
  type: 'leave'
}

export interface RequestStateMessage {
  type: 'requestState'
}

// Action messages for controlling playback
export interface PlayAction {
  type: 'action'
  action: 'play'
  time: number // Current playback time when action was triggered
}

export interface PauseAction {
  type: 'action'
  action: 'pause'
  time: number // Current playback time when action was triggered
}

export interface SeekAction {
  type: 'action'
  action: 'seek'
  time: number
}

export interface SetRateAction {
  type: 'action'
  action: 'setRate'
  rate: number
}

export interface SetCaptionsAction {
  type: 'action'
  action: 'setCaptions'
  enabled: boolean
}

export interface SetVideoAction {
  type: 'action'
  action: 'setVideo'
  videoId: string
}

export interface SetVideoUrlAction {
  type: 'action'
  action: 'setVideoUrl'
  url: string
}

export type ActionMessage =
  | PlayAction
  | PauseAction
  | SeekAction
  | SetRateAction
  | SetCaptionsAction
  | SetVideoAction
  | SetVideoUrlAction

export interface ReactionMessage {
  type: 'reaction'
  emoji: string
}

// Admin-only: lock/unlock playback control for the room
export interface SetControlLockMessage {
  type: 'setControlLock'
  locked: boolean
}

// Admin-only: kick a participant from the room
export interface KickMessage {
  type: 'kick'
  targetClientId: string
}

export type ClientMessage =
  | JoinMessage
  | LeaveMessage
  | RequestStateMessage
  | ActionMessage
  | ReactionMessage
  | SetControlLockMessage
  | KickMessage

// ============= Server -> Client Messages =============

export interface ParticipantInfo {
  clientId: string
  name: string
  email: string | null
  isHost: boolean
  isAdmin: boolean
}

export type VideoType = 'youtube' | 'direct' | null

export interface VideoStateInfo {
  videoId: string | null
  videoUrl: string | null
  videoType: VideoType
  isPlaying: boolean
  currentTime: number
  playbackRate: number
  captionsEnabled: boolean
  lastUpdateTs: number
}

export interface JoinedMessage {
  type: 'joined'
  clientId: string
  roomId: string
  participants: ParticipantInfo[]
  video: VideoStateInfo
  isHost: boolean
  isAdmin: boolean
  controlLocked: boolean
}

export interface StateUpdateMessage {
  type: 'stateUpdate'
  video: VideoStateInfo
}

export interface ParticipantJoinedMessage {
  type: 'participantJoined'
  participant: ParticipantInfo
}

export interface ParticipantLeftMessage {
  type: 'participantLeft'
  clientId: string
}

export interface HostChangedMessage {
  type: 'hostChanged'
  hostClientId: string
}

export interface ControlLockChangedMessage {
  type: 'controlLockChanged'
  locked: boolean
}

export interface ReactionBroadcastMessage {
  type: 'reactionBroadcast'
  clientId: string
  displayName: string
  emoji: string
}

export interface ErrorMessage {
  type: 'error'
  code: string
  message: string
}

export type ServerMessage =
  | JoinedMessage
  | StateUpdateMessage
  | ParticipantJoinedMessage
  | ParticipantLeftMessage
  | HostChangedMessage
  | ControlLockChangedMessage
  | ReactionBroadcastMessage
  | ErrorMessage

// ============= Error Codes =============

export const ErrorCodes = {
  ROOM_NOT_FOUND: 'ROOM_NOT_FOUND',
  ROOM_FULL: 'ROOM_FULL',
  INVALID_PASSCODE: 'INVALID_PASSCODE',
  NOT_IN_ROOM: 'NOT_IN_ROOM',
  INVALID_MESSAGE: 'INVALID_MESSAGE',
  NOT_ADMIN: 'NOT_ADMIN',
  CONTROL_LOCKED: 'CONTROL_LOCKED',
  KICKED: 'KICKED',
} as const

export type ErrorCode = (typeof ErrorCodes)[keyof typeof ErrorCodes]

// ============= Validation Helpers =============

export function isValidClientMessage(data: unknown): data is ClientMessage {
  if (typeof data !== 'object' || data === null) return false
  const msg = data as Record<string, unknown>

  if (typeof msg.type !== 'string') return false

  switch (msg.type) {
    case 'join':
      return (
        typeof msg.roomId === 'string' &&
        msg.roomId.length > 0 &&
        typeof msg.displayName === 'string' &&
        (msg.displayName as string).trim().length > 0 &&
        (msg.displayName as string).trim().length <= 50 &&
        (msg.passcode === undefined ||
          msg.passcode === null ||
          typeof msg.passcode === 'string')
      )

    case 'leave':
    case 'requestState':
      return true

    case 'action':
      return isValidAction(msg)

    case 'reaction':
      return typeof msg.emoji === 'string' &&
        (REACTION_EMOJIS as readonly string[]).includes(msg.emoji)

    case 'setControlLock':
      return typeof msg.locked === 'boolean'

    case 'kick':
      return typeof msg.targetClientId === 'string' && msg.targetClientId.length > 0

    default:
      return false
  }
}

function isValidAction(msg: Record<string, unknown>): boolean {
  if (typeof msg.action !== 'string') return false

  switch (msg.action) {
    case 'play':
    case 'pause':
      return typeof msg.time === 'number' && msg.time >= 0
    case 'seek':
      return typeof msg.time === 'number' && msg.time >= 0
    case 'setRate':
      return (
        typeof msg.rate === 'number' &&
        [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2].includes(msg.rate)
      )
    case 'setCaptions':
      return typeof msg.enabled === 'boolean'
    case 'setVideo':
      // YouTube video IDs are 11 characters: alphanumeric, hyphens, and underscores
      return typeof msg.videoId === 'string' && /^[a-zA-Z0-9_-]{11}$/.test(msg.videoId)
    case 'setVideoUrl':
      // Validate URL format - must be http or https, with reasonable length limit
      if (typeof msg.url !== 'string') return false
      if (msg.url.length > 2048) return false // Prevent excessively long URLs
      try {
        const url = new URL(msg.url)
        return url.protocol === 'http:' || url.protocol === 'https:'
      } catch {
        return false
      }
    default:
      return false
  }
}

// ============= Video Type Detection =============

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
