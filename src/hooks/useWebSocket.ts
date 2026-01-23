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

export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'error'

interface RoomState {
  clientId: string | null
  roomId: string | null
  isHost: boolean
  participants: ParticipantInfo[]
  video: VideoStateInfo | null
}

interface UseWebSocketReturn {
  status: ConnectionStatus
  roomState: RoomState
  error: string | null
  join: (roomId: string, displayName: string, passcode?: string) => void
  leave: () => void
  sendAction: (action: ClientMessage) => void
  sendReaction: (emoji: string) => void
  requestState: () => void
  retry: () => void
}

export function useWebSocket(
  onReaction?: (clientId: string, displayName: string, emoji: string) => void
): UseWebSocketReturn {
  const wsRef = useRef<WebSocket | null>(null)
  const retriesRef = useRef(0)
  const pendingJoinRef = useRef<{
    roomId: string
    displayName: string
    passcode?: string
  } | null>(null)

  const [status, setStatus] = useState<ConnectionStatus>('disconnected')
  const [error, setError] = useState<string | null>(null)
  const [roomState, setRoomState] = useState<RoomState>({
    clientId: null,
    roomId: null,
    isHost: false,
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
            setRoomState((prev) => ({
              ...prev,
              participants: [...prev.participants, msg.participant],
            }))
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

          case 'reactionBroadcast':
            onReaction?.(msg.clientId, msg.displayName, msg.emoji)
            break

          case 'error':
            setError(msg.message)
            break
        }
      } catch {
        console.error('Failed to parse WebSocket message')
      }
    },
    [onReaction]
  )

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return

    setStatus('connecting')
    setError(null)

    const ws = new WebSocket(WS_URL)

    ws.onopen = () => {
      setStatus('connected')
      retriesRef.current = 0

      // If we have a pending join, send it now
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

      if (retriesRef.current < MAX_RETRIES) {
        retriesRef.current++
        setStatus('connecting')
        setTimeout(connect, RETRY_DELAY * retriesRef.current)
      } else {
        setStatus('error')
        setError('Connection lost. Please try again.')
        setRoomState({
          clientId: null,
          roomId: null,
          isHost: false,
          participants: [],
          video: null,
        })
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
    setRoomState({
      clientId: null,
      roomId: null,
      isHost: false,
      participants: [],
      video: null,
    })
  }, [send])

  const sendAction = useCallback(
    (action: ClientMessage) => {
      send(action)
    },
    [send]
  )

  const sendReaction = useCallback(
    (emoji: string) => {
      send({ type: 'reaction', emoji })
    },
    [send]
  )

  const requestState = useCallback(() => {
    send({ type: 'requestState' })
  }, [send])

  const retry = useCallback(() => {
    retriesRef.current = 0
    connect()
  }, [connect])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close()
        wsRef.current = null
      }
    }
  }, [])

  return {
    status,
    roomState,
    error,
    join,
    leave,
    sendAction,
    sendReaction,
    requestState,
    retry,
  }
}
