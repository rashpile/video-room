## ADDED Requirements

### Requirement: Configuration File
The system SHALL load application configuration from a YAML file at startup, located at
`CONFIG_PATH` (default `./config.yaml`), containing an `admins` list of email addresses.

#### Scenario: Config file present
- **WHEN** the server starts and `config.yaml` exists with an `admins` list
- **THEN** the listed emails SHALL be treated as admins (case-insensitive, trimmed)

#### Scenario: Config file missing
- **WHEN** the server starts and no config file exists at the configured path
- **THEN** the server SHALL start with an empty admin set and log a warning
- **AND** all users SHALL be treated as non-admins

### Requirement: Header-Based Identity
The system SHALL derive user identity from the `X-User-Email` and `X-User-Username`
request headers injected by an upstream reverse proxy, falling back to the
`DEV_USER_EMAIL` / `DEV_USER_USERNAME` environment variables, and otherwise treating the
user as an anonymous guest.

#### Scenario: Authenticated user
- **WHEN** a connection arrives with `X-User-Username` set
- **THEN** the server SHALL use that value as the participant's display name
- **AND** the manual name-entry form SHALL be skipped on the client

#### Scenario: Admin identity
- **WHEN** a connection arrives with an `X-User-Email` that matches the admin list
- **THEN** the participant SHALL be marked as an admin

#### Scenario: Anonymous user
- **WHEN** no identity headers and no dev fallback env vars are present
- **THEN** the user SHALL join as a non-admin anonymous guest using a manually entered name

#### Scenario: Identity inspection endpoint
- **WHEN** the client requests `GET /api/me`
- **THEN** the server SHALL return `{ authenticated, email, username, isAdmin }` derived
  from the same headers/env

### Requirement: Admin Highlight
The system SHALL visually distinguish admin participants in the participant list with a
brighter golden style and an "Admin" indicator, independently of the host indicator.

#### Scenario: Admin shown in list
- **WHEN** an admin is a participant in a room
- **THEN** their name SHALL be rendered in a golden/brighter style with an "Admin" badge

#### Scenario: Admin who is also host
- **WHEN** a participant is both admin and host
- **THEN** both the "Admin" and "Host" indicators SHALL be shown

### Requirement: Playback Control Lock
An admin SHALL be able to lock and unlock playback control for a room. While locked, only
admins may control playback; non-admins (including a non-admin host) may not play, pause,
seek, change playback rate, toggle captions, or load a new video, but may still adjust
their own local volume.

#### Scenario: Admin locks control
- **WHEN** an admin sends a control-lock request with `locked: true`
- **THEN** the room SHALL be marked locked
- **AND** all clients SHALL be notified of the new lock state

#### Scenario: Non-admin blocked while locked
- **WHEN** the room is locked and a non-admin sends a play/pause/seek/setRate/setCaptions/
  setVideo/setVideoUrl action
- **THEN** the server SHALL reject the action with a `CONTROL_LOCKED` error
- **AND** the shared video state SHALL be unchanged

#### Scenario: Admin controls while locked
- **WHEN** the room is locked and an admin sends a playback action
- **THEN** the action SHALL be applied and broadcast normally

#### Scenario: Non-admin attempts to lock
- **WHEN** a non-admin sends a control-lock request
- **THEN** the server SHALL reject it with a `NOT_ADMIN` error

#### Scenario: Lock state on join
- **WHEN** a participant joins a locked room
- **THEN** the join payload SHALL include the current lock state

### Requirement: Kick Participant
An admin SHALL be able to kick another participant. A kicked participant SHALL be removed
from the room, have their connection closed, and be blocked from rejoining that room for
its lifetime — by email for authenticated users, and best-effort by client id for
anonymous users.

#### Scenario: Admin kicks a user
- **WHEN** an admin sends a kick request targeting another participant
- **THEN** the target SHALL be removed from the room and notified with a `KICKED` error
- **AND** the target's WebSocket connection SHALL be closed
- **AND** other participants SHALL receive a participant-left update

#### Scenario: Kicked user cannot rejoin
- **WHEN** a kicked authenticated user attempts to rejoin the same room
- **THEN** the server SHALL reject the join with a `KICKED` error while the room exists

#### Scenario: Non-admin attempts to kick
- **WHEN** a non-admin sends a kick request
- **THEN** the server SHALL reject it with a `NOT_ADMIN` error
</content>
