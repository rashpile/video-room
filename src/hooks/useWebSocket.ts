import { useRef, useCallback, useEffect, useState } from 'react'
import type {
  ClientMessage,
  ServerMessage,
  VideoStateInfo,
  ParticipantInfo,
} from '../../shared/ws-types'

const WS_URL = `${window.location.protocol === 'https:' ? 'wss:' : 'ws:'}//${window.location.host}/ws`
const MAX_RETRIES = 5
const RETRY_DELAY = 1000

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'reconnecting' | 'error'

interface RoomState {
  clientId: string | null
  roomId: string | null
  isHost: boolean
  isAdmin: boolean
  controlLocked: boolean
  participants: ParticipantInfo[]
  video: VideoStateInfo | null
}

interface WsError {
  code: string | null
  message: string
}

interface UseWebSocketReturn {
  status: ConnectionStatus
  roomState: RoomState
  error: WsError | null
  retryCount: number
  join: (roomId: string, displayName: string, passcode?: string) => void
  leave: () => void
  sendAction: (action: ClientMessage) => void
  sendReaction: (emoji: string) => void
  setControlLock: (locked: boolean) => void
  kick: (targetClientId: string) => void
  requestState: () => void
  retry: () => void
}

export function useWebSocket(
  onReaction?: (clientId: string, displayName: string, emoji: string) => void
): UseWebSocketReturn {
  const wsRef = useRef<WebSocket | null>(null)
  const retriesRef = useRef(0)
  const wasInRoomRef = useRef(false)
  const pendingJoinRef = useRef<{
    roomId: string
    displayName: string
    passcode?: string
  } | null>(null)

  const [status, setStatus] = useState<ConnectionStatus>('disconnected')
  const [error, setError] = useState<WsError | null>(null)
  const [retryCount, setRetryCount] = useState(0)
  const [roomState, setRoomState] = useState<RoomState>({
    clientId: null,
    roomId: null,
    isHost: false,
    isAdmin: false,
    controlLocked: false,
    participants: [],
    video: null,
  })

  const send = useCallback((message: ClientMessage) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(message))
    }
  }, [])

  const handleMessage = useCallback(
    (event: MessageEvent) => {
      try {
        const msg = JSON.parse(event.data) as ServerMessage

        switch (msg.type) {
          case 'joined':
            setRoomState({
              clientId: msg.clientId,
              roomId: msg.roomId,
              isHost: msg.isHost,
              isAdmin: msg.isAdmin,
              controlLocked: msg.controlLocked,
              participants: msg.participants,
              video: msg.video,
            })
            setError(null)
            break

          case 'stateUpdate':
            setRoomState((prev) => ({
              ...prev,
              video: msg.video,
            }))
            break

          case 'participantJoined':
            setRoomState((prev) => {
              // Check if participant already exists to prevent duplicates on reconnect
              const exists = prev.participants.some(
                (p) => p.clientId === msg.participant.clientId
              )
              if (exists) return prev
              return {
                ...prev,
                participants: [...prev.participants, msg.participant],
              }
            })
            break

          case 'participantLeft':
            setRoomState((prev) => ({
              ...prev,
              participants: prev.participants.filter(
                (p) => p.clientId !== msg.clientId
              ),
            }))
            break

          case 'hostChanged':
            setRoomState((prev) => ({
              ...prev,
              isHost: prev.clientId === msg.hostClientId,
              participants: prev.participants.map((p) => ({
                ...p,
                isHost: p.clientId === msg.hostClientId,
              })),
            }))
            break

          case 'controlLockChanged':
            setRoomState((prev) => ({
              ...prev,
              controlLocked: msg.locked,
            }))
            break

          case 'reactionBroadcast':
            onReaction?.(msg.clientId, msg.displayName, msg.emoji)
            break

          case 'error':
            setError({ code: msg.code, message: msg.message })
            break
        }
      } catch {
        console.error('Failed to parse WebSocket message')
      }
    },
    [onReaction]
  )

  const connect = useCallback(() => {
    // Guard against both OPEN and CONNECTING to prevent duplicate connections
    if (wsRef.current?.readyState === WebSocket.OPEN ||
        wsRef.current?.readyState === WebSocket.CONNECTING) return

    // Determine if this is a reconnection attempt (user was in a room)
    const isReconnecting = wasInRoomRef.current && pendingJoinRef.current !== null
    setStatus(isReconnecting ? 'reconnecting' : 'connecting')
    setError(null)

    const ws = new WebSocket(WS_URL)

    ws.onopen = () => {
      setStatus('connected')
      retriesRef.current = 0
      setRetryCount(0)

      // If we have a pending join, send it now (this re-joins the room after reconnect)
      if (pendingJoinRef.current) {
        const { roomId, displayName, passcode } = pendingJoinRef.current
        send({
          type: 'join',
          roomId,
          displayName,
          passcode: passcode || null,
        })
      }
    }

    ws.onmessage = handleMessage

    ws.onclose = () => {
      wsRef.current = null

      if (retriesRef.current < MAX_RETRIES && pendingJoinRef.current !== null) {
        retriesRef.current++
        setRetryCount(retriesRef.current)
        setStatus('reconnecting')
        setTimeout(connect, RETRY_DELAY * retriesRef.current)
      } else if (retriesRef.current >= MAX_RETRIES) {
        setStatus('error')
        setError({ code: 'CONNECTION_FAILED', message: 'Connection lost after multiple attempts. Click retry to reconnect.' })
        // Keep the room state so user can see what they were watching
        // but mark connection as failed
      } else {
        // No pending join (user wasn't in a room), just disconnect
        setStatus('disconnected')
      }
    }

    ws.onerror = () => {
      // onclose will be called after this
    }

    wsRef.current = ws
  }, [handleMessage, send])

  const join = useCallback(
    (roomId: string, displayName: string, passcode?: string) => {
      pendingJoinRef.current = { roomId, displayName, passcode }
      wasInRoomRef.current = true

      if (wsRef.current?.readyState === WebSocket.OPEN) {
        send({
          type: 'join',
          roomId,
          displayName,
          passcode: passcode || null,
        })
      } else {
        connect()
      }
    },
    [connect, send]
  )

  const leave = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      send({ type: 'leave' })
    }
    pendingJoinRef.current = null
    wasInRoomRef.current = false
    retriesRef.current = 0
    setRetryCount(0)
    setRoomState({
      clientId: null,
      roomId: null,
      isHost: false,
      isAdmin: false,
      controlLocked: false,
      participants: [],
      video: null,
    })
  }, [send])

  const sendReaction = useCallback(
    (emoji: string) => {
      send({ type: 'reaction', emoji })
    },
    [send]
  )

  const setControlLock = useCallback(
    (locked: boolean) => {
      send({ type: 'setControlLock', locked })
    },
    [send]
  )

  const kick = useCallback(
    (targetClientId: string) => {
      send({ type: 'kick', targetClientId })
    },
    [send]
  )

  const requestState = useCallback(() => {
    send({ type: 'requestState' })
  }, [send])

  const retry = useCallback(() => {
    retriesRef.current = 0
    setRetryCount(0)
    setError(null)
    // Close any existing connection before reconnecting
    // This handles server-side errors where socket is still open
    if (wsRef.current) {
      // Remove event handlers to prevent the old socket's onclose from
      // interfering with the new connection (race condition)
      wsRef.current.onclose = null
      wsRef.current.onerror = null
      wsRef.current.onmessage = null
      wsRef.current.onopen = null
      wsRef.current.close()
      wsRef.current = null
    }
    connect()
  }, [connect])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        // Remove event handlers to prevent post-unmount state updates
        wsRef.current.onclose = null
        wsRef.current.onerror = null
        wsRef.current.onmessage = null
        wsRef.current.onopen = null
        wsRef.current.close()
        wsRef.current = null
      }
    }
  }, [])

  return {
    status,
    roomState,
    error,
    retryCount,
    join,
    leave,
    sendAction: send,
    sendReaction,
    setControlLock,
    kick,
    requestState,
    retry,
  }
}
