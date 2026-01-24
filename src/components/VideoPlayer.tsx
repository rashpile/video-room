import type { VideoStateInfo } from '../../shared/ws-types'
import { YouTubePlayer } from './YouTubePlayer'
import { DirectVideoPlayer } from './DirectVideoPlayer'

interface VideoPlayerProps {
  videoState: VideoStateInfo | null
  onPlay?: (time: number) => void
  onPause?: (time: number) => void
  onSeek?: (time: number) => void
  onRateChange?: (rate: number) => void
  onVolumeChange?: (volume: number) => void
  onMuteChange?: (muted: boolean) => void
  onError?: (message: string) => void
}

export function VideoPlayer({
  videoState,
  onPlay,
  onPause,
  onSeek,
  onRateChange,
  onVolumeChange,
  onMuteChange,
  onError,
}: VideoPlayerProps) {
  // Determine which player to render based on video type
  const videoType = videoState?.videoType ?? null
  const hasYouTubeVideo = videoType === 'youtube' && videoState?.videoId
  const hasDirectVideo = videoType === 'direct' && videoState?.videoUrl

  // Render YouTube player for YouTube videos
  if (hasYouTubeVideo) {
    return (
      <YouTubePlayer
        videoState={videoState}
        onPlay={onPlay}
        onPause={onPause}
        onSeek={onSeek}
        onRateChange={onRateChange}
        onVolumeChange={onVolumeChange}
        onMuteChange={onMuteChange}
        onError={onError}
      />
    )
  }

  // Render Direct player for direct video URLs
  if (hasDirectVideo) {
    return (
      <DirectVideoPlayer
        videoState={videoState}
        onPlay={onPlay}
        onPause={onPause}
        onSeek={onSeek}
        onRateChange={onRateChange}
        onVolumeChange={onVolumeChange}
        onMuteChange={onMuteChange}
        onError={onError}
      />
    )
  }

  // No video state - show placeholder
  return (
    <div className="relative w-full h-full bg-muted flex items-center justify-center" style={{ minHeight: '300px' }}>
      <p className="text-muted-foreground">No video selected</p>
    </div>
  )
}
