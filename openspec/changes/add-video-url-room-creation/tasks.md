## 1. Backend Changes
- [ ] 1.1 Extend `createRoom` in `room-store.ts` to accept optional initial video URL/ID
- [ ] 1.2 Update `POST /api/rooms` endpoint to accept `videoUrl` parameter
- [ ] 1.3 Detect video type (YouTube vs direct) and set initial video state accordingly

## 2. Frontend Changes
- [ ] 2.1 Create `/watch` route that accepts `?v=<video-url>` query parameter
- [ ] 2.2 Implement auto-room-creation flow: detect video param, create room, redirect to room
- [ ] 2.3 Support optional `?passcode=<code>` query parameter for protected rooms
- [ ] 2.4 Handle invalid video URLs with clear error message

## 3. Validation
- [ ] 3.1 Manual test: YouTube URL via query param creates room with video loaded
- [ ] 3.2 Manual test: Direct video URL via query param creates room with video loaded
- [ ] 3.3 Manual test: Invalid URL shows appropriate error
- [ ] 3.4 Manual test: Passcode parameter creates protected room
