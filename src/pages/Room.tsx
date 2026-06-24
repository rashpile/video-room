import { useEffect, useState, useCallback, useRef, useMemo } from 'react'
import { useParams, useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { Maximize, Minimize, Lock, Unlock, UserX, Volume2, VolumeX } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from '@/components/ui/card'
import { Toast } from '@/components/ui/toast'
import { getRoomInfo, validatePasscode } from '@/lib/api'
import { useWebSocket } from '@/hooks/useWebSocket'
import { useFullscreen } from '@/hooks/useFullscreen'
import { useSubtitles } from '@/hooks/useSubtitles'
import { VideoPlayer } from '@/components/VideoPlayer'
import { SubtitleOverlay } from '@/components/SubtitleOverlay'
import { SubtitleMenu } from '@/components/SubtitleMenu'
import { ReactionPicker, ReactionOverlay, useReactionFeed } from '@/components/Reactions'
import { YouTubeSearch } from '@/components/YouTubeSearch'
import { detectVideoType } from '@/lib/videoUtils'

type RoomStatus = 'loading' | 'need-name' | 'need-passcode' | 'joining' | 'ready' | 'error'

type ErrorType = 'invalid-room' | 'room-full' | 'wrong-passcode' | 'connection-failed' | 'kicked' | 'unknown'

interface RoomInfo {
  hasPasscode: boolean
  participantCount: number
}

function getErrorDetails(errorType: ErrorType, errorMessage?: string): { title: string; description: string } {
  switch (errorType) {
    case 'invalid-room':
      return {
        title: 'Room Not Found',
        description: 'This room does not exist or has expired. Rooms are automatically deleted 15 minutes after the last participant leaves.',
      }
    case 'room-full':
      return {
        title: 'Room Full',
        description: 'This room has reached its maximum capacity of 5 participants. Please try again later or create a new room.',
      }
    case 'wrong-passcode':
      return {
        title: 'Invalid Passcode',
        description: 'The passcode you entered is incorrect. Please check and try again.',
      }
    case 'connection-failed':
      return {
        title: 'Connection Failed',
        description: 'Unable to connect to the room server. Please check your internet connection and try again.',
      }
    case 'kicked':
      return {
        title: 'Removed from Room',
        description: 'An admin has removed you from this room. You cannot rejoin while the room is active.',
      }
    default:
      return {
        title: 'Something Went Wrong',
        description: errorMessage || 'An unexpected error occurred. Please try again.',
      }
  }
}

function classifyErrorByCode(code: string | null): ErrorType {
  switch (code) {
    case 'ROOM_NOT_FOUND':
      return 'invalid-room'
    case 'ROOM_FULL':
      return 'room-full'
    case 'INVALID_PASSCODE':
      return 'wrong-passcode'
    case 'CONNECTION_FAILED':
      return 'connection-failed'
    case 'KICKED':
      return 'kicked'
    default:
      return 'unknown'
  }
}

function classifyErrorByMessage(message: string): ErrorType {
  const lowerError = message.toLowerCase()
  if (lowerError.includes('not found') || lowerError.includes('expired')) {
    return 'invalid-room'
  }
  if (lowerError.includes('full')) {
    return 'room-full'
  }
  if (lowerError.includes('passcode')) {
    return 'wrong-passcode'
  }
  if (lowerError.includes('connection') || lowerError.includes('connect')) {
    return 'connection-failed'
  }
  return 'unknown'
}

interface LocationState {
  passcode?: string
}

export function Room() {
  const { roomId } = useParams<{ roomId: string }>()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const location = useLocation()
  // Read passcode from location state (preferred, avoids Referer leaks) or URL (legacy/shared links)
  const locationState = location.state as LocationState | null
  const passcodeFromUrl = searchParams.get('passcode')
  // Memoize the initial passcode to persist it across URL scrubbing re-renders
  // Re-compute when roomId changes to avoid using stale passcode from a previous room
  const initialPasscode = useMemo(
    () => locationState?.passcode ?? passcodeFromUrl,
    // Re-compute when roomId changes; ignore passcodeFromUrl/locationState changes
    // since those are handled by the URL scrubbing effect
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [roomId]
  )

  // Scrub passcode from URL to prevent Referer header leaks
  useEffect(() => {
    if (passcodeFromUrl) {
      const newParams = new URLSearchParams(searchParams)
      newParams.delete('passcode')
      setSearchParams(newParams, { replace: true })
    }
  }, [passcodeFromUrl, searchParams, setSearchParams])

  const [status, setStatus] = useState<RoomStatus>('loading')
  const [roomInfo, setRoomInfo] = useState<RoomInfo | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [errorType, setErrorType] = useState<ErrorType>('unknown')
  const [displayName, setDisplayName] = useState('')
  // Identity from the auth proxy (X-User-*). authenticated users skip the name form.
  const [authChecked, setAuthChecked] = useState(false)
  const [authenticated, setAuthenticated] = useState(false)
  const [passcode, setPasscode] = useState('')
  const [passcodeError, setPasscodeError] = useState<string | null>(null)
  const [isValidating, setIsValidating] = useState(false)

  const [videoUrl, setVideoUrl] = useState('')
  const [videoError, setVideoError] = useState<string | null>(null)
  const [iosWarning, setIosWarning] = useState<string | null>(null)
  const videoInputRef = useRef<HTMLInputElement>(null)
  const playerContainerRef = useRef<HTMLDivElement>(null)

  const { reactions, addReaction } = useReactionFeed()

  const {
    status: wsStatus,
    roomState,
    error: wsError,
    retryCount,
    join,
    leave,
    sendAction,
    sendReaction,
    setControlLock,
    kick,
    retry,
  } = useWebSocket(addReaction)

  // Per-user local volume/mute (never synced across the room)
  const [localVolume, setLocalVolume] = useState(100)
  const [localMuted, setLocalMuted] = useState(false)

  // Derived: this user is an admin / playback is locked for this user
  const isAdmin = roomState.isAdmin
  const controlsLockedForMe = roomState.controlLocked && !isAdmin

  // Current video time for subtitle synchronization
  const [currentVideoTime, setCurrentVideoTime] = useState(0)
  const videoTimeIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  // Subtitle service availability
  const [subtitlesEnabled, setSubtitlesEnabled] = useState(false)

  // Subtitle management - only for YouTube videos
  const currentVideoId = roomState.video?.videoType === 'youtube' ? roomState.video?.videoId ?? null : null
  const {
    selectedLanguages,
    toggleLanguage,
    languageStates,
    getCurrentCues,
  } = useSubtitles(currentVideoId)

  // Get current subtitle cues based on video time
  const subtitleCues = useMemo(() => {
    return getCurrentCues(currentVideoTime)
  }, [getCurrentCues, currentVideoTime])

  // Track video time for subtitle synchronization
  useEffect(() => {
    // Clear existing interval
    if (videoTimeIntervalRef.current) {
      clearInterval(videoTimeIntervalRef.current)
      videoTimeIntervalRef.current = null
    }

    // Only track time when video is playing
    if (roomState.video?.isPlaying && roomState.video?.videoId) {
      const startTime = roomState.video.currentTime
      const lastUpdate = roomState.video.lastUpdateTs ?? Date.now()

      // Update time every 100ms for smooth subtitle updates
      const playbackRate = roomState.video?.playbackRate ?? 1
      videoTimeIntervalRef.current = setInterval(() => {
        const elapsed = (Date.now() - lastUpdate) / 1000
        setCurrentVideoTime(startTime + elapsed * playbackRate)
      }, 100)
    } else if (roomState.video?.currentTime !== undefined) {
      // Video is paused, use the current time from state
      setCurrentVideoTime(roomState.video.currentTime)
    }

    return () => {
      if (videoTimeIntervalRef.current) {
        clearInterval(videoTimeIntervalRef.current)
        videoTimeIntervalRef.current = null
      }
    }
  }, [roomState.video?.isPlaying, roomState.video?.currentTime, roomState.video?.videoId, roomState.video?.lastUpdateTs, roomState.video?.playbackRate])

  // Clear subtitles when video changes
  useEffect(() => {
    setCurrentVideoTime(0)
  }, [currentVideoId])

  const { isFullscreen, isSupported: isFullscreenSupported, isIOS, toggleFullscreen } = useFullscreen(
    playerContainerRef
  )

  // Show iOS warning when user might expect native fullscreen
  const handleFullscreenClick = useCallback(async () => {
    if (isIOS && !isFullscreen) {
      setIosWarning('iOS does not support fullscreen for embedded videos. Subtitles will display in this view.')
    }
    await toggleFullscreen()
  }, [isIOS, isFullscreen, toggleFullscreen])

  useEffect(() => {
    if (!roomId) {
      setStatus('error')
      setError('Invalid room ID')
      setErrorType('invalid-room')
      return
    }

    getRoomInfo(roomId)
      .then((info) => {
        setRoomInfo(info)
        setStatus('need-name')
      })
      .catch((err) => {
        setStatus('error')
        const errorMsg = err instanceof Error ? err.message : 'Failed to load room'
        setError(errorMsg)
        setErrorType(classifyErrorByMessage(errorMsg))
      })
  }, [roomId])

  // Resolve identity from the auth proxy. Authenticated users skip the name form.
  useEffect(() => {
    let cancelled = false
    fetch('/api/me')
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return
        if (data.authenticated && typeof data.username === 'string' && data.username) {
          // Username from header: use it as the display name and auto-join
          setAuthenticated(true)
          setDisplayName(data.username)
        } else if (typeof data.email === 'string' && data.email) {
          // No username, but we have an email: prefill the name field with it
          setDisplayName(data.email)
        }
      })
      .catch(() => {
        /* treat as anonymous */
      })
      .finally(() => {
        if (!cancelled) setAuthChecked(true)
      })
    return () => {
      cancelled = true
    }
  }, [])

  // Check if subtitle service is available
  useEffect(() => {
    fetch('/api/subtitles/status')
      .then((res) => res.json())
      .then((data) => setSubtitlesEnabled(data.enabled === true))
      .catch(() => setSubtitlesEnabled(false))
  }, [])

  // If kicked by an admin, stop reconnecting and show the removed-from-room screen
  useEffect(() => {
    if (wsError?.code === 'KICKED') {
      leave()
      setError(wsError.message)
      setErrorType('kicked')
      setStatus('error')
    }
  }, [wsError, leave])

  // Watch WebSocket status to update room status
  useEffect(() => {
    if (status === 'joining') {
      if (wsStatus === 'connected' && roomState.roomId) {
        setStatus('ready')
      } else if (wsStatus === 'error' || wsError) {
        setStatus('error')
        const errorMsg = wsError?.message || 'Failed to connect to room'
        setError(errorMsg)
        // Use error code if available, otherwise fall back to message parsing
        const errorTypeFromCode = wsError?.code ? classifyErrorByCode(wsError.code) : 'unknown'
        setErrorType(errorTypeFromCode !== 'unknown' ? errorTypeFromCode : classifyErrorByMessage(errorMsg))
      }
    }
  }, [status, wsStatus, roomState.roomId, wsError])

  const startJoin = useCallback(async (name: string) => {
    if (!name.trim()) return

    if (roomInfo?.hasPasscode) {
      // If passcode was provided via state/URL, try to use it directly
      if (initialPasscode) {
        try {
          await validatePasscode(roomId!, initialPasscode)
          setStatus('joining')
          join(roomId!, name, initialPasscode)
        } catch (err) {
          // Passcode from state/URL was invalid, show passcode form with error
          setStatus('need-passcode')
          setPasscodeError(err instanceof Error ? err.message : 'The passcode in the link is invalid')
        }
      } else {
        setStatus('need-passcode')
      }
    } else {
      // No passcode needed, join directly via WebSocket
      setStatus('joining')
      join(roomId!, name)
    }
  }, [roomInfo?.hasPasscode, initialPasscode, roomId, join])

  function handleNameSubmit() {
    void startJoin(displayName)
  }

  // Auto-join authenticated users once room info and identity are known
  useEffect(() => {
    if (
      authChecked &&
      authenticated &&
      status === 'need-name' &&
      roomInfo &&
      displayName.trim()
    ) {
      void startJoin(displayName)
    }
  }, [authChecked, authenticated, status, roomInfo, displayName, startJoin])

  async function handlePasscodeSubmit() {
    if (!roomId || !passcode) return

    setPasscodeError(null)
    setIsValidating(true)

    try {
      await validatePasscode(roomId, passcode)
      setStatus('joining')
      join(roomId, displayName, passcode)
    } catch (err) {
      setPasscodeError(err instanceof Error ? err.message : 'Invalid passcode')
    } finally {
      setIsValidating(false)
    }
  }

  function handleRetry() {
    setError(null)
    setErrorType('unknown')
    // Only call retry() - it reconnects and the WebSocket hook will auto-join
    // using pendingJoinRef on socket open. Calling join() here would double-send.
    if (roomId) {
      setStatus('joining')
    }
    retry()
  }

  function handleLeave() {
    leave()
    navigate('/')
  }

  function handleVideoSubmit() {
    if (controlsLockedForMe) return
    const result = detectVideoType(videoUrl.trim())
    if (result.type === 'invalid') {
      setVideoError('Invalid URL. Enter a YouTube URL, video ID, or direct video URL (.mp4, .webm, etc.)')
      return
    }
    setVideoError(null)
    if (result.type === 'youtube' && result.videoId) {
      sendAction({ type: 'action', action: 'setVideo', videoId: result.videoId })
    } else if (result.type === 'direct' && result.videoUrl) {
      sendAction({ type: 'action', action: 'setVideoUrl', url: result.videoUrl })
    }
    setVideoUrl('')
    videoInputRef.current?.blur()
  }

  const handlePlayerPlay = useCallback((time: number) => {
    sendAction({ type: 'action', action: 'play', time })
  }, [sendAction])

  const handlePlayerPause = useCallback((time: number) => {
    sendAction({ type: 'action', action: 'pause', time })
  }, [sendAction])

  const handlePlayerSeek = useCallback((time: number) => {
    sendAction({ type: 'action', action: 'seek', time })
  }, [sendAction])

  const handlePlayerRateChange = useCallback((rate: number) => {
    sendAction({ type: 'action', action: 'setRate', rate })
  }, [sendAction])

  const handlePlayerError = useCallback((message: string) => {
    console.error('YouTube player error:', message)
  }, [])

  const handleSearchSelect = useCallback((videoId: string) => {
    sendAction({ type: 'action', action: 'setVideo', videoId })
  }, [sendAction])

  if (status === 'loading') {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <p>Loading room...</p>
      </div>
    )
  }

  if (status === 'joining') {
    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
        <p>Joining room...</p>
      </div>
    )
  }

  if (status === 'error') {
    const errorDetails = getErrorDetails(errorType, error || undefined)
    const canRetry = errorType === 'connection-failed' || errorType === 'unknown'
    const showCreateRoom = errorType === 'invalid-room' || errorType === 'room-full'

    return (
      <div className="min-h-screen bg-background text-foreground flex items-center justify-center p-8">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="text-2xl text-destructive">{errorDetails.title}</CardTitle>
            <CardDescription className="mt-2">{errorDetails.description}</CardDescription>
          </CardHeader>
          <CardContent className="flex flex-col gap-3">
            <div className="flex gap-2">
              <Button variant="outline" onClick={() => navigate('/')} className="flex-1">
                Go Home
              </Button>
              {canRetry && displayName && (
                <Button onClick={handleRetry} className="flex-1">
                  Retry
                </Button>
              )}
            </div>
            {showCreateRoom && (
              <Button
                variant="secondary"
                onClick={() => navigate('/')}
                className="w-full"
              >
                Create New Room
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  if (status === 'need-name') {
    // While checking identity, or for authenticated users (who auto-join), avoid
    // flashing the manual name form.
    if (!authChecked || authenticated) {
      return (
        <div className="min-h-screen bg-background text-foreground flex items-center justify-center">
          <p>Joining room...</p>
        </div>
      )
    }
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
              maxLength={50}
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
              This room is protected. Enter the passcode to join.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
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
                className={passcodeError ? 'border-destructive' : ''}
              />
              {passcodeError && (
                <p className="text-sm text-destructive mt-2">{passcodeError}</p>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setStatus('need-name')
                  setPasscodeError(null)
                  setPasscode('')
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
  const getConnectionIndicator = () => {
    switch (wsStatus) {
      case 'connected':
        return 'Connected'
      case 'connecting':
        return 'Connecting...'
      case 'reconnecting':
        return `Reconnecting... (${retryCount}/5)`
      case 'error':
        return 'Disconnected'
      default:
        return 'Disconnected'
    }
  }
  const connectionIndicator = getConnectionIndicator()
  const isDisconnected = wsStatus === 'error' || wsStatus === 'reconnecting'

  return (
    <div className="min-h-screen bg-background text-foreground p-4">
      <div className="max-w-6xl mx-auto">
        <div className="flex justify-between items-center mb-4">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                wsStatus === 'connected'
                  ? 'bg-green-500'
                  : wsStatus === 'reconnecting' || wsStatus === 'connecting'
                  ? 'bg-yellow-500 animate-pulse'
                  : 'bg-red-500'
              }`}
            />
            <span className="text-sm text-muted-foreground">{connectionIndicator}</span>
            {wsStatus === 'error' && (
              <Button variant="outline" size="sm" onClick={retry} className="ml-2">
                Retry
              </Button>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={handleLeave}>
            Leave Room
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-3">
            <div
              ref={playerContainerRef}
              className={`relative bg-black rounded-lg overflow-hidden mb-4 ${
                isFullscreen
                  ? 'fixed inset-0 z-50 rounded-none flex items-center justify-center'
                  : 'aspect-video'
              }`}
            >
              <div className={`${isFullscreen ? 'w-full h-full max-h-screen' : 'w-full h-full'} relative`}>
                <VideoPlayer
                  videoState={roomState.video}
                  controlsLocked={controlsLockedForMe}
                  volume={localVolume}
                  muted={localMuted}
                  onPlay={handlePlayerPlay}
                  onPause={handlePlayerPause}
                  onSeek={handlePlayerSeek}
                  onRateChange={handlePlayerRateChange}
                  onError={handlePlayerError}
                />
                <SubtitleOverlay
                  primary={subtitleCues.primary}
                  secondary={subtitleCues.secondary}
                />
              </div>
              {isFullscreen && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleFullscreenClick}
                  className="absolute top-4 right-4 bg-black/50 hover:bg-black/70 text-white z-10"
                  aria-label="Exit fullscreen"
                >
                  <Minimize className="h-5 w-5" />
                </Button>
              )}
            </div>

            {controlsLockedForMe && (
              <div className="mb-4 flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-amber-300 text-sm">
                <Lock className="h-4 w-4 flex-shrink-0" />
                <span>Playback is locked by an admin. You can still adjust your own volume.</span>
              </div>
            )}

            <div className="mb-4">
              <div className="flex gap-2">
                <Input
                  ref={videoInputRef}
                  placeholder="Paste YouTube URL, video ID, or direct video URL"
                  value={videoUrl}
                  onChange={(e) => {
                    setVideoUrl(e.target.value)
                    setVideoError(null)
                  }}
                  onKeyDown={(e) => e.key === 'Enter' && handleVideoSubmit()}
                  className="flex-1"
                  disabled={controlsLockedForMe}
                />
                <Button onClick={handleVideoSubmit} disabled={!videoUrl.trim() || controlsLockedForMe}>
                  Load Video
                </Button>
              </div>
              {videoError && (
                <p className="text-sm text-destructive mt-1">{videoError}</p>
              )}
            </div>

            {(roomState.video?.videoId || roomState.video?.videoUrl) && (
              <div className="flex items-center gap-4 p-3 bg-muted rounded-lg">
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">Speed:</span>
                  <select
                    className="bg-background border rounded px-2 py-1 text-sm disabled:opacity-50"
                    value={roomState.video?.playbackRate ?? 1}
                    disabled={controlsLockedForMe}
                    onChange={(e) => {
                      const rate = parseFloat(e.target.value)
                      sendAction({ type: 'action', action: 'setRate', rate })
                    }}
                  >
                    <option value={0.25}>0.25x</option>
                    <option value={0.5}>0.5x</option>
                    <option value={0.75}>0.75x</option>
                    <option value={1}>Normal</option>
                    <option value={1.25}>1.25x</option>
                    <option value={1.5}>1.5x</option>
                    <option value={1.75}>1.75x</option>
                    <option value={2}>2x</option>
                  </select>
                </div>

                {/* Per-user volume (local, never synced) */}
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setLocalMuted((m) => !m)}
                    aria-label={localMuted ? 'Unmute' : 'Mute'}
                    className="h-8 w-8"
                  >
                    {localMuted || localVolume === 0 ? (
                      <VolumeX className="h-4 w-4" />
                    ) : (
                      <Volume2 className="h-4 w-4" />
                    )}
                  </Button>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={localMuted ? 0 : localVolume}
                    onChange={(e) => {
                      const v = parseInt(e.target.value, 10)
                      setLocalVolume(v)
                      setLocalMuted(v === 0)
                    }}
                    aria-label="Volume"
                    className="w-24 accent-amber-400"
                  />
                </div>

                {isAdmin && (
                  <Button
                    variant={roomState.controlLocked ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setControlLock(!roomState.controlLocked)}
                  >
                    {roomState.controlLocked ? (
                      <>
                        <Lock className="h-4 w-4 mr-1.5" />
                        Unlock Control
                      </>
                    ) : (
                      <>
                        <Unlock className="h-4 w-4 mr-1.5" />
                        Lock Control
                      </>
                    )}
                  </Button>
                )}
                {subtitlesEnabled && roomState.video?.videoType === 'youtube' && (
                  <SubtitleMenu
                    selectedLanguages={selectedLanguages}
                    languageStates={languageStates}
                    onToggleLanguage={toggleLanguage}
                  />
                )}
                {isFullscreenSupported && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleFullscreenClick}
                    className="ml-auto"
                    aria-label={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
                  >
                    {isFullscreen ? (
                      <>
                        <Minimize className="h-4 w-4 mr-1.5" />
                        Exit Fullscreen
                      </>
                    ) : (
                      <>
                        <Maximize className="h-4 w-4 mr-1.5" />
                        Fullscreen
                      </>
                    )}
                  </Button>
                )}
              </div>
            )}
          </div>

          <div className="lg:col-span-1 space-y-4">
            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-lg">
                  Participants ({roomState.participants.length}/5)
                </CardTitle>
              </CardHeader>
              <CardContent className="py-2">
                <ul className="space-y-2">
                  {roomState.participants.map((p) => {
                    const isSelf = p.clientId === roomState.clientId
                    return (
                      <li
                        key={p.clientId}
                        className="flex items-center gap-2 text-sm"
                      >
                        <span
                          className={`w-2 h-2 rounded-full flex-shrink-0 ${
                            isSelf ? 'bg-blue-500' : 'bg-green-500'
                          }`}
                        />
                        <span
                          className={`flex items-center gap-1.5 min-w-0 ${
                            p.isAdmin
                              ? 'text-amber-300 font-semibold drop-shadow-[0_0_4px_rgba(251,191,36,0.4)]'
                              : isSelf
                              ? 'font-medium'
                              : ''
                          }`}
                        >
                          <span className="truncate" title={p.email ?? undefined}>{p.name}</span>
                          {p.isAdmin && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-semibold bg-amber-400/25 text-amber-300 border border-amber-400/50">
                              Admin
                            </span>
                          )}
                          {p.isHost && (
                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-amber-500/20 text-amber-400 border border-amber-500/30">
                              Host
                            </span>
                          )}
                          {isSelf && (
                            <span className="text-muted-foreground text-xs">(You)</span>
                          )}
                        </span>
                        {isAdmin && !isSelf && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => kick(p.clientId)}
                            aria-label={`Kick ${p.name}`}
                            title={`Kick ${p.name}`}
                            className="ml-auto h-7 w-7 text-muted-foreground hover:text-destructive"
                          >
                            <UserX className="h-4 w-4" />
                          </Button>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="py-3">
                <CardTitle className="text-lg">Reactions</CardTitle>
              </CardHeader>
              <CardContent className="py-2">
                <ReactionPicker
                  onSelect={sendReaction}
                  disabled={wsStatus !== 'connected'}
                />
              </CardContent>
            </Card>

            <YouTubeSearch
              onSelectVideo={handleSearchSelect}
              disabled={wsStatus !== 'connected'}
            />
          </div>
        </div>

        <ReactionOverlay reactions={reactions} />

        {/* iOS fullscreen warning toast */}
        {iosWarning && (
          <Toast
            message={iosWarning}
            type="warning"
            duration={5000}
            onClose={() => setIosWarning(null)}
          />
        )}

        {/* Disconnection overlay */}
        {isDisconnected && (
          <div className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50 flex items-center justify-center">
            <Card className="w-full max-w-md mx-4">
              <CardHeader>
                <CardTitle className="text-xl flex items-center gap-2">
                  <span className={`w-3 h-3 rounded-full ${wsStatus === 'reconnecting' ? 'bg-yellow-500 animate-pulse' : 'bg-red-500'}`} />
                  {wsStatus === 'reconnecting' ? 'Reconnecting...' : 'Connection Lost'}
                </CardTitle>
                <CardDescription>
                  {wsStatus === 'reconnecting'
                    ? `Attempting to reconnect (${retryCount}/5)...`
                    : 'Unable to connect to the server after multiple attempts.'}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {wsStatus === 'reconnecting' && (
                  <div className="w-full bg-muted rounded-full h-2">
                    <div
                      className="bg-yellow-500 h-2 rounded-full transition-all duration-300"
                      style={{ width: `${(retryCount / 5) * 100}%` }}
                    />
                  </div>
                )}
                {wsStatus === 'error' && (
                  <div className="flex gap-2">
                    <Button onClick={retry} className="flex-1">
                      Retry Connection
                    </Button>
                    <Button variant="outline" onClick={handleLeave} className="flex-1">
                      Leave Room
                    </Button>
                  </div>
                )}
                {wsError?.message && (
                  <p className="text-sm text-muted-foreground">{wsError.message}</p>
                )}
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </div>
  )
}
