# Plan: Add External Subtitles for YouTube Videos

Enable external subtitle display for YouTube videos with support for multiple languages (English, Russian, Romanian) and dual subtitle tracks. Subtitles are fetched from external API and rendered as DOM overlay to ensure visibility in fullscreen mode on all platforms including iOS/iPadOS.

## Validation Commands
- `npm run build`

### Task 1: Create subtitle proxy endpoint on backend

Add server endpoint to proxy subtitle requests to external API, keeping API key secure and avoiding CORS issues.

- [x] Add `SUBTITLE_URL` and `PAKO_SERVICES_KEY` environment variables to server config (document in README)
- [x] Create `GET /api/subtitles` endpoint in `server/index.ts` that accepts `videoId` and `lang` query params
- [x] Proxy request to external API at `${SUBTITLE_URL}/v1/subtitles` with POST body: `{ url, timeout: 60, format: "vtt", languages: [lang] }`
- [x] Add in-memory cache (Map with `${videoId}-${lang}` key) to avoid repeated API calls
- [x] Return VTT content on success, appropriate error status on failure (404 for no subtitles, 502 for API error)

### Task 2: Create VTT parser and subtitle state hook

Build client-side utilities to parse VTT format and manage subtitle state.

- [x] Create `src/lib/vtt-parser.ts` with function to parse VTT string into array of cues: `{ startTime: number, endTime: number, text: string }`
- [x] Handle VTT format: skip header, parse timestamps (HH:MM:SS.mmm --> HH:MM:SS.mmm), extract text between timestamps
- [x] Create `src/hooks/useSubtitles.ts` hook that manages: selected languages (max 2), fetched cues per language, loading/error states
- [x] Add function `getCurrentCues(currentTime: number)` that returns active cues for each selected language
- [x] Export hook with: `{ selectedLanguages, toggleLanguage, cues, loading, error, getCurrentCues }`

### Task 3: Create subtitle overlay component

Build React component to render subtitles positioned over video.

- [ ] Create `src/components/SubtitleOverlay.tsx` that receives `cues` array and renders positioned subtitle text
- [ ] Position primary subtitle (first language) at bottom center with semi-transparent dark background
- [ ] Position secondary subtitle (second language) at top center with smaller font and semi-transparent background
- [ ] Style: white text, text-shadow for readability, padding, max-width 80%, centered horizontally
- [ ] Use absolute positioning within a container that overlays the video player
- [ ] Handle empty cues (hide overlay when no active subtitle)

### Task 4: Create CC menu component

Build closed captions button with language selection dropdown.

- [ ] Create `src/components/SubtitleMenu.tsx` with CC button that toggles dropdown menu
- [ ] Display three language options: English (en), Russian (ru), Romanian (ro) as checkboxes
- [ ] Limit selection to max 2 languages - disable unchecked options when 2 are selected
- [ ] Show loading spinner next to language while fetching subtitles
- [ ] Show "unavailable" indicator if subtitles failed to load for a language
- [ ] Close menu when clicking outside or pressing Escape
- [ ] Use shadcn/ui DropdownMenu or Popover component for consistent styling

### Task 5: Implement custom fullscreen mode

Create fullscreen functionality that keeps subtitle overlay visible on all platforms.

- [ ] Create `src/hooks/useFullscreen.ts` hook to manage fullscreen state using Fullscreen API
- [ ] Target the player container element (not iframe) for fullscreen to preserve DOM overlay children
- [ ] Add fullscreen toggle button to video controls area (expand icon from lucide-react)
- [ ] Style container for fullscreen: black background, video centered, subtitles positioned correctly
- [ ] Detect iOS/iPadOS using user agent and show toast warning if native fullscreen is triggered
- [ ] Handle fullscreen change events to update UI state

### Task 6: Integrate subtitles into YouTube player

Wire up all subtitle components with the existing YouTube player.

- [ ] Import and use `useSubtitles` hook in Room page, passing video ID when it changes
- [ ] Track current video time in Room component (add state updated from player callbacks)
- [ ] Add `SubtitleOverlay` as sibling to `YouTubePlayer` inside a shared container div with relative positioning
- [ ] Pass `getCurrentCues(currentTime)` result to SubtitleOverlay
- [ ] Add `SubtitleMenu` to the controls area below/beside the video URL input
- [ ] Wrap video player and overlay in fullscreen-target container
- [ ] Clear subtitles when video changes
