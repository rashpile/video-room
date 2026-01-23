# Plan: Watch Together Web App
## Specification
./llm.txt
## Validation Commands
- `npm run dev`
- `npm run server`
- Manual testing via Chrome DevTools MCP

### Task 1: Project setup
- [x] Initialize Vite + React (TypeScript)
- [x] Setup Express + ws server
- [x] Configure Vite proxy for WebSocket
- [x] Setup shadcn/ui with dark theme

### Task 2: Room lifecycle
- [ ] Implement room creation endpoint
- [ ] Generate shareable room links
- [ ] Enforce max 5 participants
- [ ] Implement 15 min TTL cleanup

### Task 3: Join flow
- [ ] Display name input
- [ ] Optional passcode validation
- [ ] Error states (room full, invalid, expired)

### Task 4: WebSocket protocol
- [ ] Define message schema
- [ ] Implement join/leave handling
- [ ] Implement state broadcast
- [ ] Implement last-write-wins arbitration

### Task 5: Host management
- [ ] Assign host on room creation
- [ ] Promote new host on disconnect
- [ ] Show host indicator in UI

### Task 6: YouTube integration
- [ ] Integrate YouTube IFrame Player API
- [ ] Load video by ID
- [ ] Handle embed/playback errors

### Task 7: Playback synchronization
- [ ] Sync play/pause
- [ ] Sync seek
- [ ] Sync playback rate
- [ ] Sync volume/mute
- [ ] Sync captions
- [ ] Resync on join/reconnect

### Task 8: Reactions
- [ ] Define fixed emoji set
- [ ] Broadcast reactions via WS
- [ ] Render reaction overlay/feed

### Task 9: Participant list
- [ ] Show connected users
- [ ] Update on join/leave
- [ ] Highlight host

### Task 10: YouTube search (optional)
- [ ] Integrate YouTube Data API
- [ ] Render search results
- [ ] Replace current video on select
- [ ] Hide feature if API key missing

### Task 11: Connection robustness
- [ ] Auto-reconnect logic (5 retries)
- [ ] State re-sync after reconnect
- [ ] Disconnected UI state

### Task 12: Error handling
- [ ] Invalid room
- [ ] Wrong passcode
- [ ] Room full
- [ ] YouTube playback blocked

### Task 13: Documentation
- [ ] README with setup steps
- [ ] Env var documentation
- [ ] Manual test checklist
