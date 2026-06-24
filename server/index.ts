import express from 'express'
import { createServer } from 'http'
import { WebSocketServer, WebSocket } from 'ws'
import cors from 'cors'
import path from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
import {
  createRoom,
  getRoomState,
  canJoinRoom,
  hasPasscode,
  validatePasscode,
} from './room-store.js'
import { detectVideoType } from '../shared/ws-types.js'
import {
  handleConnection,
  handleMessage,
  handleClose,
  resolveIdentity,
} from './ws-handler.js'
import { loadConfig } from './config.js'

loadConfig()

const app = express()
const server = createServer(app)

// CORS: Allow local development origins and configured hosts
const allowedHosts = (process.env.ALLOWED_HOSTS || '').split(',').map(h => h.trim()).filter(Boolean)

app.use(cors({
  origin: (origin, callback) => {
    // Allow requests with no origin (same-origin, curl, etc.)
    if (!origin) {
      callback(null, true)
      return
    }
    // Allow localhost, local network IPs, and configured hosts
    const url = new URL(origin)
    const isLocalhost = url.hostname === 'localhost' || url.hostname === '127.0.0.1'
    const isLocalNetwork = /^(192\.168\.|10\.|172\.(1[6-9]|2[0-9]|3[01])\.)/.test(url.hostname)
    const isAllowedHost = allowedHosts.includes(url.hostname)
    if (isLocalhost || isLocalNetwork || isAllowedHost) {
      callback(null, true)
    } else {
      callback(new Error('Not allowed by CORS'))
    }
  }
}))
app.use(express.json())

const wss = new WebSocketServer({ server, path: '/ws' })

wss.on('connection', (ws: WebSocket, request) => {
  handleConnection(ws, request)

  ws.on('message', (data: Buffer) => {
    handleMessage(ws, data)
  })

  ws.on('close', () => {
    handleClose(ws)
  })

  ws.on('error', (err: Error) => {
    console.error('WebSocket error:', err.message)
    handleClose(ws)
  })
})

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' })
})

// Report the caller's proxy-derived identity and admin status (for client UX)
app.get('/api/me', (req, res) => {
  const { email, username, isAdmin } = resolveIdentity(req.headers)
  res.json({
    authenticated: !!username,
    email,
    username,
    isAdmin,
  })
})

