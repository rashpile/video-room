import type { VideoType } from '../shared/ws-types'

export interface Participant {
  clientId: string
  name: string
  email: string | null
  isAdmin: boolean
  lastSeen: number
}

export type { VideoType }

export interface VideoState {
  videoId: string | null
  videoUrl: string | null
  videoType: VideoType
  isPlaying: boolean
  currentTime: number
  playbackRate: number
  captionsEnabled: boolean
  lastUpdateTs: number
}

export interface RoomState {
  roomId: string
  passcode: string | null
  hostClientId: string | null
  participants: Participant[]
  video: VideoState
  controlLocked: boolean
  blockedEmails: Set<string>
  blockedClientIds: Set<string>
  expiresAt: number | null
  ttlTimer: ReturnType<typeof setTimeout> | null
}

export interface Room {
  state: RoomState
}
