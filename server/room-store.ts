import { Room, RoomState, VideoState } from './types.js'
import crypto from 'crypto'

const rooms = new Map<string, Room>()

const TTL_MS = 15 * 60 * 1000 // 15 minutes
const MAX_PARTICIPANTS = 5

function generateRoomId(): string {
  return crypto.randomBytes(6).toString('base64url')
}

function createDefaultVideoState(): VideoState {
  return {
    videoId: null,
    isPlaying: false,
    currentTime: 0,
    playbackRate: 1,
    volume: 100,
    muted: false,
    captionsEnabled: false,
    lastUpdateTs: Date.now(),
  }
}

export function createRoom(passcode: string | null = null): RoomState {
  const roomId = generateRoomId()

  const state: RoomState = {
    roomId,
    passcode,
    hostClientId: null,
    participants: [],
    video: createDefaultVideoState(),
    expiresAt: null,
    ttlTimer: null,
  }

  rooms.set(roomId, { state })

  return state
}

export function getRoom(roomId: string): Room | undefined {
  return rooms.get(roomId)
}

export function getRoomState(roomId: string): RoomState | undefined {
  return rooms.get(roomId)?.state
}

export function deleteRoom(roomId: string): boolean {
  const room = rooms.get(roomId)
  if (room?.state.ttlTimer) {
    clearTimeout(room.state.ttlTimer)
  }
  return rooms.delete(roomId)
}

export function canJoinRoom(roomId: string): { allowed: boolean; reason?: string } {
  const room = rooms.get(roomId)

  if (!room) {
    return { allowed: false, reason: 'Room not found or expired' }
  }

  if (room.state.participants.length >= MAX_PARTICIPANTS) {
    return { allowed: false, reason: 'Room is full (max 5 participants)' }
  }

  return { allowed: true }
}

export function validatePasscode(roomId: string, passcode: string | null): boolean {
  const room = rooms.get(roomId)
  if (!room) return false

  // If room has no passcode, any passcode (including null) is valid
  if (!room.state.passcode) return true

  // If room has a passcode, the provided one must match
  return room.state.passcode === passcode
}

export function hasPasscode(roomId: string): boolean {
  const room = rooms.get(roomId)
  return room?.state.passcode !== null && room?.state.passcode !== undefined
}

export function startTTL(roomId: string): void {
  const room = rooms.get(roomId)
  if (!room) return

  // Clear any existing timer
  if (room.state.ttlTimer) {
    clearTimeout(room.state.ttlTimer)
  }

  room.state.expiresAt = Date.now() + TTL_MS
  room.state.ttlTimer = setTimeout(() => {
    console.log(`Room ${roomId} expired after TTL`)
    deleteRoom(roomId)
  }, TTL_MS)
}

export function cancelTTL(roomId: string): void {
  const room = rooms.get(roomId)
  if (!room) return

  if (room.state.ttlTimer) {
    clearTimeout(room.state.ttlTimer)
    room.state.ttlTimer = null
  }
  room.state.expiresAt = null
}

export function getMaxParticipants(): number {
  return MAX_PARTICIPANTS
}

export function getTTLMs(): number {
  return TTL_MS
}
