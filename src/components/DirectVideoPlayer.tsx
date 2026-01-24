import { useEffect, useRef, useCallback, useState } from 'react'
import type { VideoStateInfo } from '../../shared/ws-types'

// Error messages for common video loading issues
const VIDEO_ERRORS: Record<string, { title: string; message: string }> = {
  MEDIA_ERR_ABORTED: {
    title: 'Playback Aborted',
    message: 'Video playback was aborted. Please try again.',
  },
  MEDIA_ERR_NETWORK: {
    title: 'Network Error',
    message: 'A network error occurred while loading the video. Please check your connection.',
  },
  MEDIA_ERR_DECODE: {
    title: 'Decode Error',
    message: 'The video could not be decoded. The format may not be supported.',
  },
  MEDIA_ERR_SRC_NOT_SUPPORTED: {
    title: 'Format Not Supported',
    message: 'The video format is not supported or the URL is invalid.',
  },
  CORS_ERROR: {
    title: 'Access Blocked',
    message: 'The video cannot be loaded due to cross-origin restrictions. The server hosting this video does not allow embedding.',
  },
  UNKNOWN: {
    title: 'Playback Error',
    message: 'An error occurred while playing the video. Please try a different URL.',
  },
}

function getVideoError(error: MediaError | null): { title: string; message: string } {
  if (!error) return VIDEO_ERRORS.UNKNOWN

  switch (error.code) {
    case MediaError.MEDIA_ERR_ABORTED:
      return VIDEO_ERRORS.MEDIA_ERR_ABORTED
    case MediaError.MEDIA_ERR_NETWORK:
      return VIDEO_ERRORS.MEDIA_ERR_NETWORK
    case MediaError.MEDIA_ERR_DECODE:
      return VIDEO_ERRORS.MEDIA_ERR_DECODE
    case MediaError.MEDIA_ERR_SRC_NOT_SUPPORTED:
      return VIDEO_ERRORS.MEDIA_ERR_SRC_NOT_SUPPORTED
    default:
      return VIDEO_ERRORS.UNKNOWN
  }
}

interface DirectVideoPlayerProps {
  videoState: VideoStateInfo | null
  onPlay?: (time: number) => void
  onPause?: (time: number) => void
  onSeek?: (time: number) => void
  onRateChange?: (rate: number) => void
  onVolumeChange?: (volume: number) => void
  onMuteChange?: (muted: boolean) => void
  onError?: (message: string) => void
}

interface ErrorState {
  title: string
  message: string
}

