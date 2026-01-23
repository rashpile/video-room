import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card'
import { getRoomInfo, validatePasscode } from '@/lib/api'

type RoomStatus = 'loading' | 'need-name' | 'need-passcode' | 'ready' | 'error'

interface RoomInfo {
  hasPasscode: boolean
  participantCount: number
}

export function Room() {
  const { roomId } = useParams<{ roomId: string }>()
  const navigate = useNavigate()

  const [status, setStatus] = useState<RoomStatus>('loading')
  const [roomInfo, setRoomInfo] = useState<RoomInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [displayName, setDisplayName] = useState('')
  const [passcode, setPasscode] = useState('')
  const [passcodeError, setPasscodeError] = useState<string | null>(null)
  const [isValidating, setIsValidating] = useState(false)

  useEffect(() => {
    if (!roomId) {
      setStatus('error')
      setError('Invalid room ID')
      return
    }

    getRoomInfo(roomId)
      .then((info) => {
        setRoomInfo(info)
        setStatus('need-name')
      })
      .catch((err) => {
        setStatus('error')
        setError(err instanceof Error ? err.message : 'Failed to load room')
      })
  }, [roomId])

  function handleNameSubmit() {
    if (!displayName.trim()) return

    if (roomInfo?.hasPasscode) {
      setStatus('need-passcode')
    } else {
      setStatus('ready')
    }
  }

  async function handlePasscodeSubmit() {
    if (!roomId || !passcode) return

    setPasscodeError(null)
    setIsValidating(true)

    try {
      await validatePasscode(roomId, passcode)
      setStatus('ready')
    } catch (err) {
      setPasscodeError(err instanceof Error ? err.message : 'Invalid passcode')
    } finally {
      setIsValidating(false)
    }
  }

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <p>Loading room...</p>
      </div>
    )
  }

  if (status === 'error') {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-8">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl text-destructive">Error</CardTitle>
            <CardDescription>{error}</CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="outline" onClick={() => navigate('/')}>
              Go Home
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (status === 'need-name') {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-8">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl">Join Room</CardTitle>
            <CardDescription>
              Enter your display name to join
              {roomInfo?.participantCount
                ? ` (${roomInfo.participantCount}/5 participants)`
                : ''}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Your name"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleNameSubmit()}
            />
            <Button
              className="w-full"
              onClick={handleNameSubmit}
              disabled={!displayName.trim()}
            >
              {roomInfo?.hasPasscode ? 'Next' : 'Join'}
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  if (status === 'need-passcode') {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-8">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl">Room Passcode</CardTitle>
            <CardDescription>
              This room requires a passcode to join
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              type="password"
              placeholder="Enter passcode"
              value={passcode}
              onChange={(e) => {
                setPasscode(e.target.value)
                setPasscodeError(null)
              }}
              onKeyDown={(e) => e.key === 'Enter' && handlePasscodeSubmit()}
              disabled={isValidating}
            />
            {passcodeError && (
              <p className="text-sm text-destructive">{passcodeError}</p>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setStatus('need-name')
                  setPasscodeError(null)
                }}
                disabled={isValidating}
              >
                Back
              </Button>
              <Button
                className="flex-1"
                onClick={handlePasscodeSubmit}
                disabled={!passcode || isValidating}
              >
                {isValidating ? 'Validating...' : 'Join'}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // status === 'ready' - show the actual room UI
  return (
    <div className="min-h-screen bg-background text-foreground p-4">
      <div className="max-w-6xl mx-auto">
        <div className="aspect-video bg-muted rounded-lg flex items-center justify-center mb-4">
          <p className="text-muted-foreground">
            YouTube Player will be here (Room: {roomId})
          </p>
        </div>
        <div className="flex justify-between items-center">
          <p className="text-sm text-muted-foreground">
            Joined as: {displayName}
          </p>
        </div>
      </div>
    </div>
  )
}
