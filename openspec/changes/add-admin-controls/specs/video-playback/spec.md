## MODIFIED Requirements

### Requirement: Direct Video Synchronization

All playback controls for direct videos SHALL be synchronized across participants, with the
exception of volume and mute, which are per-user local preferences and SHALL NOT be synced.

#### Scenario: Play/pause sync for direct video

- **WHEN** any participant plays or pauses a direct video
- **THEN** all other participants SHALL have their video played or paused accordingly

#### Scenario: Seek sync for direct video

- **WHEN** any participant seeks to a new position in a direct video
- **THEN** all other participants SHALL seek to the same position within ~1 second tolerance

#### Scenario: Playback rate sync for direct video

- **WHEN** any participant changes the playback rate
- **THEN** all other participants SHALL have their playback rate updated

#### Scenario: Volume/mute is local

- **WHEN** any participant changes volume or mute state
- **THEN** only that participant's playback SHALL be affected
- **AND** other participants' volume/mute state SHALL be unchanged
</content>
