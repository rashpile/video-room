# Plan: Add Video URL Query Parameter for Room Creation

Enable external systems to open videos directly in watch-together mode via URL query parameters. A single shareable link like `/watch?v=<video-url>` creates a room with the video pre-loaded.

## Validation Commands
- `npm run build`
- `npm run typecheck`

### Task 1: Extend backend room creation to accept initial video

Update the room creation API to accept an optional video URL/ID parameter that pre-loads the video when the room is created.

- [x] Extend `createRoom` in `server/room-store.ts` to accept optional `initialVideoUrl` parameter
- [x] Use `detectVideoType` from `shared/ws-types.ts` to determine if it's YouTube or direct URL
- [x] Set initial video state (videoId/videoUrl/videoType) based on detected type
- [x] Update `POST /api/rooms` endpoint in `server/index.ts` to accept `videoUrl` in request body
- [x] Update `CreateRoomResponse` type in `src/lib/api.ts` if needed

### Task 2: Create Watch page with auto-room-creation flow

Create a new `/watch` route that reads the video URL from query params, creates a room via API, and redirects to it.

- [ ] Create `src/pages/Watch.tsx` component
- [ ] Read `v` query parameter for video URL and `passcode` for optional room protection
- [ ] If `v` parameter missing, redirect to landing page
- [ ] Call `createRoom` API with video URL and optional passcode
- [ ] On success, redirect to `/room/:roomId`
- [ ] On error (invalid URL), display error message with option to go to landing page
- [ ] Add `/watch` route to `src/App.tsx`

### Task 3: Update API client for video URL room creation

Extend the frontend API client to support passing video URL when creating a room.

- [ ] Update `createRoom` function in `src/lib/api.ts` to accept optional `videoUrl` parameter
- [ ] Update request body to include `videoUrl` when provided
