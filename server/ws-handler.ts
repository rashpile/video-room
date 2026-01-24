import { WebSocket } from 'ws'
import crypto from 'crypto'
import {
  ClientMessage,
  ServerMessage,
  JoinMessage,
  ActionMessage,
  ReactionMessage,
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
} from './room-store.js'

// Track connected clients and their room associations
interface ClientState {
  ws: WebSocket
  clientId: string
  roomId: string | null
  displayName: string | null
}

const clients = new Map<WebSocket, ClientState>()
const roomClients = new Map<string, Set<WebSocket>>()

function generateClientId(): string {
  return crypto.randomBytes(8).toString('hex')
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
    isHost: p.clientId === hostId,
  }))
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
      volume: 100,
      muted: false,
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
    volume: video.volume,
    muted: video.muted,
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

  // Leave current room if in one
  if (state.roomId) {
    leaveRoom(ws)
  }

  // Add participant to room (atomic capacity check)
  const result = addParticipant(roomId, state.clientId, displayName)
  if (!result.success) {
    sendError(ws, ErrorCodes.ROOM_FULL, result.reason || 'Failed to join room')
    return
  }

  // Update client state
  state.roomId = roomId
  state.displayName = displayName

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
  })

  // Broadcast participant joined to others
  broadcastToRoom(
    roomId,
    {
      type: 'participantJoined',
      participant: {
        clientId: state.clientId,
        name: displayName,
        isHost: isHost(roomId, state.clientId),
      },
    },
    ws
  )

  console.log(`Client ${state.clientId} joined room ${roomId} as "${displayName}"`)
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
    case 'setVolume':
      updateVideoState(roomId, { volume: msg.volume })
      break
    case 'setMute':
      updateVideoState(roomId, { muted: msg.muted })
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

function handleRequestState(ws: WebSocket): void {
  const state = clients.get(ws)
  if (!state || !state.roomId) {
    sendError(ws, ErrorCodes.NOT_IN_ROOM, 'Not in a room')
    return
  }

  const video = getVideoStateInfo(state.roomId)
  send(ws, { type: 'stateUpdate', video })
}

export function handleConnection(ws: WebSocket): void {
  const clientId = generateClientId()

  clients.set(ws, {
    ws,
    clientId,
    roomId: null,
    displayName: null,
  })

  console.log(`Client ${clientId} connected`)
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
