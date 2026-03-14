# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

All commands run from the `backend/` directory:

```bash
npm start          # Production server
npm run dev        # Development with hot reload (node --watch)
```

No test runner or linter is configured yet.

## Environment Setup

Copy `.env.example` to `.env` and populate:
- `OPENAI_API_KEY` — required, validates on startup
- `TWILIO_*` and `ELEVENLABS_API_KEY` — optional (integrations are stubbed)
- `PORT` defaults to 5000

## Architecture

This is a **Node.js/Express backend** (ES modules) for a multi-tenant AI receptionist. The frontend directory is empty — only the backend is implemented.

### Request Flow

```
HTTP:      Route → Controller → Service → Utility
WebSocket: ws/voiceWsHandler.js → voiceSessionService → openaiService (streaming)
```

### Key Design Decisions

**In-memory storage only** — all state (agents, sessions, calls, transcripts) lives in JavaScript `Map` objects inside service files. No database. Nothing persists across restarts. Comments in the code indicate where to swap in Redis/PostgreSQL.

**Two session systems** — `sessionService.js` manages call-level sessions (start/end/duration/transcript), while `voiceSessionService.js` manages lightweight WebSocket voice test sessions. They are separate and do not share state.

**Streaming voice responses** — the WebSocket handler (`ws/voiceWsHandler.js`) streams GPT tokens back as `voice_token` events, then sends a final `voice_reply` with the complete message. This enables low-latency UX before TTS.

**Multi-tenant agents** — each agent has a `companyId`, `systemPrompt`, and `voice` field. The OpenAI service accepts a `persona` parameter that overrides the default receptionist system prompt.

**Context window management** — both session types keep only the last 20 conversation turns to bound token usage.

### Stubbed Integrations

- **Twilio** (`services/twilioService.js`, `routes/calls.js`) — phone call webhook routes return 501; infrastructure is in place
- **ElevenLabs** (`services/elevenLabsService.js`) — TTS service is a placeholder with no real API calls

### WebSocket Protocol

Connect to `ws://localhost:5000`. Send JSON:
```json
{ "type": "voice", "sessionId": "<uuid>", "text": "<user utterance>" }
```
Receive:
- `{ type: "voice_token", token: "..." }` — streamed chunks
- `{ type: "voice_reply", reply: "...", sessionId: "..." }` — complete response
- `{ type: "voice_error", message: "..." }` — errors

Voice sessions must be created first via `POST /api/voice/test` to get a `sessionId`.
