## 1. Config & dependency
- [x] 1.1 Add `yaml` dependency to package.json
- [x] 1.2 Create `server/config.ts` (load YAML, normalize admins, `isAdminEmail`)
- [x] 1.3 Add `config.example.yaml`; gitignore `config.yaml`

## 2. Shared types & validation
- [x] 2.1 Add `isAdmin` to `ParticipantInfo`; add `controlLocked`/`isAdmin` to `JoinedMessage`
- [x] 2.2 Add `setControlLock` and `kick` client messages + `controlLockChanged` server message
- [x] 2.3 Remove `setVolume`/`setMute` actions and `volume`/`muted` from shared video state
- [x] 2.4 Add `NOT_ADMIN`, `CONTROL_LOCKED`, `KICKED` error codes; update validators

## 3. Server state
- [x] 3.1 Extend `Participant` (email, isAdmin) and `RoomState` (controlLocked, blocklists) in types.ts
- [x] 3.2 Update `room-store.ts`: addParticipant signature, lock get/set, kick + block, drop volume/mute from default state

## 4. Server handlers
- [x] 4.1 Capture identity from upgrade request/env in `handleConnection`
- [x] 4.2 Enforce blocklist + use header username in `handleJoin`; include lock state & isAdmin
- [x] 4.3 Enforce lock in `handleAction`; remove volume/mute handling
- [x] 4.4 Add `setControlLock` and `kick` handlers (admin-only)
- [x] 4.5 Add `GET /api/me`; pass request to `handleConnection` in index.ts

## 5. Client
- [x] 5.1 useWebSocket: track `isAdmin`/`controlLocked`, handle new messages, add lock/kick senders
- [x] 5.2 Room.tsx: `/api/me` auth flow (skip name form), admin panel (lock toggle + kick), golden highlight, disable controls when locked
- [x] 5.3 Players: make volume/mute local; remove synced volume/mute props

## 6. Verify
- [x] 6.1 `openspec validate add-admin-controls --strict --no-interactive`
- [x] 6.2 `npm run build` (tsc + vite) passes
</content>
