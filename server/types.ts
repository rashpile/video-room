import type { VideoType } from '../shared/ws-types'

export interface Participant {
  clientId: string
  name: string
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
  volume: number
  muted: boolean
  captionsEnabled: boolean
  lastUpdateTs: number
}

export interface RoomState {
  roomId: string
  passcode: string | null
  hostClientId: string | null
  participants: Participant[]
  video: VideoState
  expiresAt: number | null
  ttlTimer: ReturnType<typeof setTimeout> | null
}

export interface Room {
  state: RoomState
}
