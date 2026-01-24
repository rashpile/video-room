# Project Context

## Purpose

A web-based "watch together" service that allows up to 5 guests to watch YouTube videos together with synchronized playback. Users join via shareable room links, provide a display name, and can optionally be gated by a room passcode. The goal is to provide a simple, ephemeral co-watching experience without accounts, chat, or persistent storage.

## Tech Stack

### Frontend
- **Vite 7** - Build tool and dev server
- **React 19** - UI library with functional components and hooks
- **TypeScript 5.9** - Strict mode enabled
- **Tailwind CSS 4** - Utility-first CSS via `@tailwindcss/vite` plugin
- **shadcn/ui** - Component library (Button, Input, Card)
- **React Router 7** - Client-side routing
- **lucide-react** - Icon library
- **YouTube IFrame Player API** - Video playback

### Backend
- **Express 5** - HTTP server
- **ws** - WebSocket server
- **tsx** - TypeScript execution for development
- **In-memory storage** - No database (prototype)

### Shared
- **TypeScript types** in `shared/ws-types.ts` - Shared between client and server

### Optional
- **YouTube Data API v3** - For in-app search (requires `YOUTUBE_API_KEY`)

### Deployment
- **Docker** - Multi-stage build with Alpine Node
- **GitHub Container Registry** - Image hosting

## Project Conventions

### Code Style
- **TypeScript strict mode** - `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`
- **Functional components** - No class components
- **Custom hooks** - Business logic extracted to hooks (e.g., `useWebSocket`)
- **Path aliases** - `@/` maps to `./src/*`
- **ES modules** - `"type": "module"` in package.json
- **No semicolons** - Consistent omission (inferred from codebase)

### File Organization
```
video-room/
├── server/              # Express + WebSocket backend
│   ├── index.ts         # Server entry point, Express routes
│   ├── room-store.ts    # In-memory room storage
│   ├── ws-handler.ts    # WebSocket message handling
│   └── types.ts         # Server-side TypeScript types
├── shared/              # Shared between client and server
│   └── ws-types.ts      # WebSocket message types & validation
├── src/                 # React frontend
│   ├── components/      # Reusable UI components
│   │   ├── ui/          # shadcn/ui components
│   │   ├── YouTubePlayer.tsx
│   │   ├── YouTubeSearch.tsx
│   │   └── Reactions.tsx
│   ├── hooks/           # Custom React hooks
│   │   └── useWebSocket.ts
│   ├── lib/             # Utilities
│   │   ├── utils.ts     # cn() helper for className merging
│   │   └── api.ts       # API client functions
│   ├── pages/           # Page components
│   │   ├── Landing.tsx
│   │   └── Room.tsx
│   ├── App.tsx          # Router setup
│   └── main.tsx         # Entry point
```

### Architecture Patterns
- **Server-authoritative state** - Backend is source of truth for room/video state
- **Last-write-wins conflict resolution** - No complex CRDT, server timestamp wins
- **Event-driven sync** - Actions broadcast via WebSocket, state updates pushed
- **Host designation** - First joiner becomes host, auto-promoted on disconnect
- **Ephemeral rooms** - 15-minute TTL after all participants leave
- **Auto-reconnect** - Client retries up to 5 times with exponential backoff

### Naming Conventions
- **Files**: kebab-case for utilities, PascalCase for React components
- **Components**: PascalCase (e.g., `YouTubePlayer`)
- **Hooks**: camelCase with `use` prefix (e.g., `useWebSocket`)
- **Types/Interfaces**: PascalCase with descriptive suffixes (e.g., `VideoStateInfo`, `ClientMessage`)
- **Constants**: SCREAMING_SNAKE_CASE (e.g., `MAX_RETRIES`, `REACTION_EMOJIS`)

### Testing Strategy
- **Manual testing** - Primary approach for prototype
- **Chrome DevTools MCP** - Interactive testing workflow
- **Test checklist** - Documented in README.md covering:
  - Room creation/joining flows
  - Playback synchronization
  - Participant management
  - Reactions
  - Connection robustness
  - Error handling

### Git Workflow
- **Main branch**: `main`
- **Conventional commits** - Prefixes like `feat:`, `fix:`, `docs:`
- **Co-authored commits** - Include `Co-Authored-By:` for AI-assisted work

## Domain Context

### Room Lifecycle
1. **Create** - User creates room with optional passcode
2. **Join** - Users join via shareable link with display name
3. **Watch** - Synchronized YouTube playback with shared controls
4. **Leave** - Participants disconnect, room persists for 15 min
5. **Expire** - Room deleted after TTL if no one rejoins

### Synchronization Model
- Any participant can control playback (play, pause, seek, rate, volume, mute, captions)
- Actions are sent to server, which broadcasts updated state to all clients
- YouTube IFrame Player API handles actual video rendering
- ~1 second latency tolerance for action propagation

### WebSocket Protocol
- **Client → Server**: `join`, `leave`, `requestState`, `action`, `reaction`
- **Server → Client**: `joined`, `stateUpdate`, `participantJoined`, `participantLeft`, `hostChanged`, `reactionBroadcast`, `error`
- Message validation via `isValidClientMessage()` function

## Important Constraints

- **Prototype only** - Not production-ready
- **In-memory storage** - Rooms lost on server restart
- **Max 5 participants** - Per room limit
- **No authentication** - Anyone with link can join (optionally passcode-protected)
- **No chat/voice/video** - Only emoji reactions for communication
- **No playlist** - Single video at a time
- **Synchronized volume** - All participants share volume/mute state
- **YouTube embeddability** - Only embeddable videos work

## External Dependencies

### YouTube IFrame Player API
- **Purpose**: Video playback, controls, and state management
- **Integration**: Script injected into page, `YT.Player` instance created
- **Events**: `onStateChange`, `onPlaybackRateChange`, `onError`
- **Limitation**: Some videos cannot be embedded (geo-restrictions, owner settings)

### YouTube Data API v3 (Optional)
- **Purpose**: In-app video search
- **Configuration**: Set `YOUTUBE_API_KEY` environment variable
- **Endpoint**: `/api/youtube/search` proxies to Google API
- **Graceful degradation**: If not configured, search UI is hidden

### Vite Dev Proxy
- **API requests**: `/api/*` → `http://localhost:3001`
- **WebSocket**: `/ws` → `ws://localhost:3001/ws`
