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
- [x] Implement room creation endpoint
- [x] Generate shareable room links
- [x] Enforce max 5 participants
- [x] Implement 15 min TTL cleanup

### Task 3: Join flow
- [x] Display name input
- [x] Optional passcode validation
- [x] Error states (room full, invalid, expired)

### Task 4: WebSocket protocol
- [x] Define message schema
- [x] Implement join/leave handling
- [x] Implement state broadcast
- [x] Implement last-write-wins arbitration

### Task 5: Host management
- [x] Assign host on room creation
- [x] Promote new host on disconnect
- [x] Show host indicator in UI

### Task 6: YouTube integration
- [x] Integrate YouTube IFrame Player API
- [x] Load video by ID
- [x] Handle embed/playback errors

### Task 7: Playback synchronization
- [x] Sync play/pause
- [x] Sync seek
- [x] Sync playback rate
- [x] Sync volume/mute
- [x] Sync captions
- [x] Resync on join/reconnect

### Task 8: Reactions
- [x] Define fixed emoji set
- [x] Broadcast reactions via WS
- [x] Render reaction overlay/feed
- [x] Test current state with chrome devtool mcp

### Task 9: Participant list
- [x] Show connected users
- [x] Update on join/leave
- [x] Highlight host

### Task 10: YouTube search (optional)
- [x] Integrate YouTube Data API
- [x] Render search results
- [x] Replace current video on select
- [x] Hide feature if API key missing
- [x] Test current state with chrome devtool mcp


### Task 11: Connection robustness
- [x] Auto-reconnect logic (5 retries)
- [x] State re-sync after reconnect
- [x] Disconnected UI state

### Task 12: Error handling
- [ ] Invalid room
- [ ] Wrong passcode
- [ ] Room full
- [ ] YouTube playback blocked

### Task 13: Documentation
- [ ] README with setup steps
- [ ] Env var documentation
- [ ] Manual test checklist
