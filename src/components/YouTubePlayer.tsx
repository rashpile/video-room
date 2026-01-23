import { useEffect, useRef, useCallback, useState } from 'react'
import type { VideoStateInfo } from '../../shared/ws-types'

// YouTube IFrame API types
declare global {
  interface Window {
    YT: typeof YT
    onYouTubeIframeAPIReady: () => void
  }
}

declare namespace YT {
  const PlayerState: {
    UNSTARTED: number
    ENDED: number
    PLAYING: number
    PAUSED: number
    BUFFERING: number
    CUED: number
  }

  interface PlayerOptions {
    height?: string | number
    width?: string | number
    videoId?: string
    playerVars?: {
      autoplay?: 0 | 1
      controls?: 0 | 1
      rel?: 0 | 1
      modestbranding?: 0 | 1
      enablejsapi?: 0 | 1
      origin?: string
      cc_load_policy?: 0 | 1
    }
    events?: {
      onReady?: (event: PlayerEvent) => void
      onStateChange?: (event: OnStateChangeEvent) => void
      onError?: (event: OnErrorEvent) => void
    }
  }

  interface PlayerEvent {
    target: Player
  }

  interface OnStateChangeEvent {
    data: number
    target: Player
  }

  interface OnErrorEvent {
    data: number
    target: Player
  }

  class Player {
    constructor(elementId: string | HTMLElement, options: PlayerOptions)
    loadVideoById(videoId: string, startSeconds?: number): void
    cueVideoById(videoId: string, startSeconds?: number): void
    playVideo(): void
    pauseVideo(): void
    seekTo(seconds: number, allowSeekAhead?: boolean): void
    setVolume(volume: number): void
    getVolume(): number
    mute(): void
    unMute(): void
    isMuted(): boolean
    setPlaybackRate(rate: number): void
    getPlaybackRate(): number
    getCurrentTime(): number
    getDuration(): number
    getPlayerState(): number
    getOption(module: string, option: string): unknown
    setOption(module: string, option: string, value: unknown): void
    destroy(): void
  }
}

// Error codes from YouTube IFrame API with human-readable messages
const YOUTUBE_ERRORS: Record<number, { title: string; message: string }> = {
  2: {
    title: 'Invalid Video',
    message: 'The video ID is invalid. Please check the URL and try again.',
  },
  5: {
    title: 'Playback Blocked',
    message: 'This video cannot be played in an embedded player. Try watching it directly on YouTube.',
  },
  100: {
    title: 'Video Not Found',
    message: 'The video was not found. It may have been removed or set to private.',
  },
  101: {
    title: 'Embedding Disabled',
    message: 'The video owner has disabled embedding. Try watching it directly on YouTube.',
  },
  150: {
    title: 'Embedding Disabled',
    message: 'The video owner has disabled embedding. Try watching it directly on YouTube.',
  },
}

function getYouTubeError(code: number): { title: string; message: string } {
  return YOUTUBE_ERRORS[code] || {
    title: 'Playback Error',
    message: 'An error occurred while playing the video. Please try a different video.',
  }
}

interface YouTubePlayerProps {
  videoState: VideoStateInfo | null
  onPlay?: (time: number) => void
  onPause?: (time: number) => void
  onSeek?: (time: number) => void
  onRateChange?: (rate: number) => void
  onVolumeChange?: (volume: number) => void
  onMuteChange?: (muted: boolean) => void
  onError?: (message: string) => void
}

let apiLoaded = false
let apiLoading = false
let apiLoadFailed = false
const apiReadyCallbacks: ((error?: Error) => void)[] = []

function loadYouTubeAPI(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (apiLoaded) {
      resolve()
      return
    }

    if (apiLoadFailed) {
      reject(new Error('YouTube API failed to load'))
      return
    }

    apiReadyCallbacks.push((error) => {
      if (error) reject(error)
      else resolve()
    })

    if (apiLoading) {
      return
    }

    apiLoading = true

    // Set up the callback before loading the script
    window.onYouTubeIframeAPIReady = () => {
      apiLoaded = true
      apiLoading = false
      apiReadyCallbacks.forEach((cb) => cb())
      apiReadyCallbacks.length = 0
    }

    // Load the IFrame API script
    const script = document.createElement('script')
    script.src = 'https://www.youtube.com/iframe_api'
    script.async = true
    script.onerror = () => {
      apiLoading = false
      apiLoadFailed = true
      const error = new Error('Failed to load YouTube API')
      apiReadyCallbacks.forEach((cb) => cb(error))
      apiReadyCallbacks.length = 0
    }
    document.head.appendChild(script)
  })
}

