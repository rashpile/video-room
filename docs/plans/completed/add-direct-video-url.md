# See specification here openspec/changes/add-direct-video-url
## 1. Shared Types & Protocol

- [x] 1.1 Extend `VideoStateInfo` in `shared/ws-types.ts` with `videoUrl` and `videoType` fields
- [x] 1.2 Add `SetVideoUrlAction` type to `ActionMessage` union
- [x] 1.3 Add URL validation in `isValidAction()` for `setVideoUrl` action
- [x] 1.4 Export helper to detect video type from user input

## 2. Server Updates

- [x] 2.1 Update `server/types.ts` with new video state fields
- [x] 2.2 Handle `setVideoUrl` action in `server/ws-handler.ts`
- [x] 2.3 Clear `videoId` when setting `videoUrl` and vice versa

## 3. Direct Video Player Component

- [x] 3.1 Create `src/components/DirectVideoPlayer.tsx` using HTML5 video element
- [x] 3.2 Implement play/pause sync with `onPlay`/`onPause` callbacks
- [x] 3.3 Implement seek sync with user-initiated seek detection
- [x] 3.4 Implement playback rate sync
- [x] 3.5 Implement volume/mute sync
- [x] 3.6 Handle video load errors with user-friendly messages
- [x] 3.7 Show loading state during buffering

## 4. Video Player Wrapper

- [x] 4.1 Create `src/components/VideoPlayer.tsx` that switches between YouTube and Direct players
- [x] 4.2 Pass through all callbacks to the active player
- [x] 4.3 Handle "no video" state

## 5. Room Page Integration

- [x] 5.1 Update `Room.tsx` to use the new `VideoPlayer` wrapper
- [x] 5.2 Modify `extractVideoId()` to return video type detection result
- [x] 5.3 Update `handleVideoSubmit()` to dispatch correct action based on video type
- [x] 5.4 Update input placeholder to indicate both YouTube and direct URLs are supported

## 6. Manual Testing

- [x] 6.1 Test YouTube video loading still works
- [x] 6.2 Test direct MP4 URL loading
- [x] 6.3 Test direct WebM URL loading
- [x] 6.4 Test play/pause sync across 2 participants with direct video
- [x] 6.5 Test seek sync across 2 participants with direct video
- [x] 6.6 Test switching from YouTube to direct video
- [x] 6.7 Test switching from direct video to YouTube
- [x] 6.8 Test CORS error handling (use a blocked URL)
- [x] 6.9 Test invalid URL error handling