export function DirectVideoPlayer({
  videoState,
  onPlay,
  onPause,
  onSeek,
  onRateChange,
  onVolumeChange,
  onMuteChange,
  onError,
}: DirectVideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [error, setError] = useState<ErrorState | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  // Use a counter instead of boolean to handle overlapping internal actions
  const internalActionCount = useRef(0)
  const currentVideoUrl = useRef<string | null>(null)
  const lastKnownTime = useRef<number>(0)

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  const handleVideoError = useCallback(() => {
    const video = videoRef.current
    if (!video) return

    // Check for CORS-related errors (video loads but can't play)
    let errorDetails: ErrorState
    if (video.error) {
      errorDetails = getVideoError(video.error)
    } else {
      // No MediaError - likely a CORS or fetch issue
      errorDetails = VIDEO_ERRORS.CORS_ERROR
    }

    setError(errorDetails)
    setIsLoading(false)
    onError?.(errorDetails.message)
  }, [onError])

  // Handle video URL changes
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const newUrl = videoState?.videoUrl || null

    if (newUrl !== currentVideoUrl.current) {
      currentVideoUrl.current = newUrl
      clearError()

      if (newUrl) {
        setIsLoading(true)
        video.src = newUrl
        video.load()
      } else {
        video.removeAttribute('src')
        video.load()
        setIsLoading(false)
      }
    }
  }, [videoState?.videoUrl, clearError])

  // Handle play/pause events from the video element
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    const handlePlay = () => {
      if (internalActionCount.current > 0) return
      onPlay?.(video.currentTime)
    }

    const handlePause = () => {
      if (internalActionCount.current > 0) return
      onPause?.(video.currentTime)
    }

    const handleSeeking = () => {
      if (internalActionCount.current > 0) return
      // Check if this is a user-initiated seek (significant jump from last known time)
      const timeDiff = Math.abs(video.currentTime - lastKnownTime.current)
      if (timeDiff > 1.5) {
        onSeek?.(video.currentTime)
      }
    }

    const handleTimeUpdate = () => {
      lastKnownTime.current = video.currentTime
    }

    const handleRateChange = () => {
      if (internalActionCount.current > 0) return
      onRateChange?.(video.playbackRate)
    }

    const handleVolumeChange = () => {
      if (internalActionCount.current > 0) return
      onVolumeChange?.(Math.round(video.volume * 100))
      onMuteChange?.(video.muted)
    }

    const handleCanPlay = () => {
      setIsLoading(false)
      setError(null) // Clear any previous error on successful load
    }

    const handleWaiting = () => {
      setIsLoading(true)
    }

    const handlePlaying = () => {
      setIsLoading(false)
    }

    const handleLoadedMetadata = () => {
      // Apply initial state after metadata is loaded
      if (videoState) {
        video.currentTime = videoState.currentTime
        video.playbackRate = videoState.playbackRate
        video.volume = videoState.volume / 100
        video.muted = videoState.muted

        if (videoState.isPlaying) {
          video.play().catch(() => {
            // Autoplay may be blocked
          })
        }
      }
    }

    video.addEventListener('play', handlePlay)
    video.addEventListener('pause', handlePause)
    video.addEventListener('seeking', handleSeeking)
    video.addEventListener('timeupdate', handleTimeUpdate)
    video.addEventListener('ratechange', handleRateChange)
    video.addEventListener('volumechange', handleVolumeChange)
    video.addEventListener('canplay', handleCanPlay)
    video.addEventListener('waiting', handleWaiting)
    video.addEventListener('playing', handlePlaying)
    video.addEventListener('loadedmetadata', handleLoadedMetadata)
    video.addEventListener('error', handleVideoError)

    return () => {
      video.removeEventListener('play', handlePlay)
      video.removeEventListener('pause', handlePause)
      video.removeEventListener('seeking', handleSeeking)
      video.removeEventListener('timeupdate', handleTimeUpdate)
      video.removeEventListener('ratechange', handleRateChange)
      video.removeEventListener('volumechange', handleVolumeChange)
      video.removeEventListener('canplay', handleCanPlay)
      video.removeEventListener('waiting', handleWaiting)
      video.removeEventListener('playing', handlePlaying)
      video.removeEventListener('loadedmetadata', handleLoadedMetadata)
      video.removeEventListener('error', handleVideoError)
    }
  }, [onPlay, onPause, onSeek, onRateChange, onVolumeChange, onMuteChange, handleVideoError, videoState])

  // Sync playback state (play/pause) from server
  useEffect(() => {
    const video = videoRef.current
    if (!video || !videoState?.videoUrl) return

    internalActionCount.current++
    let decremented = false

    if (videoState.isPlaying && video.paused) {
      video.play().catch(() => {
        // Autoplay may be blocked, user will need to click play
      })
    } else if (!videoState.isPlaying && !video.paused) {
      video.pause()
    }

    const timeoutId = setTimeout(() => {
      if (!decremented) {
        decremented = true
        internalActionCount.current--
      }
    }, 100)

    return () => {
      clearTimeout(timeoutId)
      if (!decremented) {
        decremented = true
        internalActionCount.current--
      }
    }
  }, [videoState?.isPlaying, videoState?.videoUrl])

  // Sync volume and mute from server
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    internalActionCount.current++
    let decremented = false

    if (videoState?.muted !== undefined && video.muted !== videoState.muted) {
      video.muted = videoState.muted
    }

    if (videoState?.volume !== undefined) {
      const targetVolume = videoState.volume / 100
      if (Math.abs(video.volume - targetVolume) > 0.01) {
        video.volume = targetVolume
      }
    }

    const timeoutId = setTimeout(() => {
      if (!decremented) {
        decremented = true
        internalActionCount.current--
      }
    }, 100)

    return () => {
      clearTimeout(timeoutId)
      if (!decremented) {
        decremented = true
        internalActionCount.current--
      }
    }
  }, [videoState?.volume, videoState?.muted])

  // Sync playback rate from server
  useEffect(() => {
    const video = videoRef.current
    if (!video || videoState?.playbackRate === undefined) return

    internalActionCount.current++
    let decremented = false

    if (video.playbackRate !== videoState.playbackRate) {
      video.playbackRate = videoState.playbackRate
    }

    const timeoutId = setTimeout(() => {
      if (!decremented) {
        decremented = true
        internalActionCount.current--
      }
    }, 100)

    return () => {
      clearTimeout(timeoutId)
      if (!decremented) {
        decremented = true
        internalActionCount.current--
      }
    }
  }, [videoState?.playbackRate])

  // Handle seek from sync (when server state has significantly different time)
  useEffect(() => {
    const video = videoRef.current
    if (!video || !videoState?.videoUrl) return

    // Calculate target time accounting for elapsed time since server update
    let targetTime = videoState.currentTime
    if (videoState.isPlaying && videoState.lastUpdateTs) {
      const elapsedSinceUpdate = (Date.now() - videoState.lastUpdateTs) / 1000
      targetTime += elapsedSinceUpdate
    }

    // Clamp target time to video duration if metadata is loaded
    if (video.duration && !isNaN(video.duration)) {
      targetTime = Math.min(targetTime, video.duration)
    }

    // Only seek if difference is more than 2 seconds to avoid constant adjustments
    let timeoutId: ReturnType<typeof setTimeout> | undefined
    let decremented = false
    if (Math.abs(video.currentTime - targetTime) > 2) {
      internalActionCount.current++
      video.currentTime = targetTime
      timeoutId = setTimeout(() => {
        if (!decremented) {
          decremented = true
          internalActionCount.current--
        }
      }, 100)
    }

    return () => {
      if (timeoutId) {
        clearTimeout(timeoutId)
        if (!decremented) {
          decremented = true
          internalActionCount.current--
        }
      }
    }
  }, [videoState?.currentTime, videoState?.videoUrl, videoState?.isPlaying, videoState?.lastUpdateTs])

  return (
    <div className="relative w-full h-full bg-black">
      <video
        ref={videoRef}
        className="w-full h-full"
        controls
        playsInline
      />

      {/* Loading state */}
      {isLoading && videoState?.videoUrl && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/50 pointer-events-none">
          <div className="flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin" />
            <p className="text-white text-sm">Loading video...</p>
          </div>
        </div>
      )}

      {/* Error state */}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted">
          <div className="text-center p-6 max-w-md">
            <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-destructive/10 flex items-center justify-center">
              <svg
                className="w-6 h-6 text-destructive"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                />
              </svg>
            </div>
            <p className="text-destructive font-medium text-lg mb-2">
              {error.title}
            </p>
            <p className="text-muted-foreground text-sm">{error.message}</p>
          </div>
        </div>
      )}
    </div>
  )
}
