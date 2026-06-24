import { WebSocket } from 'ws'
import type { IncomingMessage } from 'http'
import crypto from 'crypto'
import {
  ClientMessage,
  ServerMessage,
  JoinMessage,
  ActionMessage,
  ReactionMessage,
  SetControlLockMessage,
  KickMessage,
  ErrorCodes,
  isValidClientMessage,
  ParticipantInfo,
  VideoStateInfo,
} from '../shared/ws-types.js'
import {
  getRoomState,
  validatePasscode,
  addParticipant,
  removeParticipant,
  getHostId,
  updateVideoState,
  getVideoState,
  getParticipants,
  isHost,
  isControlLocked,
  setControlLock,
  blockParticipant,
  isBlocked,
  getParticipant,
} from './room-store.js'
import { isAdminEmail } from './config.js'

// Track connected clients and their room associations
interface ClientState {
  ws: WebSocket
  clientId: string
  roomId: string | null
  displayName: string | null
  // Identity derived from proxy headers / dev env at connect time
  email: string | null
  username: string | null
  isAdmin: boolean
}

const clients = new Map<WebSocket, ClientState>()
const roomClients = new Map<string, Set<WebSocket>>()

function generateClientId(): string {
  return crypto.randomBytes(8).toString('hex')
}

function firstHeader(value: string | string[] | undefined): string | null {
  if (Array.isArray(value)) return value[0] ?? null
  return value ?? null
}

/**
 * Resolves identity from proxy-injected headers, falling back to dev env vars.
 * Returns null fields for anonymous guests.
 */
export function resolveIdentity(headers: IncomingMessage['headers']): {
  email: string | null
  username: string | null
  isAdmin: boolean
} {
  const email =
    firstHeader(headers['x-user-email'])?.trim() ||
    process.env.DEV_USER_EMAIL?.trim() ||
    null
  const username =
    firstHeader(headers['x-user-username'])?.trim() ||
    process.env.DEV_USER_USERNAME?.trim() ||
    null
  return { email, username, isAdmin: isAdminEmail(email) }
}

function send(ws: WebSocket, message: ServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(message))
  }
}

function sendError(ws: WebSocket, code: string, message: string): void {
  send(ws, { type: 'error', code, message })
}

function broadcastToRoom(
  roomId: string,
  message: ServerMessage,
  exclude?: WebSocket
): void {
  const sockets = roomClients.get(roomId)
  if (!sockets) return

  for (const ws of sockets) {
    if (ws !== exclude && ws.readyState === WebSocket.OPEN) {
      send(ws, message)
    }
  }
}

function getParticipantInfoList(roomId: string): ParticipantInfo[] {
  const participants = getParticipants(roomId)
  const roomState = getRoomState(roomId)
  const hostId = roomState?.hostClientId

  return participants.map((p) => ({
    clientId: p.clientId,
    name: p.name,
    email: p.email,
    isHost: p.clientId === hostId,
    isAdmin: p.isAdmin,
  }))
}

function findSocketByClientId(roomId: string, clientId: string): WebSocket | null {
  const sockets = roomClients.get(roomId)
  if (!sockets) return null
  for (const ws of sockets) {
    if (clients.get(ws)?.clientId === clientId) return ws
  }
  return null
}

