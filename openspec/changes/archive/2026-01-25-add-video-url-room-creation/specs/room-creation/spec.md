# room-creation Specification

## Purpose
Enable room creation with a pre-loaded video via URL query parameters, allowing external systems to create watch-together sessions with a single link.

## ADDED Requirements

### Requirement: Video URL Room Creation

The system SHALL support creating a room with a pre-loaded video via URL query parameter.

#### Scenario: Create room with YouTube URL

- **GIVEN** a user navigates to `/watch?v=https://youtube.com/watch?v=dQw4w9WgXcQ`
- **WHEN** the page loads
- **THEN** the system SHALL create a new room
- **AND** the system SHALL set the initial video to the provided YouTube video
- **AND** the system SHALL redirect the user to the room page

#### Scenario: Create room with YouTube video ID

- **GIVEN** a user navigates to `/watch?v=dQw4w9WgXcQ`
- **WHEN** the page loads
- **THEN** the system SHALL create a new room
- **AND** the system SHALL set the initial video to the provided YouTube video ID
- **AND** the system SHALL redirect the user to the room page

#### Scenario: Create room with direct video URL

- **GIVEN** a user navigates to `/watch?v=https://example.com/video.mp4`
- **WHEN** the page loads
- **THEN** the system SHALL create a new room
- **AND** the system SHALL set the initial video to the provided direct URL
- **AND** the system SHALL redirect the user to the room page

#### Scenario: Create passcode-protected room with video

- **GIVEN** a user navigates to `/watch?v=dQw4w9WgXcQ&passcode=secret123`
- **WHEN** the page loads
- **THEN** the system SHALL create a new room with the specified passcode
- **AND** the system SHALL set the initial video
- **AND** the system SHALL redirect the user to the room page

#### Scenario: Invalid video URL provided

- **GIVEN** a user navigates to `/watch?v=not-a-valid-url`
- **WHEN** the page loads
- **THEN** the system SHALL display an error message indicating the video URL is invalid
- **AND** the system SHALL NOT create a room

#### Scenario: Missing video parameter

- **GIVEN** a user navigates to `/watch` without a `v` parameter
- **WHEN** the page loads
- **THEN** the system SHALL redirect the user to the landing page

### Requirement: Shareable Watch URL

The system SHALL provide a mechanism to generate shareable watch URLs for external use.

#### Scenario: Generate watch URL from room

- **GIVEN** a user is in a room with a video loaded
- **WHEN** the user requests a shareable watch URL
- **THEN** the system SHALL generate a URL in the format `/watch?v=<video-url-or-id>`
- **AND** the URL SHALL NOT include room-specific identifiers (each click creates a new room)
