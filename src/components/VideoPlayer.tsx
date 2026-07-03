import type { VideoStateInfo } from '../../shared/ws-types'
import { YouTubePlayer } from './YouTubePlayer'
import { DirectVideoPlayer } from './DirectVideoPlayer'

interface VideoPlayerProps {
  videoState: VideoStateInfo | null
  /** When true, playback controls are locked for this user (admin lock, non-admin viewer) */
  controlsLocked?: boolean
  /** Per-user local volume (0-100) */
  volume?: number
  /** Per-user local mute state */
  muted?: boolean
  onPlay?: (time: number) => void
  onPause?: (time: number) => void
  onSeek?: (time: number) => void
  onRateChange?: (rate: number) => void
  onError?: (message: string) => void
}

export function VideoPlayer({
  videoState,
  controlsLocked = false,
  volume,
  muted,
  onPlay,
  onPause,
  onSeek,
  onRateChange,
  onError,
}: VideoPlayerProps) {
  // Determine which player to render based on video type
  const videoType = videoState?.videoType ?? null
  const hasYouTubeVideo = videoType === 'youtube' && videoState?.videoId
  const hasDirectVideo = videoType === 'direct' && videoState?.videoUrl

  let player: React.ReactNode

  if (hasYouTubeVideo) {
    player = (
      <YouTubePlayer
        videoState={videoState}
        volume={volume}
        muted={muted}
        onPlay={onPlay}
        onPause={onPause}
        onSeek={onSeek}
        onRateChange={onRateChange}
        onError={onError}
      />
    )
  } else if (hasDirectVideo) {
    player = (
      <DirectVideoPlayer
        videoState={videoState}
        volume={volume}
        muted={muted}
        onPlay={onPlay}
        onPause={onPause}
        onSeek={onSeek}
        onRateChange={onRateChange}
        onError={onError}
      />
    )
  } else {
    // No video state - show placeholder
    return (
      <div className="relative w-full h-full bg-muted flex items-center justify-center" style={{ minHeight: '300px' }}>
        <p className="text-muted-foreground">No video selected</p>
      </div>
    )
  }

  // Always render the player inside the same wrapper so toggling the lock only
  // adds/removes the overlay shield. Changing the root element type (e.g. Fragment
  // vs div) would force React to unmount and remount the player, which triggers a
  // fresh loadVideoById() and auto-plays a paused video on lock/unlock.
  //
  // When locked, overlay a transparent shield that blocks transport interactions
  // (play/pause/seek/rate) while still allowing the player to render. Volume is
  // adjusted via the per-user control outside this overlay.
  return (
    <div className="relative w-full h-full">
      {player}
      {controlsLocked && (
        <div
          className="absolute inset-0 z-10 cursor-not-allowed"
          aria-hidden="true"
          title="Playback is locked by an admin"
        />
      )}
    </div>
  )
}
