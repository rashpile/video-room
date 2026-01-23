Consolidated technical specification (local-dev prototype)

Overview

A web-based “watch together” service with a modern dark UI that allows up to 5 guests to watch YouTube together. Users join via shareable room link, provide a display name, and can optionally be gated by a room passcode. Playback is synchronized with a host-based tie-breaker and server-side last-write-wins arbitration. Uses the YouTube IFrame Player API.

Core user flows
	1.	Landing
	•	Create room (optional passcode).
	2.	Join room via link
	•	Prompt for display name.
	•	If room has passcode, prompt for passcode.
	3.	Room
	•	Embedded YouTube player (IFrame Player API).
	•	Controls: play/pause, seek, playback rate, volume/mute, captions, change video.
	•	Participant list (names) and host indicator.
	•	Emoji reactions (fixed set; no chat).
	•	Optional YouTube search/browse UI (lowest priority); selecting a result replaces current video for all.

Room model
	•	Ephemeral rooms with TTL persistence: room state persists for 15 minutes after the last participant disconnects, then expires.
	•	Max participants: 5 concurrent users.
	•	Host
	•	A designated host exists for tie-breaking.
	•	If host disconnects, server promotes another connected participant (e.g., first joiner remaining or deterministic order).

Synchronization and conflict resolution
	•	Authoritative server via WebSocket.
	•	Any participant can control playback and change video.
	•	Conflict rule: last-write-wins based on server timestamp/order.
	•	Latency tolerance: ~1 second acceptable for action propagation.
	•	Sync strategy: to be refined during manual testing (e.g., event-driven + periodic drift correction as needed).

YouTube integration
	•	Use YouTube IFrame Player API for playback control/state.
	•	Video selection methods:
	•	Paste/select a YouTube video (via in-app search when configured).
	•	If a video cannot be embedded/played, show a human-readable error message.
	•	Search
	•	Uses official YouTube Data API when configured (API key via env).
	•	If not configured, hide/disable search and continue without it (no scraping).

Reactions
	•	Fixed emoji set.
	•	No explicit rate limit required (prototype); implement basic server-side sanity checks if desired.

Security / access control
	•	Join is via unlisted share link.
	•	Optional room passcode set at room creation; if set, required to join.

Connection robustness
	•	Client auto-reconnect with up to 5 retries, then show a disconnected state with manual retry option.
	•	On reconnect, client requests current room state and re-syncs player.

Non-functional constraints
	•	Local-dev prototype only.
	•	Simple infrastructure:
	•	Vite + React (TypeScript recommended) frontend.
	•	Express + ws backend.
	•	In-memory room/state store (no Redis).

UI/UX requirements
	•	Component system: shadcn/ui.
	•	Theme: dark.
	•	Responsive layout:
	•	Video as primary content.
	•	Secondary panels for participants, reactions, and (optional, low priority) search.
	•	Clear error states: invalid room, room full, wrong passcode, YouTube playback/embed failure, disconnected WS.

Testing approach
	•	Manual testing driven via Chrome DevTools MCP workflow (no automated tests required for now).

⸻

Agent-ready development prompt

Build a local-development prototype of a web watch-together service for synchronized YouTube playback.

Goal

Implement a responsive, dark-themed web app where up to 5 guest users can join a shared room via link, enter a display name, optionally enter a room passcode, and watch a YouTube video together with synchronized controls. Use a server-authoritative realtime channel.

Tech stack
	•	Frontend: Vite + React (prefer TypeScript).
	•	UI: shadcn/ui, dark theme, responsive.
	•	Backend: Express with WebSocket (ws).
	•	Storage: in-memory room store (prototype).
	•	YouTube playback: YouTube IFrame Player API.
	•	Optional search: YouTube Data API v3 (official). If API key not configured, disable/hide search gracefully.

Core features
	1.	Landing / Create room
	•	Button to create a room.
	•	Optional passcode input at creation.
	•	Returns a shareable room URL.
	2.	Join room
	•	Collect display name.
	•	If room has passcode, request passcode and validate.
	•	Enforce max 5 participants; show “Room full.”
	3.	Room screen
	•	YouTube player (IFrame API).
	•	Controls to synchronize:
	•	play/pause
	•	seek
	•	playback rate
	•	volume/mute
	•	captions on/off (or track selection if feasible via API)
	•	change current video ID
	•	Participant list with names and host indicator.
	•	Emoji reactions (fixed set); broadcast reactions to all clients (visual overlay or small feed; pick one simple approach).
	•	Optional search UI (lowest priority):
	•	Search shows thumbnail, title, channel.
	•	Selecting a result replaces the current video for all participants.
	•	If not configured, hide/disable with no errors.

Realtime, state, and arbitration
	•	WebSocket server is authoritative.
	•	Any participant may issue control actions.
	•	Conflicts resolved with last-write-wins (server timestamp/order).
	•	Host exists for tie-breaking semantics and UI:
	•	Assign host on room creation / first join.
	•	If host disconnects, promote another connected participant deterministically.
	•	Latency tolerance: within ~1 second.
	•	Sync approach:
	•	Implement event-based sync for actions.
	•	Add a simple resync on join/reconnect:
	•	server sends authoritative state (videoId, isPlaying, currentTime, playbackRate, volume, muted, captions state).
	•	Leave drift-correction strategy modular so it can be improved during manual tests.

Room lifecycle
	•	Rooms are ephemeral with TTL:
	•	When last participant leaves, keep room state for 15 minutes, then delete.
	•	If a participant joins during TTL, room resumes.
	•	In-memory timers are acceptable.

Connection robustness
	•	Client auto-reconnect on WS drop with up to 5 retries.
	•	On reconnect, request full room state and re-apply to player.
	•	After retries exhausted, show a disconnected UI with manual retry.

Validation and error handling
	•	Invalid/expired room -> friendly error page.
	•	Wrong passcode -> clear message, allow retry.
	•	Room full -> clear message.
	•	YouTube embed/playback failure -> human-readable message (e.g., “This video cannot be played in an embedded player.”).
	•	Guard against malformed WS messages; use schema validation (lightweight).

Suggested data structures (guidance)
	•	RoomState:
	•	roomId, passcodeHash/clear (prototype ok), hostClientId
	•	participants: [{clientId, name, lastSeen}]
	•	video: {videoId, isPlaying, currentTime, playbackRate, volume, muted, captionsEnabled, lastUpdateTs}
	•	expiresAt / ttlTimer
	•	WS message types:
	•	client->server: join, leave, action(play/pause/seek/setRate/setVolume/setMute/setCaptions/setVideo), reaction, requestState
	•	server->client: joined(state+yourClientId), stateUpdate, participantUpdate, reaction, error

Deliverables
	•	Running local prototype:
	•	npm install, npm run dev for frontend, npm run server for backend (or single command with concurrently).
	•	Vite proxy to backend for WS endpoint config simplicity.
	•	Clear README:
	•	how to set YOUTUBE_API_KEY (optional)
	•	how to run both services
	•	known limitations and manual test checklist
	•	Clean, minimal UI with shadcn components.

Non-goals (for this iteration)
	•	Accounts/auth.
	•	Persistent database/Redis.
	•	Chat or voice/video calls.
	•	Playlist/queue.

Implement end-to-end functionality with pragmatic choices; keep the architecture modular for future upgrades (drift correction, persistence, production deployment).
