# Watch Together

A web-based "watch together" service that allows up to 5 guests to watch YouTube videos together with synchronized playback. Users join via shareable room links, provide a display name, and can optionally be gated by a room passcode.

## Features

- Create rooms with optional passcode protection
- Up to 5 concurrent participants per room
- Synchronized YouTube playback (play/pause, seek, playback rate, volume, mute)
- Captions toggle
- Host designation with automatic promotion on disconnect
- Emoji reactions
- YouTube search (when API key is configured)
- Auto-reconnect with disconnected state UI
- 15-minute TTL for empty rooms
- Direct video URL room creation via `/watch` endpoint

## Tech Stack

- Frontend: Vite + React (TypeScript) with shadcn/ui
- Backend: Express + WebSocket (ws)
- Storage: In-memory (prototype)
- YouTube: IFrame Player API

## Setup

### Prerequisites

- Node.js 18+
- npm

### Installation

```bash
npm install
```

### Running the Application

Start both the frontend development server and backend server:

Terminal 1 - Start the backend server:
```bash
npm run server
```

Terminal 2 - Start the frontend development server:
```bash
npm run dev
```

The frontend will be available at http://localhost:5173 and will proxy API/WebSocket requests to the backend on port 3001.

### Production Build

```bash
npm run build
npm run preview
```

## Docker Deployment

### Using Docker Compose (Recommended)

The easiest way to run the application in production:

```bash
# Build and start the container
docker compose up -d

# With YouTube API key
YOUTUBE_API_KEY=your_api_key docker compose up -d

# View logs
docker compose logs -f

# Stop the container
docker compose down
```

The application will be available at http://localhost:3001

The Compose file mounts `./config.yaml` into the container (read-only) at
`/app/config.yaml` and sets `CONFIG_PATH` accordingly, so admin users are picked up at
startup. Create it from the template before running:

```bash
cp config.example.yaml config.yaml   # then edit the admins list
```

### Using Docker Directly

Build and run the container manually:

```bash
# Build the image
docker build -t video-room .

# Run the container
docker run -d \
  --name video-room \
  -p 3001:3001 \
  -e YOUTUBE_API_KEY=your_api_key \
  video-room

# Stop and remove
docker stop video-room && docker rm video-room
```

### Using Pre-built Image from GitHub Container Registry

Pull and run the pre-built image without building locally:

```bash
# Pull the latest image
docker pull ghcr.io/rashpile/video-room:latest

# Run the container
docker run -d \
  --name video-room \
  -p 3001:3001 \
  -e YOUTUBE_API_KEY=your_api_key \
  ghcr.io/rashpile/video-room:latest
```

Or use with docker-compose by creating a `docker-compose.yml`:

```yaml
services:
  app:
    image: ghcr.io/rashpile/video-room:latest
    ports:
      - "3001:3001"
    environment:
      - YOUTUBE_API_KEY=${YOUTUBE_API_KEY}
    restart: unless-stopped
```

Available image tags:
- `latest` - Latest build from main branch
- `main` - Same as latest
- `v1.0.0` - Specific version (when tagged)
- `<sha>` - Specific commit SHA

### Docker Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Server port (also update the port mapping) |
| `YOUTUBE_API_KEY` | - | YouTube Data API v3 key for search |
| `SUBTITLE_URL` | - | Base URL for external subtitle API |
| `PAKO_SERVICES_KEY` | - | API key for external subtitle service |
| `CONFIG_PATH` | `./config.yaml` | Path to the admin config file (mounted via volume in Compose) |
| `NODE_ENV` | `production` | Environment mode |

## Environment Variables

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `PORT` | No | `3001` | Backend server port |
| `YOUTUBE_API_KEY` | No | - | YouTube Data API v3 key. When set, enables in-app YouTube search. When not set, search is hidden and users must provide video IDs directly. |
| `SUBTITLE_URL` | No | - | Base URL for external subtitle API. When set with `PAKO_SERVICES_KEY`, enables subtitle fetching for videos. |
| `PAKO_SERVICES_KEY` | No | - | API key for the external subtitle service. Required together with `SUBTITLE_URL`. |
| `CONFIG_PATH` | No | `./config.yaml` | Path to the YAML config file (see Admin Users). |
| `DEV_USER_EMAIL` | No | - | Local-dev fallback for the `X-User-Email` identity header. |
| `DEV_USER_USERNAME` | No | - | Local-dev fallback for the `X-User-Username` identity header. |

## Admin Users

Admins are listed in a YAML config file (`config.yaml`, gitignored — copy
`config.example.yaml` to start). Override the path with `CONFIG_PATH`.

```yaml
admins:
  - someone@example.com
```

Identity is read from the `X-User-Email` and `X-User-Username` request headers,
which a reverse proxy / auth gateway is expected to inject in production. A user whose
`X-User-Email` matches an entry in `admins` becomes an admin and can:

- appear highlighted (golden) in the participant list,
- lock/unlock playback control (when locked, non-admins may only adjust their own volume),
- kick participants (kicked users are blocked from rejoining that room while it exists).

Authenticated users (those with `X-User-Username`) skip the name prompt and use that
username as their display name. Volume and mute are per-user and never synced.

