# Change: Add Video URL Query Parameter for Room Creation

## Why
External systems (bookmarklets, browser extensions, other apps) need to open videos directly in watch-together mode without requiring users to manually create a room and paste a video URL. A single shareable link with the video embedded enables one-click room creation.

## What Changes
- Add a new frontend route that accepts a video URL as a query parameter
- When accessed, automatically create a room and redirect with the video pre-loaded
- Support both YouTube URLs/IDs and direct video URLs
- Preserve optional passcode functionality via query parameter

## Impact
- Affected specs: room-creation (new capability)
- Affected code:
  - `src/App.tsx` - Add new route
  - `src/pages/` - New page component or Landing page modification
  - `src/lib/api.ts` - Extend room creation to accept initial video
  - `server/index.ts` - Extend POST /api/rooms endpoint
  - `server/room-store.ts` - Accept initial video state on room creation