function getVideoStateInfo(roomId: string): VideoStateInfo {
  const video = getVideoState(roomId)
  if (!video) {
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
  return {
    videoId: video.videoId,
    videoUrl: video.videoUrl,
    videoType: video.videoType,
    isPlaying: video.isPlaying,
    currentTime: video.currentTime,
    playbackRate: video.playbackRate,
    captionsEnabled: video.captionsEnabled,
    lastUpdateTs: video.lastUpdateTs,
  }
}

function handleJoin(ws: WebSocket, msg: JoinMessage): void {
  const state = clients.get(ws)
  if (!state) return

  const { roomId, displayName, passcode } = msg

  // Check if room exists
  const roomState = getRoomState(roomId)
  if (!roomState) {
    sendError(ws, ErrorCodes.ROOM_NOT_FOUND, 'Room not found or expired')
    return
  }

  // Validate passcode if required
  if (!validatePasscode(roomId, passcode || null)) {
    sendError(ws, ErrorCodes.INVALID_PASSCODE, 'Invalid passcode')
    return
  }

  // Reject users who were kicked from this room
  if (isBlocked(roomId, state.clientId, state.email)) {
    sendError(ws, ErrorCodes.KICKED, 'You have been removed from this room')
    return
  }

  // Authenticated users use their proxy-provided username; guests use the typed name
  const effectiveName = state.username || displayName

  // Leave current room if in one
  if (state.roomId) {
    leaveRoom(ws)
  }

  // Add participant to room (atomic capacity check)
  const result = addParticipant(roomId, state.clientId, effectiveName, {
    email: state.email,
    isAdmin: state.isAdmin,
  })
  if (!result.success) {
    sendError(ws, ErrorCodes.ROOM_FULL, result.reason || 'Failed to join room')
    return
  }

  // Update client state
  state.roomId = roomId
  state.displayName = effectiveName

  // Add to room clients
  if (!roomClients.has(roomId)) {
    roomClients.set(roomId, new Set())
  }
  roomClients.get(roomId)!.add(ws)

  // Send joined message to the client
  const participants = getParticipantInfoList(roomId)
  const video = getVideoStateInfo(roomId)

  send(ws, {
    type: 'joined',
    clientId: state.clientId,
    roomId,
    participants,
    video,
    isHost: isHost(roomId, state.clientId),
    isAdmin: state.isAdmin,
    controlLocked: isControlLocked(roomId),
  })

  // Broadcast participant joined to others
  broadcastToRoom(
    roomId,
    {
      type: 'participantJoined',
      participant: {
        clientId: state.clientId,
        name: effectiveName,
        email: state.email,
        isHost: isHost(roomId, state.clientId),
        isAdmin: state.isAdmin,
      },
    },
    ws
  )

  console.log(`Client ${state.clientId} joined room ${roomId} as "${effectiveName}"${state.isAdmin ? ' (admin)' : ''}`)
}

function leaveRoom(ws: WebSocket): void {
  const state = clients.get(ws)
  if (!state || !state.roomId) return

  const { roomId, clientId } = state
  const wasHost = isHost(roomId, clientId)

  // Remove from room
  removeParticipant(roomId, clientId)

  // Remove from room clients
  const sockets = roomClients.get(roomId)
  if (sockets) {
    sockets.delete(ws)
    if (sockets.size === 0) {
      roomClients.delete(roomId)
    }
  }

  // Broadcast participant left
  broadcastToRoom(roomId, {
    type: 'participantLeft',
    clientId,
  })

  // If was host, notify about new host
  if (wasHost) {
    const newHostId = getHostId(roomId)
    if (newHostId) {
      broadcastToRoom(roomId, {
        type: 'hostChanged',
        hostClientId: newHostId,
      })
    }
  }

  console.log(`Client ${clientId} left room ${roomId}`)

  state.roomId = null
  state.displayName = null
}

function handleAction(ws: WebSocket, msg: ActionMessage): void {
  const state = clients.get(ws)
  if (!state || !state.roomId) {
    sendError(ws, ErrorCodes.NOT_IN_ROOM, 'Not in a room')
    return
  }

  const { roomId } = state
  const { action } = msg

  // Enforce playback lock: when locked, only admins may control playback/video
  if (isControlLocked(roomId) && !state.isAdmin) {
    sendError(ws, ErrorCodes.CONTROL_LOCKED, 'Playback is locked by an admin')
    return
  }

  // Update video state based on action (last-write-wins)
  switch (action) {
    case 'play':
      updateVideoState(roomId, { isPlaying: true, currentTime: msg.time })
      break
    case 'pause':
      updateVideoState(roomId, { isPlaying: false, currentTime: msg.time })
      break
    case 'seek':
      updateVideoState(roomId, { currentTime: msg.time })
      break
    case 'setRate':
      updateVideoState(roomId, { playbackRate: msg.rate })
      break
    case 'setCaptions':
      updateVideoState(roomId, { captionsEnabled: msg.enabled })
      break
    case 'setVideo':
      // Clear direct URL when setting YouTube video (mutual exclusion)
      updateVideoState(roomId, {
        videoId: msg.videoId,
        videoUrl: null,
        videoType: 'youtube',
        isPlaying: false,
        currentTime: 0,
      })
      break
    case 'setVideoUrl':
      // Clear YouTube video when setting direct URL (mutual exclusion)
      updateVideoState(roomId, {
        videoId: null,
        videoUrl: msg.url,
        videoType: 'direct',
        isPlaying: false,
        currentTime: 0,
      })
      break
  }

  // Broadcast state update to all clients in the room
  const video = getVideoStateInfo(roomId)
  broadcastToRoom(roomId, { type: 'stateUpdate', video })

  console.log(`Action ${action} from ${state.clientId} in room ${roomId}`)
}

function handleReaction(ws: WebSocket, msg: ReactionMessage): void {
  const state = clients.get(ws)
  if (!state || !state.roomId) {
    sendError(ws, ErrorCodes.NOT_IN_ROOM, 'Not in a room')
    return
  }

  // Broadcast reaction to all clients in the room
  broadcastToRoom(state.roomId, {
    type: 'reactionBroadcast',
    clientId: state.clientId,
    displayName: state.displayName || 'Unknown',
    emoji: msg.emoji,
  })
}

function handleSetControlLock(ws: WebSocket, msg: SetControlLockMessage): void {
  const state = clients.get(ws)
  if (!state || !state.roomId) {
    sendError(ws, ErrorCodes.NOT_IN_ROOM, 'Not in a room')
    return
  }

  if (!state.isAdmin) {
    sendError(ws, ErrorCodes.NOT_ADMIN, 'Only admins can lock playback control')
    return
  }

  setControlLock(state.roomId, msg.locked)
  broadcastToRoom(state.roomId, { type: 'controlLockChanged', locked: msg.locked })
  console.log(`Admin ${state.clientId} set control lock to ${msg.locked} in room ${state.roomId}`)
}

function handleKick(ws: WebSocket, msg: KickMessage): void {
  const state = clients.get(ws)
  if (!state || !state.roomId) {
    sendError(ws, ErrorCodes.NOT_IN_ROOM, 'Not in a room')
    return
  }

  if (!state.isAdmin) {
    sendError(ws, ErrorCodes.NOT_ADMIN, 'Only admins can kick users')
    return
  }

  // Can't kick yourself
  if (msg.targetClientId === state.clientId) return

  const { roomId } = state
  const target = getParticipant(roomId, msg.targetClientId)
  if (!target) return

  // Block rejoin for the room's lifetime (by email, or clientId for guests)
  blockParticipant(roomId, target.clientId, target.email)

  const targetWs = findSocketByClientId(roomId, msg.targetClientId)

  // Remove from room and notify others
  removeParticipant(roomId, msg.targetClientId)
  const sockets = roomClients.get(roomId)
  if (sockets && targetWs) {
    sockets.delete(targetWs)
    if (sockets.size === 0) roomClients.delete(roomId)
  }
  broadcastToRoom(roomId, { type: 'participantLeft', clientId: msg.targetClientId })

  // Notify and disconnect the kicked client
  if (targetWs) {
    const targetState = clients.get(targetWs)
    if (targetState) {
      targetState.roomId = null
      targetState.displayName = null
    }
    sendError(targetWs, ErrorCodes.KICKED, 'You have been removed from this room')
    targetWs.close()
  }

  console.log(`Admin ${state.clientId} kicked ${msg.targetClientId} from room ${roomId}`)
}

function handleRequestState(ws: WebSocket): void {
  const state = clients.get(ws)
  if (!state || !state.roomId) {
    sendError(ws, ErrorCodes.NOT_IN_ROOM, 'Not in a room')
    return
  }

  const video = getVideoStateInfo(state.roomId)
  send(ws, { type: 'stateUpdate', video })
}

export function handleConnection(ws: WebSocket, request: IncomingMessage): void {
  const clientId = generateClientId()
  const { email, username, isAdmin } = resolveIdentity(request.headers)

  clients.set(ws, {
    ws,
    clientId,
    roomId: null,
    displayName: null,
    email,
    username,
    isAdmin,
  })

  console.log(`Client ${clientId} connected${email ? ` as ${email}${isAdmin ? ' (admin)' : ''}` : ''}`)
}

export function handleMessage(ws: WebSocket, data: Buffer): void {
  let parsed: unknown
  try {
    parsed = JSON.parse(data.toString())
  } catch {
    sendError(ws, ErrorCodes.INVALID_MESSAGE, 'Invalid JSON')
    return
  }

  if (!isValidClientMessage(parsed)) {
    sendError(ws, ErrorCodes.INVALID_MESSAGE, 'Invalid message format')
    return
  }

  const msg = parsed as ClientMessage

  switch (msg.type) {
    case 'join':
      handleJoin(ws, msg)
      break
    case 'leave':
      leaveRoom(ws)
      break
    case 'requestState':
      handleRequestState(ws)
      break
    case 'action':
      handleAction(ws, msg)
      break
    case 'reaction':
      handleReaction(ws, msg)
      break
    case 'setControlLock':
      handleSetControlLock(ws, msg)
      break
    case 'kick':
      handleKick(ws, msg)
      break
  }
}

export function handleClose(ws: WebSocket): void {
  const state = clients.get(ws)
  if (state) {
    if (state.roomId) {
      leaveRoom(ws)
    }
    console.log(`Client ${state.clientId} disconnected`)
    clients.delete(ws)
  }
}
