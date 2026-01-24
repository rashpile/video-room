<!-- OPENSPEC:START -->
# OpenSpec Instructions

These instructions are for AI assistants working in this project.

Always open `@/openspec/AGENTS.md` when the request:
- Mentions planning or proposals (words like proposal, spec, change, plan)
- Introduces new capabilities, breaking changes, architecture shifts, or big performance/security work
- Sounds ambiguous and you need the authoritative spec before coding

Use `@/openspec/AGENTS.md` to learn:
- How to create and apply change proposals
- Spec format and conventions
- Project structure and guidelines

Keep this managed block so 'openspec update' can refresh the instructions.

<!-- OPENSPEC:END -->

# Overview

A web-based “watch together” service with a modern dark UI that allows up to 5 guests to watch YouTube together. Users join via shareable room link, provide a display name, and can optionally be gated by a room passcode. Playback is synchronized with a host-based tie-breaker and server-side last-write-wins arbitration. Uses the YouTube IFrame Player API.

# LLM Documentation

See @SPEC.md for project specification.
