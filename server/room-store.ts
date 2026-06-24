import { Room, RoomState, VideoState } from './types.js'
import { detectVideoType } from '../shared/ws-types.js'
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
    videoUrl: null,
    videoType: null,
    isPlaying: false,
    currentTime: 0,
    playbackRate: 1,
    captionsEnabled: false,
    lastUpdateTs: Date.now(),
  }
}

export interface CreateRoomOptions {
  passcode?: string | null
  initialVideoUrl?: string | null
}

export function createRoom(options: CreateRoomOptions = {}): RoomState {
  const { passcode = null, initialVideoUrl = null } = options
  const roomId = generateRoomId()

  const video = createDefaultVideoState()

  // If initial video URL provided, detect type and set video state
  if (initialVideoUrl) {
    const detection = detectVideoType(initialVideoUrl)
    if (detection.type === 'youtube' && detection.videoId) {
      video.videoId = detection.videoId
      video.videoType = 'youtube'
    } else if (detection.type === 'direct' && detection.videoUrl) {
      video.videoUrl = detection.videoUrl
      video.videoType = 'direct'
    }
    // If invalid, leave video state as default (no video loaded)
  }

  const state: RoomState = {
    roomId,
    passcode,
    hostClientId: null,
    participants: [],
    video,
    controlLocked: false,
    blockedEmails: new Set(),
    blockedClientIds: new Set(),
    expiresAt: null,
    ttlTimer: null,
  }

  rooms.set(roomId, { state })

  // Start TTL for newly created room (empty rooms should also expire)
  startTTL(roomId)

  return state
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
  // Check for truthy passcode (handles null, undefined, and empty string)
  return !!room?.state.passcode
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

export function addParticipant(
  roomId: string,
  clientId: string,
  name: string,
  identity: { email: string | null; isAdmin: boolean } = { email: null, isAdmin: false }
): { success: boolean; reason?: string } {
  const room = rooms.get(roomId)
  if (!room) return { success: false, reason: 'Room not found' }

  // Check if participant already exists (allow rejoin)
  const existing = room.state.participants.find((p) => p.clientId === clientId)
  if (existing) {
    existing.name = name
    existing.email = identity.email
    existing.isAdmin = identity.isAdmin
    existing.lastSeen = Date.now()
    return { success: true }
  }

  // Atomic check: only add if under capacity
  if (room.state.participants.length >= MAX_PARTICIPANTS) {
    return { success: false, reason: 'Room is full (max 5 participants)' }
  }

  room.state.participants.push({
    clientId,
    name,
    email: identity.email,
    isAdmin: identity.isAdmin,
    lastSeen: Date.now(),
  })

  // If this is the first participant, make them the host
  if (room.state.participants.length === 1) {
    room.state.hostClientId = clientId
  }

  // Cancel TTL if we have participants
  cancelTTL(roomId)

  return { success: true }
}

export function removeParticipant(roomId: string, clientId: string): boolean {
  const room = rooms.get(roomId)
  if (!room) return false

  const idx = room.state.participants.findIndex((p) => p.clientId === clientId)
  if (idx === -1) return false

  room.state.participants.splice(idx, 1)

  // If we removed the host, promote another participant
  if (room.state.hostClientId === clientId) {
    if (room.state.participants.length > 0) {
      room.state.hostClientId = room.state.participants[0].clientId
    } else {
      room.state.hostClientId = null
    }
  }

  // If no participants left, start TTL
  if (room.state.participants.length === 0) {
    startTTL(roomId)
  }

  return true
}

export function getHostId(roomId: string): string | null {
  const room = rooms.get(roomId)
  if (!room) return null
  return room.state.hostClientId
}

export function updateVideoState(
  roomId: string,
  updates: Partial<Omit<VideoState, 'lastUpdateTs'>>
): boolean {
  const room = rooms.get(roomId)
  if (!room) return false

  Object.assign(room.state.video, updates, { lastUpdateTs: Date.now() })
  return true
}

export function getVideoState(roomId: string) {
  const room = rooms.get(roomId)
  return room?.state.video
}

export function getParticipants(roomId: string) {
  const room = rooms.get(roomId)
  return room?.state.participants || []
}

export function isHost(roomId: string, clientId: string): boolean {
  const room = rooms.get(roomId)
  return room?.state.hostClientId === clientId
}

export function isControlLocked(roomId: string): boolean {
  const room = rooms.get(roomId)
  return room?.state.controlLocked ?? false
}

export function setControlLock(roomId: string, locked: boolean): boolean {
  const room = rooms.get(roomId)
  if (!room) return false
  room.state.controlLocked = locked
  return true
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/**
 * Blocks a participant from rejoining: by email when authenticated, otherwise
 * best-effort by clientId (a reconnect yields a new id, so this is weak for guests).
 */
export function blockParticipant(roomId: string, clientId: string, email: string | null): void {
  const room = rooms.get(roomId)
  if (!room) return
  if (email) {
    room.state.blockedEmails.add(normalizeEmail(email))
  } else {
    room.state.blockedClientIds.add(clientId)
  }
}

export function isBlocked(roomId: string, clientId: string, email: string | null): boolean {
  const room = rooms.get(roomId)
  if (!room) return false
  if (email && room.state.blockedEmails.has(normalizeEmail(email))) return true
  return room.state.blockedClientIds.has(clientId)
}

export function getParticipant(roomId: string, clientId: string) {
  const room = rooms.get(roomId)
  return room?.state.participants.find((p) => p.clientId === clientId)
}
