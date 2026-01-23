const API_BASE = '/api'

export interface CreateRoomResponse {
  roomId: string
  hasPasscode: boolean
}

export interface RoomInfoResponse {
  roomId: string
  hasPasscode: boolean
  participantCount: number
}

export interface ApiError {
  error: string
}

export async function createRoom(passcode?: string): Promise<CreateRoomResponse> {
  const response = await fetch(`${API_BASE}/rooms`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  })

  if (!response.ok) {
    try {
      const error = (await response.json()) as ApiError
      throw new Error(error.error || 'Failed to create room')
    } catch {
      throw new Error('Failed to create room')
    }
  }

  return response.json()
}

export async function getRoomInfo(roomId: string): Promise<RoomInfoResponse> {
  const response = await fetch(`${API_BASE}/rooms/${roomId}`)

  if (!response.ok) {
    try {
      const error = (await response.json()) as ApiError
      throw new Error(error.error || 'Failed to get room info')
    } catch {
      throw new Error('Failed to get room info')
    }
  }

  return response.json()
}

export function getRoomUrl(roomId: string): string {
  return `${window.location.origin}/room/${roomId}`
}

export interface ValidatePasscodeResponse {
  valid: boolean
}

export async function validatePasscode(
  roomId: string,
  passcode: string
): Promise<ValidatePasscodeResponse> {
  const response = await fetch(`${API_BASE}/rooms/${roomId}/validate-passcode`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passcode }),
  })

  if (!response.ok) {
    try {
      const error = (await response.json()) as ApiError
      throw new Error(error.error || 'Invalid passcode')
    } catch {
      throw new Error('Invalid passcode')
    }
  }

  return response.json()
}

export interface YouTubeSearchResult {
  videoId: string
  title: string
  channelTitle: string
  thumbnail: string
}

export interface YouTubeSearchResponse {
  results: YouTubeSearchResult[]
}

export interface YouTubeStatusResponse {
  enabled: boolean
}

export async function getYouTubeStatus(): Promise<YouTubeStatusResponse> {
  const response = await fetch(`${API_BASE}/youtube/status`)

  if (!response.ok) {
    return { enabled: false }
  }

  return response.json()
}

export async function searchYouTube(query: string): Promise<YouTubeSearchResponse> {
  const response = await fetch(`${API_BASE}/youtube/search?q=${encodeURIComponent(query)}`)

  if (!response.ok) {
    try {
      const error = (await response.json()) as ApiError
      throw new Error(error.error || 'Failed to search YouTube')
    } catch {
      throw new Error('Failed to search YouTube')
    }
  }

  return response.json()
}
