## Context

The YouTube IFrame Player API provides built-in caption support, but it has limitations:
- Not all videos have captions in desired languages
- Cannot show multiple caption tracks simultaneously
- No control over caption styling/positioning

External subtitles solve these issues but introduce challenges, particularly around fullscreen behavior on iOS/iPadOS where the native video fullscreen hides all DOM overlays.

## Goals / Non-Goals

**Goals:**
- Display external subtitles from custom API overlay on YouTube videos
- Support up to 2 simultaneous subtitle tracks (dual language)
- Work reliably in fullscreen mode across all platforms including iOS/iPadOS
- Simple CC button UI with language selection

**Non-Goals:**
- Subtitle file upload/paste (future enhancement)
- Subtitle editing or timing adjustment
- Synchronizing subtitle selection across room participants (can be added later)
- Supporting direct video URLs (YouTube only for now)

## Decisions

### Subtitle Rendering: DOM Overlay vs Canvas

**Decision:** DOM overlay with absolute positioning

**Rationale:**
- Simpler implementation
- Better text rendering and accessibility
- Easier styling with CSS
- Works well with React component model

### Fullscreen Strategy

**Decision:** Custom fullscreen as default, native fullscreen as fallback

**Implementation:**
1. **Custom fullscreen:** Use Fullscreen API on the player container (not the iframe). Subtitles remain visible as they're children of the container.
2. **Native fullscreen fallback:** On iOS Safari, the YouTube iframe may still trigger native fullscreen. Detect this and show a warning that subtitles won't be visible.
3. **Fullscreen button:** Override/intercept fullscreen to use custom mode by default. Provide option for native fullscreen with warning.

### Dual Subtitle Positioning

**Decision:** Primary subtitle at bottom (larger), secondary at top (smaller)

**Layout:**
```
┌─────────────────────────────────┐
│  [Secondary subtitle - top]     │
│                                 │
│         VIDEO CONTENT           │
│                                 │
│  [Primary subtitle - bottom]    │
└─────────────────────────────────┘
```

### Subtitle API Integration

**Decision:** Server-side proxy to external subtitle API

**Rationale:**
- Keeps API key secure (not exposed to client)
- Avoids CORS issues
- Allows caching of subtitle responses
- Single point for error handling

**Endpoint:** `GET /api/subtitles?videoId=xxx&lang=en`

### Subtitle Format

**Decision:** Use VTT format from API, parse client-side

**Rationale:**
- VTT is well-supported and easy to parse
- Timestamps map directly to YouTube player currentTime
- Lightweight parsing library or simple regex-based parser

## Risks / Trade-offs

| Risk | Mitigation |
|------|------------|
| Subtitle API downtime | Cache responses, show "subtitles unavailable" gracefully |
| iOS fullscreen detection unreliable | Test thoroughly, provide manual toggle |
| Subtitle timing drift | Sync check every 500ms, allow manual offset adjustment (future) |
| Performance with rapid cue changes | Debounce subtitle updates, use CSS transitions |

## Open Questions

1. Should subtitle selection be synchronized across room participants? (Recommend: No for MVP, add later)
2. Should we cache subtitles in localStorage? (Recommend: Yes, with video ID as key)
3. Font size preference - fixed or user-adjustable? (Recommend: Fixed for MVP, 3 size options later)
