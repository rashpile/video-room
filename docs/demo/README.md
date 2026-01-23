# Ralphex Demo Project

This document captures the experience of using [Ralphex](https://github.com/umputun/ralphex) to build a complete web application from specification to production-ready code with automated multi-agent code review.

## Overview

**Goal:** Evaluate Ralphex with zero/minimal configuration to assess its out-of-the-box capabilities.

**Project:** "Watch Together" - a web-based synchronized YouTube viewing service allowing up to 5 guests to watch videos together with real-time playback synchronization.

**Configuration:** Only Chrome DevTools MCP was used for browser-based testing.

### Result

![Result App](result-app.png)

---

## Quickrun

### 1. Requirements

- [Claude Code](https://docs.anthropic.com/en/docs/claude-code)
- [Ralphex](https://github.com/umputun/ralphex)
- [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) (optional, recommended for testing)
- [Codex](https://openai.com/index/introducing-codex/) for external review (optional)

### 2. Init Project

```bash
mkdir demo && cd demo
echo "# Demo Project" > README.md
git init -b main
git add . && git commit -m "Initial commit"
```

### 3. Create Specification

1. Generate `SPEC.md` using ChatGPT with [Init Interviewer Prompt.md](Init%20Interviewer%20Prompt.md)
2. Generate task plan using [Init Plan Prompt.md](Init%20Plan%20Prompt.md)
3. Save task plan to `./docs/plans/001-init.md`

### 4. Run Ralphex

```bash
ralphex
```

Output: [output-001-init.txt](output-001-init.txt) | Review: [output-001-init-review.txt](output-001-init-review.txt)

---

## The Ralphex Process

### Phase 1: Specification & Planning

1. **Specification Generation** - Used ChatGPT to generate a comprehensive technical specification (`SPEC.md`) from an interview prompt
2. **Task Planning** - Generated a structured task plan with 13 tasks broken into subtasks (`docs/plans/001-init.md`)

### Phase 2: Implementation (Automated)

```bash
ralphex
```

Ralphex autonomously implemented all 13 tasks:

| Task | Description | Status |
|------|-------------|--------|
| 1 | Project setup (Vite + React + Express + shadcn/ui) | Done |
| 2 | Room lifecycle (creation, links, TTL, max participants) | Done |
| 3 | Join flow (display name, passcode, error states) | Done |
| 4 | WebSocket protocol (schema, join/leave, state broadcast) | Done |
| 5 | Host management (assignment, promotion, UI indicator) | Done |
| 6 | YouTube integration (IFrame Player API, error handling) | Done |
| 7 | Playback synchronization (play/pause/seek/rate/volume/captions) | Done |
| 8 | Emoji reactions (picker, overlay, broadcast) | Done |
| 9 | Participant list (connected users, host highlight) | Done |
| 10 | YouTube search (Data API, graceful degradation) | Done |
| 11 | Connection robustness (auto-reconnect, state re-sync) | Done |
| 12 | Error handling (invalid room, wrong passcode, room full) | Done |
| 13 | Documentation (README, env vars, test checklist) | Done |

### Phase 3: Multi-Agent Code Review

After implementation, Ralphex ran an automated multi-agent code review process:

#### Review Architecture

```
                    +------------------+
                    |   Ralphex Loop   |
                    +--------+---------+
                             |
          +------------------+------------------+
          |                  |                  |
   +------v------+    +------v------+    +------v------+
   | Claude      |    | Claude      |    | Codex       |
   | All Findings|    | Critical/   |    | External    |
   | Review      |    | Major Only  |    | Review      |
   +------+------+    +------+------+    +------+------+
          |                  |                  |
          +------------------+------------------+
                             |
                    +--------v---------+
                    | Claude Evaluates |
                    | & Fixes Issues   |
                    +------------------+
```

#### Review Iterations

| Phase | Agent | Findings | Valid Issues Fixed |
|-------|-------|----------|-------------------|
| All Findings | Claude (5 parallel agents) | 30+ | 4 |
| Critical/Major #1 | Claude (2 agents) | 6 | 6 |
| Critical/Major #2 | Claude (2 agents) | 2 | 2 |
| External #1 | Codex (gpt-5.2-codex) | 5 | 5 |
| External #2 | Codex | 2 | 2 |
| External #3 | Codex | 1 | 1 |
| External #4 | Codex | 1 | 0 (invalid - by design) |
| Final Review | Claude (2 agents) | 0 | 0 |

---

## Issues Found & Fixed

### Critical Issues

| Issue | Location | Description |
|-------|----------|-------------|
| Race condition in room join | `server/room-store.ts`, `ws-handler.ts` | Non-atomic capacity check allowed exceeding 5-participant limit |
| Time drift not compensated | `YouTubePlayer.tsx:426-441` | Sync didn't account for elapsed time since lastUpdateTs |
| Play/pause missing currentTime | `ws-handler.ts:229-234` | Other clients seeked to stale time after pause/play |
| WebSocket retry race condition | `useWebSocket.ts:174,247` | Old socket's onclose nulled new connection reference |

### Major Issues

| Issue | Location | Description |
|-------|----------|-------------|
| Error handling swallows context | `src/lib/api.ts:25-31` | Generic error thrown when JSON parse fails |
| Memory leak in reactions | `src/components/Reactions.tsx:31-33` | setTimeout not cleaned up on unmount |
| Duplicate participant on rejoin | `useWebSocket.ts:89-94` | Handler appended without checking existing |
| Missing clipboard error handling | `Landing.tsx:45-49` | Silent failure when copying link |
| YouTube API JSON parse error | `server/index.ts:130-133` | Non-JSON error response caused crash |
| Invalid video ID propagation | `ws-types.ts:235` | Only checked non-empty, not valid format |
| Validation JS/TS mismatch | `shared/ws-types.js` | JS file didn't match TS validation |
| Missing WebSocket error handler | `server/index.ts` | Unhandled exceptions possible |
| Duplicate connection risk | `useWebSocket.ts:138` | CONNECTING state not guarded |
| Double join attempts | `Room.tsx:171` | retry() + join() caused duplicates |
| Room TTL not started | `room-store.ts:26` | Created rooms never expired |
| CORS missing vite preview | `server/index.ts:21` | Port 4173 blocked |
| Brittle error classification | `Room.tsx:57` | Relied on substring matching vs error codes |

### Rejected as False Positives

| Finding | Reason |
|---------|--------|
| Passcode stored in plain text | Acceptable per spec ("prototype ok") |
| No rate limiting on reactions | Spec says "no explicit rate limit required" |
| Volume/mute sync to all | By design per spec |
| Production CORS restrictions | Intentional - local-dev prototype only |

---

## Statistics

### Development Metrics

| Metric | Value |
|--------|-------|
| Total Commits | 22 |
| Files Changed | 39 |
| Lines Added | 8,688 |
| Lines Removed | 48 |
| TypeScript Files | 20 |
| Total Lines of Code | 3,125 |

### Review Metrics

| Metric | Value |
|--------|-------|
| Total Review Iterations | 8 |
| Issues Reported | 47+ |
| Issues Fixed | 20 |
| False Positives Filtered | 27+ |
| Total Duration | 57 minutes |

### Token Usage

| Date | Models | Input | Output | Cache Create | Cache Read | Total Tokens | Cost (USD) |
|------|--------|-------|--------|--------------|------------|--------------|------------|
| 2026-01-23 | opus-4-5 | 98,277 | 50,233 | 2,845,132 | 52,745,412 | 55,739,054 | $45.90 |

---

## Commit History

```
70f7599 feat: enable local network access for development
5ce2dfe fix: address codex review findings
d68b228 fix: address code review findings
f70b2f0 fix: address code review findings
3cd4ece fix: address code review findings
8bacb46 fix: address code review findings
66dbb4f fix: address code review findings
a27ff15 fix: address code review findings
2433c08 feat: add comprehensive README documentation
c80c2d0 feat: enhanced error handling for room and YouTube player
be5368a feat: connection robustness with auto-reconnect and disconnected UI
1226620 feat: YouTube search with Data API integration
ea0c53e feat: mark participant list task as complete
171978f feat: emoji reactions with picker and floating overlay
938e522 feat: playback synchronization with controls and resync support
73097ee feat: YouTube IFrame Player API integration
62b81d4 feat: host management with assignment, promotion, and UI indicator
cf37d0c feat: WebSocket protocol with message schema and last-write-wins
f0c1a60 feat: join flow with display name input and passcode validation
a2f9241 feat: room lifecycle with creation, shareable links, and TTL
fdc6317 feat: project setup with Vite, React, Express, and shadcn/ui
```

---

## Files

| File | Description |
|------|-------------|
| [output-001-init.txt](output-001-init.txt) | Ralphex implementation output log |
| [output-001-init-review.txt](output-001-init-review.txt) | Ralphex review phase output log |
| [result-app.png](result-app.png) | Final result - the working application |
| [screenshot001.png](screenshot001.png) | Screenshot during development |
| [Init Interviewer Prompt.md](Init%20Interviewer%20Prompt.md) | Prompt used to generate SPEC.md |
| [Init Plan Prompt.md](Init%20Plan%20Prompt.md) | Prompt used to generate task plan |

---

## Conclusion

### What Worked Well

1. **Zero Configuration** - Ralphex worked out of the box with only Chrome DevTools MCP for testing
2. **Complete Implementation** - All 13 tasks with 45+ subtasks implemented autonomously
3. **Multi-Agent Review** - The Claude + Codex review loop caught real bugs that single-pass review would miss
4. **False Positive Filtering** - Claude correctly identified 27+ findings as acceptable for a prototype per spec
5. **Iterative Refinement** - Each review iteration built on previous fixes, converging to zero findings

### Key Observations

- **Review Depth**: The multi-agent approach (5 parallel Claude agents + Codex external review) provided comprehensive coverage
- **Cross-Validation**: Codex found issues Claude missed (WebSocket race conditions, CORS gaps) and vice versa
- **Spec Awareness**: Claude correctly rejected findings that contradicted the spec (volume sync, rate limiting)
- **Code Quality**: Final code passed all TypeScript checks with no linter errors

### Metrics Summary

| Aspect | Result |
|--------|--------|
| Implementation Time | ~30 min (estimated) |
| Review Time | 57 min |
| Total Code | 3,125 lines TypeScript |
| Bugs Found & Fixed | 20 |
| Cost | $45.90 |

### Verdict

Ralphex successfully delivered a fully functional, reviewed web application from a specification document with minimal human intervention. The multi-agent review process proved valuable for catching subtle issues (race conditions, memory leaks, validation mismatches) that would likely escape manual code review. The $45.90 cost for 3,000+ lines of production-ready code with comprehensive review represents strong value for rapid prototyping.

**Recommendation:** Ralphex is effective for greenfield projects where a clear specification exists. The automated review loop significantly improves code quality compared to single-pass AI code generation.
