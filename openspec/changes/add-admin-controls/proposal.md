# Change: Add admin users, playback-control lock, and kick

## Why
Rooms currently have no privileged users — anyone can control playback and there is no
identity. We want trusted operators (admins, defined in a YAML config) who are visually
distinguished, can lock playback so only they control it, and can kick disruptive users.
Identity is supplied by a reverse proxy via `X-User-Email` / `X-User-Username` headers.

## What Changes
- Add a `config.yaml` loader (new `yaml` dependency) holding an `admins:` email list.
  Path via `CONFIG_PATH` env, default `./config.yaml`. `config.yaml` is gitignored;
  `config.example.yaml` is committed.
- Read identity from `X-User-Email` / `X-User-Username` request headers (proxy-injected),
  with `DEV_USER_EMAIL` / `DEV_USER_USERNAME` env fallback for local dev, else anonymous.
- Add `GET /api/me` so the client can detect auth state and admin status for UX.
- Authenticated users skip the name form; their `X-User-Username` becomes the display name.
- Admins are highlighted with a brighter golden style + "Admin" badge in the participant list.
- Admins can lock/unlock playback control. **BREAKING** (sync semantics): when locked,
  non-admins (including a non-admin host) cannot play/pause/seek/change rate/toggle
  captions/load video; they may only adjust their own volume.
- **BREAKING**: volume and mute become per-user local state (no longer synced room state).
  The `setVolume` / `setMute` WS actions and the `volume` / `muted` fields of shared video
  state are removed.
- Admins can kick a user; the kicked user is removed, their socket closed, and they are
  blocked from rejoining that room for its lifetime (by email; by clientId for anonymous,
  best-effort).

## Impact
- Affected specs: `admin-controls` (new), `video-playback` (volume/mute no longer synced)
- Affected code: `server/config.ts` (new), `server/index.ts`, `server/ws-handler.ts`,
  `server/room-store.ts`, `server/types.ts`, `shared/ws-types.ts`,
  `src/hooks/useWebSocket.ts`, `src/pages/Room.tsx`, `src/components/VideoPlayer.tsx`,
  `src/components/YouTubePlayer.tsx`, `src/components/DirectVideoPlayer.tsx`,
  `package.json`, `.gitignore`, `config.example.yaml` (new)
</content>
</invoke>
