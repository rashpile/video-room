## 1. Backend Changes
- [x] 1.1 Extend `createRoom` in `room-store.ts` to accept optional initial video URL/ID
- [x] 1.2 Update `POST /api/rooms` endpoint to accept `videoUrl` parameter
- [x] 1.3 Detect video type (YouTube vs direct) and set initial video state accordingly

## 2. Frontend Changes
- [x] 2.1 Create `/watch` route that accepts `?v=<video-url>` query parameter
- [x] 2.2 Implement auto-room-creation flow: detect video param, create room, redirect to room
- [x] 2.3 Support optional `?passcode=<code>` query parameter for protected rooms
- [x] 2.4 Handle invalid video URLs with clear error message

## 3. Validation
- [x] 3.1 Manual test: YouTube URL via query param creates room with video loaded
- [x] 3.2 Manual test: Direct video URL via query param creates room with video loaded
- [x] 3.3 Manual test: Invalid URL shows appropriate error
- [x] 3.4 Manual test: Passcode parameter creates protected room
