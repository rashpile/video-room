# Change: Add Direct Video URL Support

## Why

Users currently can only watch YouTube videos together. Adding support for direct video URLs (mp4, webm, etc.) expands the service to any publicly accessible video file, enabling use cases like:
- Watching self-hosted content
- Streaming from CDNs
- Sharing video files from cloud storage

## What Changes

- Add a native HTML5 video player component alongside the existing YouTube player
- Extend video state to track video source type (YouTube vs direct URL)
- Modify the "Load Video" input to detect and route URLs appropriately
- Update WebSocket protocol to support direct URL video sources
- Synchronize HTML5 video playback (play/pause/seek/rate) across participants

## Impact

- Affected specs: `video-playback` (new capability)
- Affected code:
  - `shared/ws-types.ts` - Add URL-based video action
  - `server/ws-handler.ts` - Validate direct URLs
  - `src/components/YouTubePlayer.tsx` - Refactor or create sibling component
  - `src/pages/Room.tsx` - Route between YouTube and direct video players