**Local development:** browsers cannot set these headers on WebSocket handshakes, so set
`DEV_USER_EMAIL` / `DEV_USER_USERNAME` to simulate an identity, or run without them to
join as an anonymous guest.

### Setting Environment Variables

Linux/macOS:
```bash
export YOUTUBE_API_KEY=your_api_key_here
npm run server
```

Windows (PowerShell):
```powershell
$env:YOUTUBE_API_KEY="your_api_key_here"
npm run server
```

Windows (CMD):
```cmd
set YOUTUBE_API_KEY=your_api_key_here
npm run server
```

### Obtaining a YouTube API Key

1. Go to the [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the YouTube Data API v3
4. Create credentials (API key)
5. Optionally restrict the key to YouTube Data API v3

## Direct Video URL Room Creation

You can create a room with a pre-loaded video using the `/watch` endpoint:

```
/watch?v=VIDEO_URL&passcode=OPTIONAL_PASSCODE
```

Parameters:
- `v` (required): YouTube video URL/ID or direct video URL (MP4, WebM)
- `passcode` (optional): Room passcode for protection

Examples:
- `/watch?v=dQw4w9WgXcQ` - YouTube video ID
- `/watch?v=https://youtube.com/watch?v=dQw4w9WgXcQ` - YouTube URL
- `/watch?v=https://example.com/video.mp4` - Direct video URL
- `/watch?v=dQw4w9WgXcQ&passcode=secret` - With passcode protection

## Manual Test Checklist

### Room Creation and Joining

- [ ] Create a room without passcode from landing page
- [ ] Create a room with passcode from landing page
- [ ] Copy and share room link
- [ ] Join room with display name
- [ ] Join passcode-protected room with correct passcode
- [ ] Join passcode-protected room with wrong passcode (should show error)
- [ ] Try to join non-existent room (should show error)
- [ ] Try to join full room (6th participant, should show error)

### Playback Synchronization

- [ ] Load a YouTube video by ID
- [ ] Play video - verify all participants see it play
- [ ] Pause video - verify all participants see it pause
- [ ] Seek to different position - verify all participants seek
- [ ] Change playback rate - verify all participants update
- [ ] Adjust volume - verify all participants update
- [ ] Toggle mute - verify all participants update
- [ ] Toggle captions - verify captions toggle for all
- [ ] Change video - verify all participants load new video

### Participant Management

- [ ] Verify participant list shows all connected users
- [ ] Verify host indicator shows on the host
- [ ] Disconnect host - verify new host is promoted
- [ ] Leave room - verify participant is removed from list

### Reactions

- [ ] Send emoji reaction
- [ ] Verify reaction appears for all participants
- [ ] Verify reaction animates and fades out

### Connection Robustness

- [ ] Disconnect network briefly - verify auto-reconnect
- [ ] Verify state re-syncs after reconnect
- [ ] Disconnect network for extended period - verify disconnected UI
- [ ] Click retry on disconnected UI - verify reconnection

### YouTube Search (requires API key)

- [ ] Verify search UI appears when API key is configured
- [ ] Verify search UI is hidden when API key is not configured
- [ ] Search for a video
- [ ] Select search result - verify video loads for all participants

### Error Handling

- [ ] Try to play unembeddable video - verify error message
- [ ] Try invalid video ID - verify error message

### Direct Video URL Room Creation (/watch)

- [ ] Open `/watch?v=YOUTUBE_VIDEO_ID` - verify room creates with video loaded
- [ ] Open `/watch?v=YOUTUBE_URL` - verify room creates with video loaded
- [ ] Open `/watch?v=DIRECT_VIDEO_URL` - verify room creates with direct video loaded
- [ ] Open `/watch?v=VIDEO_URL&passcode=test` - verify room creates with passcode
- [ ] Open `/watch` without `v` param - verify redirect to landing page
- [ ] Open `/watch?v=invalid` - verify error message displays

### Room TTL

- [ ] All participants leave room
- [ ] Rejoin within 15 minutes - verify room state persists
- [ ] Wait >15 minutes after all leave - verify room is expired

## Known Limitations

- Prototype/local development only
- In-memory storage (rooms lost on server restart)
- No user authentication
- No chat or voice/video calls
- No playlist/queue feature
- Volume and mute are synchronized across all participants
- Latency tolerance is approximately 1 second

## Project Structure

```
video-room/
├── server/              # Express + WebSocket backend
│   ├── index.ts         # Server entry point
│   ├── room-store.ts    # In-memory room storage
│   ├── ws-handler.ts    # WebSocket message handling
│   └── types.ts         # TypeScript types
├── shared/              # Shared code between client and server
│   └── ws-types.ts      # WebSocket message types and validation
├── src/                 # React frontend
│   ├── components/      # UI components
│   ├── hooks/           # Custom hooks (useWebSocket)
│   ├── lib/             # Utilities and API client
│   └── pages/           # Page components
├── Dockerfile           # Multi-stage Docker build
├── docker-compose.yml   # Docker orchestration
├── .dockerignore        # Docker build exclusions
├── package.json
├── vite.config.ts
└── README.md
```
