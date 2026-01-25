# Change: Update Subtitle Display Layout

## Why
The current dual subtitle layout places subtitles at top and bottom of the video. For better readability and a more natural viewing experience, both subtitle tracks should be positioned at the bottom of the video with visual hierarchy through size and color differentiation.

## What Changes
- Move secondary subtitle from top to bottom (stacked above primary)
- Apply visual hierarchy: primary subtitle larger, secondary subtitle smaller
- Differentiate subtitle tracks by color: primary uses bright white, secondary uses muted/dimmed tone
- Both tracks remain at the bottom of the video area

## Impact
- Affected specs: subtitles (modify Dual Subtitle Display requirement)
- Affected code:
  - `src/components/SubtitleOverlay.tsx` - Update layout and styling
