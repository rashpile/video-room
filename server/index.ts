import express from 'express'
import { createServer } from 'http'
import { WebSocketServer, WebSocket } from 'ws'
import cors from 'cors'
import {
  createRoom,
  getRoomState,
  canJoinRoom,
  hasPasscode,
  validatePasscode,
} from './room-store.js'

const app = express()
const server = createServer(app)

app.use(cors())
app.use(express.json())

const wss = new WebSocketServer({ server, path: '/ws' })

wss.on('connection', (ws: WebSocket) => {
  console.log('Client connected')

  ws.on('message', (data: Buffer) => {
    try {
      const message = JSON.parse(data.toString())
      console.log('Received:', message)
    } catch {
      console.error('Invalid message received')
    }
  })

  ws.on('close', () => {
    console.log('Client disconnected')
  })
})

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

// Create a new room
app.post('/api/rooms', (req, res) => {
  const { passcode } = req.body as { passcode?: string }

  const roomState = createRoom(passcode || null)

  res.status(201).json({
    roomId: roomState.roomId,
    hasPasscode: !!roomState.passcode,
  })
})

// Get room info (for join flow)
app.get('/api/rooms/:roomId', (req, res) => {
  const { roomId } = req.params

  const roomState = getRoomState(roomId)
  if (!roomState) {
    res.status(404).json({ error: 'Room not found or expired' })
    return
  }

  const joinCheck = canJoinRoom(roomId)
  if (!joinCheck.allowed) {
    res.status(403).json({ error: joinCheck.reason })
    return
  }

  res.json({
    roomId: roomState.roomId,
    hasPasscode: hasPasscode(roomId),
    participantCount: roomState.participants.length,
  })
})

// Validate passcode for a room
app.post('/api/rooms/:roomId/validate-passcode', (req, res) => {
  const { roomId } = req.params
  const { passcode } = req.body as { passcode?: string }

  const roomState = getRoomState(roomId)
  if (!roomState) {
    res.status(404).json({ error: 'Room not found or expired' })
    return
  }

  const joinCheck = canJoinRoom(roomId)
  if (!joinCheck.allowed) {
    res.status(403).json({ error: joinCheck.reason })
    return
  }

  if (!validatePasscode(roomId, passcode || null)) {
    res.status(401).json({ error: 'Invalid passcode' })
    return
  }

  res.json({ valid: true })
})

const PORT = process.env.PORT || 3001

server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
