import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card'
import { createRoom, getRoomUrl } from '@/lib/api'

export function Landing() {
  const navigate = useNavigate()
  const [passcode, setPasscode] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [createdRoom, setCreatedRoom] = useState<{
    roomId: string
    url: string
  } | null>(null)

  async function handleCreateRoom() {
    setError(null)
    setIsCreating(true)

    try {
      const result = await createRoom(passcode || undefined)
      const url = getRoomUrl(result.roomId)
      setCreatedRoom({ roomId: result.roomId, url })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create room')
    } finally {
      setIsCreating(false)
    }
  }

  function handleJoinRoom() {
    if (createdRoom) {
      navigate(`/room/${createdRoom.roomId}`)
    }
  }

  const [copySuccess, setCopySuccess] = useState(false)

  async function handleCopyLink() {
    if (createdRoom) {
      try {
        await navigator.clipboard.writeText(createdRoom.url)
        setCopySuccess(true)
        setTimeout(() => setCopySuccess(false), 2000)
      } catch {
        setError('Failed to copy link to clipboard')
      }
    }
  }

  if (createdRoom) {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-8">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl">Room Created</CardTitle>
            <CardDescription>
              Share the link below with friends to watch together
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-muted rounded-md break-all text-sm">
              {createdRoom.url}
            </div>
            {error && (
              <div className="p-3 bg-destructive/10 text-destructive rounded-md text-sm">
                {error}
              </div>
            )}
            <div className="flex gap-2">
              <Button variant="outline" className="flex-1" onClick={handleCopyLink}>
                {copySuccess ? 'Copied!' : 'Copy Link'}
              </Button>
              <Button className="flex-1" onClick={handleJoinRoom}>
                Join Room
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl">Watch Together</CardTitle>
          <CardDescription>
            Create a room to watch YouTube videos with friends
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="passcode" className="text-sm font-medium">
              Room Passcode (optional)
            </label>
            <Input
              id="passcode"
              type="password"
              placeholder="Leave empty for open room"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
            />
          </div>
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
          <Button
            className="w-full"
            onClick={handleCreateRoom}
            disabled={isCreating}
          >
            {isCreating ? 'Creating...' : 'Create Room'}
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
