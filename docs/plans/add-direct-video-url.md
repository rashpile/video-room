# See specification here openspec/changes/add-direct-video-url
## 1. Shared Types & Protocol

- [x] 1.1 Extend `VideoStateInfo` in `shared/ws-types.ts` with `videoUrl` and `videoType` fields
- [x] 1.2 Add `SetVideoUrlAction` type to `ActionMessage` union
- [x] 1.3 Add URL validation in `isValidAction()` for `setVideoUrl` action
- [x] 1.4 Export helper to detect video type from user input

## 2. Server Updates

- [ ] 2.1 Update `server/types.ts` with new video state fields
- [ ] 2.2 Handle `setVideoUrl` action in `server/ws-handler.ts`
- [ ] 2.3 Clear `videoId` when setting `videoUrl` and vice versa

## 3. Direct Video Player Component

- [ ] 3.1 Create `src/components/DirectVideoPlayer.tsx` using HTML5 video element
- [ ] 3.2 Implement play/pause sync with `onPlay`/`onPause` callbacks
- [ ] 3.3 Implement seek sync with user-initiated seek detection
- [ ] 3.4 Implement playback rate sync
- [ ] 3.5 Implement volume/mute sync
- [ ] 3.6 Handle video load errors with user-friendly messages
- [ ] 3.7 Show loading state during buffering

## 4. Video Player Wrapper

- [ ] 4.1 Create `src/components/VideoPlayer.tsx` that switches between YouTube and Direct players
- [ ] 4.2 Pass through all callbacks to the active player
- [ ] 4.3 Handle "no video" state

## 5. Room Page Integration

- [ ] 5.1 Update `Room.tsx` to use the new `VideoPlayer` wrapper
- [ ] 5.2 Modify `extractVideoId()` to return video type detection result
- [ ] 5.3 Update `handleVideoSubmit()` to dispatch correct action based on video type
- [ ] 5.4 Update input placeholder to indicate both YouTube and direct URLs are supported

## 6. Manual Testing

- [ ] 6.1 Test YouTube video loading still works
- [ ] 6.2 Test direct MP4 URL loading
- [ ] 6.3 Test direct WebM URL loading
- [ ] 6.4 Test play/pause sync across 2 participants with direct video
- [ ] 6.5 Test seek sync across 2 participants with direct video
- [ ] 6.6 Test switching from YouTube to direct video
- [ ] 6.7 Test switching from direct video to YouTube
- [ ] 6.8 Test CORS error handling (use a blocked URL)
- [ ] 6.9 Test invalid URL error handling
