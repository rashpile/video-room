# Change: Add External Subtitles for YouTube Videos

## Why
Users need to watch YouTube videos with subtitles in languages that may not be available through YouTube's built-in captions. External subtitles allow showing up to 2 subtitle tracks simultaneously (e.g., original + translation) and support custom subtitle sources. This is especially important for language learning and accessibility.

## What Changes
- Add a CC button with language selection menu (English, Russian, Romanian)
- Fetch subtitles from external API (`services.rashpile.net/yt`) based on YouTube video URL
- Render subtitles as overlay on top of video player
- Support displaying up to 2 subtitle languages simultaneously (top + bottom positioning)
- Implement custom fullscreen mode to ensure subtitles remain visible on iOS/iPadOS
- Provide fallback to native fullscreen with warning about subtitle visibility

## Impact
- Affected specs: subtitles (new capability)
- Affected code:
  - `src/components/YouTubePlayer.tsx` - Add subtitle overlay and fullscreen handling
  - `src/components/` - New `SubtitleOverlay.tsx` and `SubtitleMenu.tsx` components
  - `server/index.ts` - Add subtitle proxy endpoint to avoid CORS issues
  - `shared/ws-types.ts` - Add subtitle state to video sync (optional, for shared subtitle selection)
  - Environment: Add `SUBTITLE_URL` and `PAKO_SERVICES_KEY` configuration
