# subtitles Specification

## Purpose
TBD - created by archiving change add-external-subtitles. Update Purpose after archive.
## Requirements
### Requirement: External Subtitle Fetching

The system SHALL fetch subtitles from an external API for YouTube videos.

#### Scenario: Fetch subtitles for available language

- **GIVEN** a YouTube video is loaded in the player
- **WHEN** the user selects a subtitle language from the CC menu
- **THEN** the system SHALL fetch subtitles from the external API
- **AND** the system SHALL display the subtitles overlaid on the video

#### Scenario: Subtitles not available

- **GIVEN** a YouTube video is loaded in the player
- **WHEN** the user selects a language that has no available subtitles
- **THEN** the system SHALL display a message indicating subtitles are unavailable
- **AND** the CC menu SHALL indicate the unavailable status for that language

#### Scenario: Subtitle API error

- **GIVEN** the external subtitle API is unavailable or returns an error
- **WHEN** the user attempts to load subtitles
- **THEN** the system SHALL display a user-friendly error message
- **AND** the video playback SHALL continue unaffected

### Requirement: Dual Subtitle Display

The system SHALL support displaying up to 2 subtitle tracks simultaneously with visual hierarchy.

#### Scenario: Select single subtitle track

- **GIVEN** no subtitles are currently displayed
- **WHEN** the user selects one language from the CC menu
- **THEN** the system SHALL display that subtitle track at the bottom of the video
- **AND** the subtitle SHALL use bright white text color

#### Scenario: Select second subtitle track

- **GIVEN** one subtitle track is already displayed
- **WHEN** the user selects a second language from the CC menu
- **THEN** the system SHALL display the second track above the first track at the bottom
- **AND** the secondary track SHALL use smaller font size than the primary track
- **AND** the secondary track SHALL use a muted/dimmed text color (e.g., gray tone)

#### Scenario: Deselect subtitle track

- **GIVEN** two subtitle tracks are displayed
- **WHEN** the user deselects one language
- **THEN** the remaining track SHALL be displayed at the bottom position
- **AND** the remaining track SHALL use the primary styling (bright white, larger font)

#### Scenario: Maximum tracks enforced

- **GIVEN** two subtitle tracks are already selected
- **WHEN** the user attempts to select a third language
- **THEN** the system SHALL prevent the selection
- **AND** the system SHALL indicate the maximum limit has been reached

#### Scenario: Visual hierarchy in bottom stack

- **GIVEN** two subtitle tracks are displayed
- **WHEN** both tracks are rendered
- **THEN** the primary track SHALL be positioned at the bottom
- **AND** the secondary track SHALL be positioned above the primary track
- **AND** only the current cue line SHALL be shown for each track

### Requirement: Subtitle Language Menu

The system SHALL provide a CC button with language selection menu.

#### Scenario: Open CC menu

- **GIVEN** a YouTube video is loaded
- **WHEN** the user clicks the CC button
- **THEN** a menu SHALL appear showing available languages: English, Russian, Romanian

#### Scenario: Language loading state

- **GIVEN** the CC menu is open
- **WHEN** subtitles are being fetched for a language
- **THEN** the menu SHALL display a loading indicator for that language

#### Scenario: Close CC menu

- **GIVEN** the CC menu is open
- **WHEN** the user clicks outside the menu or presses Escape
- **THEN** the menu SHALL close

### Requirement: Subtitle Synchronization

The system SHALL keep subtitles synchronized with video playback.

#### Scenario: Subtitle timing during playback

- **GIVEN** subtitles are enabled and the video is playing
- **WHEN** the video reaches a cue timestamp
- **THEN** the corresponding subtitle text SHALL be displayed

#### Scenario: Subtitle update on seek

- **GIVEN** subtitles are enabled
- **WHEN** the user seeks to a different position in the video
- **THEN** the subtitles SHALL update to show the cue at the new position

#### Scenario: Subtitle hide when no cue

- **GIVEN** subtitles are enabled
- **WHEN** the video position is between cues (no active subtitle)
- **THEN** the subtitle overlay SHALL be hidden

### Requirement: Custom Fullscreen Mode

The system SHALL implement custom fullscreen to ensure subtitle visibility on all platforms.

#### Scenario: Enter custom fullscreen

- **WHEN** the user clicks the fullscreen button
- **THEN** the video container SHALL enter fullscreen mode
- **AND** subtitles SHALL remain visible overlaid on the video

#### Scenario: Exit custom fullscreen

- **GIVEN** the video is in custom fullscreen mode
- **WHEN** the user presses Escape or clicks the exit fullscreen button
- **THEN** the video container SHALL exit fullscreen mode

#### Scenario: iOS native fullscreen warning

- **GIVEN** the user is on iOS/iPadOS
- **WHEN** native fullscreen is triggered (e.g., via YouTube controls)
- **THEN** the system SHALL display a warning that subtitles will not be visible
- **AND** the warning SHALL appear before or upon entering native fullscreen

#### Scenario: Fullscreen subtitle positioning

- **GIVEN** the video is in fullscreen mode
- **WHEN** subtitles are displayed
- **THEN** subtitles SHALL be positioned within the visible video area
- **AND** subtitles SHALL scale appropriately for the fullscreen size

