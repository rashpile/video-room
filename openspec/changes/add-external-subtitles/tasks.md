## 1. Backend: Subtitle Proxy Endpoint
- [ ] 1.1 Add `SUBTITLE_URL` and `PAKO_SERVICES_KEY` environment variables to server config
- [ ] 1.2 Create `GET /api/subtitles` endpoint that proxies to external subtitle API
- [ ] 1.3 Parse YouTube video ID from request, fetch VTT format subtitles
- [ ] 1.4 Add basic caching (in-memory) to avoid repeated API calls for same video/language
- [ ] 1.5 Handle errors gracefully (API down, no subtitles available, invalid video)

## 2. Frontend: VTT Parser and Subtitle State
- [ ] 2.1 Create `src/lib/vtt-parser.ts` - simple VTT parser to extract cues with timestamps
- [ ] 2.2 Create `src/hooks/useSubtitles.ts` - hook to fetch and manage subtitle state
- [ ] 2.3 Add subtitle fetching logic with loading/error states
- [ ] 2.4 Track current cue(s) based on video currentTime

## 3. Frontend: Subtitle Overlay Component
- [ ] 3.1 Create `src/components/SubtitleOverlay.tsx` - renders active cues as positioned overlays
- [ ] 3.2 Support dual subtitle display (primary bottom, secondary top)
- [ ] 3.3 Style subtitles with dark background, white text, appropriate sizing
- [ ] 3.4 Ensure subtitles are positioned within safe area for different aspect ratios

## 4. Frontend: CC Menu Component
- [ ] 4.1 Create `src/components/SubtitleMenu.tsx` - CC button with dropdown menu
- [ ] 4.2 Show available languages: English, Russian, Romanian
- [ ] 4.3 Allow selecting up to 2 languages (checkboxes with limit)
- [ ] 4.4 Show loading state while fetching subtitles
- [ ] 4.5 Indicate when subtitles are unavailable for a language

## 5. Frontend: Custom Fullscreen Implementation
- [ ] 5.1 Create `src/hooks/useFullscreen.ts` - manage fullscreen state for container
- [ ] 5.2 Add fullscreen button to video player controls area
- [ ] 5.3 Implement container-based fullscreen (not iframe) to preserve overlays
- [ ] 5.4 Detect iOS/iPadOS and show warning if native fullscreen is triggered
- [ ] 5.5 Style player container for fullscreen mode (black background, centered video)

## 6. Integration: Wire Up Components
- [ ] 6.1 Integrate SubtitleOverlay into YouTubePlayer component
- [ ] 6.2 Add SubtitleMenu to Room page video controls area
- [ ] 6.3 Pass currentTime from player to subtitle hook for cue synchronization
- [ ] 6.4 Test subtitle display during play/pause/seek operations

## 7. Validation
- [ ] 7.1 Manual test: Fetch and display English subtitles for a YouTube video
- [ ] 7.2 Manual test: Display dual subtitles (2 languages simultaneously)
- [ ] 7.3 Manual test: Custom fullscreen keeps subtitles visible on desktop
- [ ] 7.4 Manual test: Custom fullscreen keeps subtitles visible on iOS/iPadOS Safari
- [ ] 7.5 Manual test: CC menu shows loading/error states appropriately
- [ ] 7.6 Manual test: Subtitles sync correctly during seek operations
