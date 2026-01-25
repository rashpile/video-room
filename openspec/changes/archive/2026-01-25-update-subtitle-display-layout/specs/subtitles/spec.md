## MODIFIED Requirements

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