interface ErrorState {
  title: string
  message: string
}

export function YouTubePlayer({
  videoState,
  onPlay,
  onPause,
  onSeek,
  onRateChange,
  onVolumeChange,
  onMuteChange,
  onError,
}: YouTubePlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const playerRef = useRef<YT.Player | null>(null)
  const [error, setError] = useState<ErrorState | null>(null)
  const [isReady, setIsReady] = useState(false)
  const isInternalAction = useRef(false)
  const currentVideoId = useRef<string | null>(null)
  const lastKnownTime = useRef<number>(0)
  const seekCheckInterval = useRef<ReturnType<typeof setInterval> | null>(null)

  const handleError = useCallback(
    (errorCode: number) => {
      const errorDetails = getYouTubeError(errorCode)
      setError(errorDetails)
      onError?.(errorDetails.message)
    },
    [onError]
  )

  const clearError = useCallback(() => {
    setError(null)
  }, [])

  // Initialize YouTube player
  useEffect(() => {
    let mounted = true
    let lastVolume = 100
    let lastMuted = false
    let lastRate = 1

    async function initPlayer() {
      try {
        await loadYouTubeAPI()
      } catch (err) {
        if (mounted) {
          setError({
            title: 'API Load Error',
            message: 'Failed to load YouTube player. Please refresh the page.',
          })
        }
        return
      }
      if (!mounted || !containerRef.current) return

      // Create a unique ID for this player instance
      const playerId = `yt-player-${Date.now()}`
      const playerDiv = document.createElement('div')
      playerDiv.id = playerId
      containerRef.current.appendChild(playerDiv)

      playerRef.current = new window.YT.Player(playerId, {
        height: '100%',
        width: '100%',
        playerVars: {
          autoplay: 0,
          controls: 1,
          rel: 0,
          modestbranding: 1,
          enablejsapi: 1,
          origin: window.location.origin,
        },
        events: {
          onReady: () => {
            if (mounted) {
              setIsReady(true)
              // Start polling for user-initiated changes
              seekCheckInterval.current = setInterval(() => {
                if (!playerRef.current || isInternalAction.current) return
                const player = playerRef.current
                const playerState = player.getPlayerState()

                // Only check if video is playing or paused
                if (playerState !== window.YT.PlayerState.PLAYING &&
                    playerState !== window.YT.PlayerState.PAUSED) {
                  return
                }

                // Check for seek (jump more than 1.5 seconds from expected position)
                const currentTime = player.getCurrentTime()
                const expectedTime = lastKnownTime.current + 0.5 // 500ms interval
                if (Math.abs(currentTime - expectedTime) > 1.5 && Math.abs(currentTime - lastKnownTime.current) > 1.5) {
                  onSeek?.(currentTime)
                }
                lastKnownTime.current = currentTime

                // Check for volume changes
                const currentVolume = player.getVolume()
                if (currentVolume !== lastVolume) {
                  lastVolume = currentVolume
                  onVolumeChange?.(currentVolume)
                }

                // Check for mute changes
                const currentMuted = player.isMuted()
                if (currentMuted !== lastMuted) {
                  lastMuted = currentMuted
                  onMuteChange?.(currentMuted)
                }

                // Check for playback rate changes
                const currentRate = player.getPlaybackRate()
                if (currentRate !== lastRate) {
                  lastRate = currentRate
                  onRateChange?.(currentRate)
                }
              }, 500)
            }
          },
          onStateChange: (event) => {
            if (!mounted) return

            // If this state change is from our own API call, ignore it
            if (isInternalAction.current) {
              return
            }

            // User interacted with the player directly
            const currentTime = event.target.getCurrentTime()
            if (event.data === window.YT.PlayerState.PLAYING) {
              onPlay?.(currentTime)
            } else if (event.data === window.YT.PlayerState.PAUSED) {
              onPause?.(currentTime)
            }
          },
          onError: (event) => {
            if (!mounted) return
            handleError(event.data)
          },
        },
      })
    }

    initPlayer()

    return () => {
      mounted = false
      if (seekCheckInterval.current) {
        clearInterval(seekCheckInterval.current)
        seekCheckInterval.current = null
      }
      if (playerRef.current) {
        playerRef.current.destroy()
        playerRef.current = null
      }
    }
  }, [handleError, onPause, onPlay, onSeek, onVolumeChange, onMuteChange, onRateChange])

  // Sync video state to player
  useEffect(() => {
    if (!isReady || !playerRef.current) return

    const player = playerRef.current

    // Handle video change
    if (videoState?.videoId && videoState.videoId !== currentVideoId.current) {
      clearError()
      currentVideoId.current = videoState.videoId
      isInternalAction.current = true
      player.loadVideoById(videoState.videoId, videoState.currentTime)
      setTimeout(() => {
        isInternalAction.current = false
      }, 500)
    } else if (!videoState?.videoId && currentVideoId.current) {
      // No video set, clear the current video
      currentVideoId.current = null
    }
  }, [isReady, videoState?.videoId, videoState?.currentTime, clearError])

  // Sync playback state (play/pause)
  useEffect(() => {
    if (!isReady || !playerRef.current || !videoState?.videoId) return

    const player = playerRef.current
    const playerState = player.getPlayerState()

    isInternalAction.current = true

    if (videoState.isPlaying && playerState !== window.YT.PlayerState.PLAYING) {
      player.playVideo()
    } else if (
      !videoState.isPlaying &&
      playerState === window.YT.PlayerState.PLAYING
    ) {
      player.pauseVideo()
    }

    setTimeout(() => {
      isInternalAction.current = false
    }, 300)
  }, [isReady, videoState?.isPlaying, videoState?.videoId])

  // Sync volume and mute
  useEffect(() => {
    if (!isReady || !playerRef.current) return

    const player = playerRef.current

    if (videoState?.muted !== undefined) {
      if (videoState.muted && !player.isMuted()) {
        player.mute()
      } else if (!videoState.muted && player.isMuted()) {
        player.unMute()
      }
    }

    if (
      videoState?.volume !== undefined &&
      player.getVolume() !== videoState.volume
    ) {
      player.setVolume(videoState.volume)
    }
  }, [isReady, videoState?.volume, videoState?.muted])

  // Sync playback rate
  useEffect(() => {
    if (!isReady || !playerRef.current || !videoState?.playbackRate) return

    const player = playerRef.current
    if (player.getPlaybackRate() !== videoState.playbackRate) {
      player.setPlaybackRate(videoState.playbackRate)
    }
  }, [isReady, videoState?.playbackRate])

  // Sync captions
  useEffect(() => {
    if (!isReady || !playerRef.current) return

    const player = playerRef.current

    // YouTube API uses 'captions' module for caption control
    if (videoState?.captionsEnabled !== undefined) {
      const currentCaptions = player.getOption('captions', 'track')
      if (videoState.captionsEnabled && !currentCaptions) {
        player.setOption('captions', 'reload', true)
      } else if (!videoState.captionsEnabled && currentCaptions) {
        player.setOption('captions', 'track', {})
      }
    }
  }, [isReady, videoState?.captionsEnabled])

  // Handle seek from sync (when server state has significantly different time)
  useEffect(() => {
    if (!isReady || !playerRef.current || !videoState?.videoId) return

    const player = playerRef.current
    const currentTime = player.getCurrentTime()

    // Calculate target time accounting for elapsed time since server update
    let targetTime = videoState.currentTime
    if (videoState.isPlaying && videoState.lastUpdateTs) {
      const elapsedSinceUpdate = (Date.now() - videoState.lastUpdateTs) / 1000
      targetTime += elapsedSinceUpdate
    }

    // Only seek if difference is more than 2 seconds to avoid constant adjustments
    if (Math.abs(currentTime - targetTime) > 2) {
      isInternalAction.current = true
      player.seekTo(targetTime, true)
      setTimeout(() => {
        isInternalAction.current = false
      }, 300)
    }
  }, [isReady, videoState?.currentTime, videoState?.videoId, videoState?.isPlaying, videoState?.lastUpdateTs])

  return (
    <div className="relative w-full h-full">
      <div
        ref={containerRef}
        className="w-full h-full"
        style={{ minHeight: '300px' }}
      />
      {!videoState?.videoId && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted">
          <p className="text-muted-foreground">No video selected</p>
        </div>
      )}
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
