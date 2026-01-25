import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card'
import { createRoom } from '@/lib/api'

type WatchStatus = 'loading' | 'creating' | 'error'

export function Watch() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [status, setStatus] = useState<WatchStatus>('loading')
  const [error, setError] = useState<string | null>(null)

  const videoUrl = searchParams.get('v')
  const passcode = searchParams.get('passcode')

  useEffect(() => {
    if (!videoUrl) {
      navigate('/', { replace: true })
      return
    }

    let cancelled = false
    setStatus('creating')
    setError(null)

    createRoom(passcode || undefined, videoUrl)
      .then((result) => {
        if (!cancelled) {
          // Pass passcode via state to avoid leaking in Referer headers
          navigate(`/room/${result.roomId}`, {
            replace: true,
            state: passcode ? { passcode } : undefined,
          })
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setStatus('error')
          setError(err instanceof Error ? err.message : 'Failed to create room')
        }
      })

    return () => {
      cancelled = true
    }
  }, [videoUrl, passcode, navigate])

  if (status === 'loading' || status === 'creating') {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <p>Creating room...</p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-8">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-2xl text-destructive">Error</CardTitle>
          <CardDescription>
            {error || 'Failed to create room with the provided video URL'}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button className="w-full" onClick={() => navigate('/')}>
            Go to Home
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
