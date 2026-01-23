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
    const error = (await response.json()) as ApiError
    throw new Error(error.error || 'Failed to create room')
  }

  return response.json()
}

export async function getRoomInfo(roomId: string): Promise<RoomInfoResponse> {
  const response = await fetch(`${API_BASE}/rooms/${roomId}`)

  if (!response.ok) {
    const error = (await response.json()) as ApiError
    throw new Error(error.error || 'Failed to get room info')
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
    const error = (await response.json()) as ApiError
    throw new Error(error.error || 'Invalid passcode')
  }

  return response.json()
}