// Create a new room
app.post('/api/rooms', (req, res) => {
  const { passcode, videoUrl } = req.body as { passcode?: string; videoUrl?: string }

  // Validate passcode if provided
  if (passcode !== undefined && (typeof passcode !== 'string' || passcode.length > 128)) {
    res.status(400).json({ error: 'Invalid passcode' })
    return
  }

  // Validate videoUrl if provided
  if (videoUrl !== undefined && (typeof videoUrl !== 'string' || videoUrl.length > 2048)) {
    res.status(400).json({ error: 'Invalid video URL' })
    return
  }

  // Pre-validate video URL format before creating room to avoid orphaned rooms
  if (videoUrl) {
    const detection = detectVideoType(videoUrl)
    if (detection.type === 'invalid') {
      res.status(400).json({ error: 'Invalid video URL format' })
      return
    }
  }

  const roomState = createRoom({
    passcode: passcode || null,
    initialVideoUrl: videoUrl || null,
  })

  // Check if video was actually loaded when videoUrl was provided
  const videoLoaded = videoUrl
    ? roomState.video.videoId !== null || roomState.video.videoUrl !== null
    : null

  res.status(201).json({
    roomId: roomState.roomId,
    hasPasscode: !!roomState.passcode,
    videoLoaded,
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

// YouTube search endpoint (only works if YOUTUBE_API_KEY is set)
app.get('/api/youtube/search', async (req, res) => {
  const apiKey = process.env.YOUTUBE_API_KEY
  if (!apiKey) {
    res.status(501).json({ error: 'YouTube search is not configured' })
    return
  }

  const query = req.query.q as string
  if (!query || typeof query !== 'string' || query.trim().length === 0) {
    res.status(400).json({ error: 'Search query is required' })
    return
  }

  try {
    const searchParams = new URLSearchParams({
      part: 'snippet',
      type: 'video',
      maxResults: '10',
      q: query.trim(),
      key: apiKey,
      videoEmbeddable: 'true',
    })

    const response = await fetch(
      `https://www.googleapis.com/youtube/v3/search?${searchParams}`
    )

    if (!response.ok) {
      let errorDetails = 'Unknown error'
      try {
        const errorJson = await response.json()
        errorDetails = errorJson?.error?.message || JSON.stringify(errorJson)
      } catch {
        errorDetails = await response.text().catch(() => 'Failed to read error response')
      }
      console.error('YouTube API error:', errorDetails)
      res.status(response.status).json({ error: 'YouTube search failed' })
      return
    }

    const data = await response.json() as {
      items: Array<{
        id: { videoId: string }
        snippet: {
          title: string
          description: string
          channelTitle: string
          thumbnails: {
            default?: { url: string }
            medium?: { url: string }
          }
        }
      }>
    }

    const results = data.items.map((item) => ({
      videoId: item.id.videoId,
      title: item.snippet.title,
      channelTitle: item.snippet.channelTitle,
      thumbnail: item.snippet.thumbnails.medium?.url || item.snippet.thumbnails.default?.url || '',
    }))

    res.json({ results })
  } catch (error) {
    console.error('YouTube search error:', error)
    res.status(500).json({ error: 'Failed to search YouTube' })
  }
})

// Check if YouTube search is enabled
app.get('/api/youtube/status', (_req, res) => {
  const enabled = !!process.env.YOUTUBE_API_KEY
  res.json({ enabled })
})

// Subtitle proxy configuration
const SUBTITLE_URL = process.env.SUBTITLE_URL
const PAKO_SERVICES_KEY = process.env.PAKO_SERVICES_KEY

// In-memory cache for subtitle requests: key = "${videoId}-${lang}", value = VTT content (null = no subtitles exist)
const subtitleCache = new Map<string, string | null>()
const MAX_SUBTITLE_CACHE_SIZE = 100

// Proxy subtitle requests to external API
app.get('/api/subtitles', async (req, res) => {
  // Check if subtitle service is configured
  if (!SUBTITLE_URL || !PAKO_SERVICES_KEY) {
    res.status(501).json({ error: 'Subtitle service is not configured' })
    return
  }

  const videoId = req.query.videoId as string
  const lang = req.query.lang as string

  // Validate required parameters
  if (!videoId || typeof videoId !== 'string' || videoId.trim().length === 0) {
    res.status(400).json({ error: 'videoId query parameter is required' })
    return
  }

  if (!lang || typeof lang !== 'string' || lang.trim().length === 0) {
    res.status(400).json({ error: 'lang query parameter is required' })
    return
  }

  // Validate lang against allowed values
  const allowedLangs = ['en', 'ru', 'ro', 'uk', 'de']
  if (!allowedLangs.includes(lang)) {
    res.status(400).json({ error: 'Invalid language code. Supported: en, ru, ro, uk, de' })
    return
  }

  // Check cache first
  const cacheKey = `${videoId}-${lang}`
  const cachedContent = subtitleCache.get(cacheKey)
  if (cachedContent !== undefined) {
    // null indicates cached 404 (no subtitles exist)
    if (cachedContent === null) {
      res.status(404).json({ error: 'No subtitles found for this video and language' })
      return
    }
    res.setHeader('Content-Type', 'text/vtt')
    res.send(cachedContent)
    return
  }

  try {
    // Build YouTube URL from video ID
    const url = `https://www.youtube.com/watch?v=${videoId}`

    const response = await fetch(`${SUBTITLE_URL}/v1/subtitles`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-API-KEY': PAKO_SERVICES_KEY,
      },
      body: JSON.stringify({
        url,
        timeout: 60,
        format: 'vtt',
        languages: [lang],
      }),
    })

    if (!response.ok) {
      console.error('Subtitle API error:', response.status, response.statusText)
      res.status(502).json({ error: 'Subtitle service error' })
      return
    }

    const data = await response.json() as {
      status: string
      subtitles: Array<{
        language: string
        format: string
        content: string
      }> | null
    }

    // Check if subtitles were found
    if (data.status !== 'success' || !data.subtitles || data.subtitles.length === 0) {
      // Cache negative result to avoid repeated calls for non-existent subtitles
      if (subtitleCache.size >= MAX_SUBTITLE_CACHE_SIZE) {
        const firstKey = subtitleCache.keys().next().value
        if (firstKey) subtitleCache.delete(firstKey)
      }
      subtitleCache.set(cacheKey, null)
      res.status(404).json({ error: 'No subtitles found for this video and language' })
      return
    }

    // Find subtitle matching requested language (e.g., "en" matches "en-US")
    const subtitle = data.subtitles.find(s => s.language.startsWith(lang))
    const vttContent = subtitle?.content

    if (!vttContent) {
      // Subtitles exist but not for requested language
      if (subtitleCache.size >= MAX_SUBTITLE_CACHE_SIZE) {
        const firstKey = subtitleCache.keys().next().value
        if (firstKey) subtitleCache.delete(firstKey)
      }
      subtitleCache.set(cacheKey, null)
      res.status(404).json({ error: 'No subtitles found for this video and language' })
      return
    }

    // Cache the successful response with LRU eviction
    if (subtitleCache.size >= MAX_SUBTITLE_CACHE_SIZE) {
      // Delete the oldest entry (first key in Map iteration order)
      const firstKey = subtitleCache.keys().next().value
      if (firstKey) subtitleCache.delete(firstKey)
    }
    subtitleCache.set(cacheKey, vttContent)

    res.setHeader('Content-Type', 'text/vtt')
    res.send(vttContent)
  } catch (error) {
    console.error('Subtitle fetch error:', error)
    res.status(502).json({ error: 'Failed to fetch subtitles' })
  }
})

// Check if subtitle service is enabled
app.get('/api/subtitles/status', (_req, res) => {
  const enabled = !!(SUBTITLE_URL && PAKO_SERVICES_KEY)
  res.json({ enabled })
})

// Serve static files in production
if (process.env.NODE_ENV === 'production') {
  const distPath = path.join(__dirname, '..', 'dist')

  // Serve static assets
  app.use(express.static(distPath))

  // SPA fallback - serve index.html for all non-API routes
  // Express 5 requires named parameters for wildcards
  app.get('/{*path}', (_req, res) => {
    res.sendFile(path.join(distPath, 'index.html'))
  })
}

const PORT = process.env.PORT || 3001
const HOST = process.env.HOST || '0.0.0.0'

server.listen(Number(PORT), HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`)
  console.log(`YouTube search: ${process.env.YOUTUBE_API_KEY ? 'enabled' : 'disabled (set YOUTUBE_API_KEY to enable)'}`)
})
