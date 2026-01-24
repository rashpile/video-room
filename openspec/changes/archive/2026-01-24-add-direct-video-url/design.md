## Context

The watch-together app currently only supports YouTube via the IFrame Player API. Users want to watch any publicly accessible video file. This requires a second player type (HTML5 video) while maintaining synchronized playback.

**Stakeholders**: End users watching non-YouTube content

**Constraints**:
- Must work alongside existing YouTube support
- Synchronization tolerance remains ~1 second
- No server-side video processing or proxying
- CORS policies may block some video sources (client-side limitation)

## Goals / Non-Goals

**Goals**:
- Support direct video URLs (mp4, webm, ogg, HLS/m3u8)
- Maintain synchronized playback across participants
- Detect video source type automatically from URL
- Graceful error handling for unsupported or inaccessible videos

**Non-Goals**:
- Server-side video transcoding or proxying
- Supporting DRM-protected content
- Adding new video hosting/upload capabilities
- Supporting authentication-protected videos

## Decisions

### Decision 1: Dual-Player Architecture

Create a separate `DirectVideoPlayer` component rather than extending `YouTubePlayer`.

**Rationale**:
- YouTube IFrame API and HTML5 Video API have fundamentally different interfaces
- Separation of concerns makes each player simpler to maintain
- A parent component (`VideoPlayer`) can switch between them based on video type

**Alternatives considered**:
- Single unified player abstraction: More complex, harder to maintain, delays delivery

### Decision 2: Video Type Detection

Detect video type in the client before sending to server.

**Detection logic**:
1. YouTube patterns: `youtube.com/watch`, `youtu.be/`, `youtube.com/embed/`, or 11-char video ID
2. Direct URL: Anything else that starts with `http://` or `https://`

**Rationale**: Simple, deterministic, no server round-trip needed

### Decision 3: State Model Extension

Extend `VideoStateInfo` with:
```typescript
interface VideoStateInfo {
  videoId: string | null      // YouTube video ID (existing)
  videoUrl: string | null     // Direct video URL (new)
  videoType: 'youtube' | 'direct' | null  // Discriminator (new)
  // ... rest unchanged
}
```

**Rationale**: Backward compatible. Existing YouTube-only state works with `videoType: 'youtube'` or `null`.

### Decision 4: WebSocket Protocol

Add `setVideoUrl` action alongside existing `setVideo`:

```typescript
interface SetVideoUrlAction {
  type: 'action'
  action: 'setVideoUrl'
  url: string
}
```

**Rationale**: Keeps YouTube video ID validation separate from URL validation.

## Risks / Trade-offs

| Risk | Impact | Mitigation |
|------|--------|------------|
| CORS blocks video | User can't play video | Show clear error message with explanation |
| Video format unsupported | Playback fails | Validate common formats; show browser support info |
| Sync drift on buffering | Slight desync | Use periodic drift correction (same as YouTube) |
| Large video files | Slow load | N/A - out of scope, user responsibility |

## Migration Plan

1. Add new fields to `VideoStateInfo` (backward compatible)
2. Deploy server changes (handles both old and new clients)
3. Deploy client changes
4. No database migration needed (in-memory storage)

**Rollback**: Remove client changes; server continues accepting old format.

## Open Questions

None - scope is well-defined.
