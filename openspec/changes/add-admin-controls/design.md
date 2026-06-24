## Context
The app has no identity or privilege model: any participant controls playback, and volume
is (oddly) part of synced room state. We are adding admins defined in a YAML config,
identified by proxy-injected headers, with powers to lock playback and kick users.

## Goals / Non-Goals
- Goals: server-trusted admin status; golden highlight; playback lock; kick + rejoin block;
  config.yaml; per-user volume.
- Non-Goals: migrating existing env-based config into YAML; persistent bans across room
  re-creation; full session auth; admin management UI.

## Decisions
- **Identity is server-derived, never client-supplied.** Headers are read at WS connect
  (from the upgrade request) and on REST requests. The client cannot assert admin status;
  it only learns it from the server (`joined` payload, `/api/me`).
- **Volume/mute become client-local.** Removed from shared `VideoState` and from the WS
  action set. This is the cleanest way to satisfy "locked users keep own volume" and matches
  the intuition that volume is a personal preference.
- **Lock is room-level state** (`controlLocked`), toggled by an admin-only `setControlLock`
  action, broadcast via a `controlLockChanged` message and included in `joined`.
- **Kick uses per-room blocklists** (`blockedEmails`, `blockedClientIds`). Email block is
  robust; anonymous clientId block is best-effort (a reconnect yields a new id).
- **config.yaml** parsed once at startup with the `yaml` package into a normalized
  lowercase email `Set`. Missing file is non-fatal.

## Risks / Trade-offs
- Removing synced volume changes existing behavior → acceptable and intended.
- Anonymous kick is weak → documented; authenticated deployments (the real use case) are
  robust because email-based blocking is stable.
- `shared/ws-types.js` is a stale, unused compiled artifact (tsx/Vite resolve the `.ts`);
  left untouched to avoid confusion — source of truth is `shared/ws-types.ts`.

## Migration Plan
- Add `yaml` dep; create `config.example.yaml`; gitignore `config.yaml`.
- No data migration (in-memory rooms). Deploy behind a proxy that injects the headers; for
  local dev set `DEV_USER_EMAIL` / `DEV_USER_USERNAME` or run anonymously.

## Open Questions
- None blocking.
</content>
