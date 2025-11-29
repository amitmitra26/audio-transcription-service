## Audio Transcription Service

A minimal backend service for processing audio transcription requests, storing results in MongoDB, and demonstrating clean architecture, scalability thinking, and external API integration (Azure Speech-to-Text). This project is intentionally small but structured to evolve into a production-grade system.

## Getting Started

- Prereqs: Node 20+, npm.
- Install: `npm install`
- Environment: set `MONGO_URI` (MongoDB connection string) and optional `PORT` (default 3000). Optional: `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`, `DOWNLOAD_MAX_RETRIES`, `DOWNLOAD_RETRY_DELAY_MS`, `AZURE_MAX_RETRIES`, `AZURE_INITIAL_BACKOFF_MS`.
- Run dev: `npm run dev`
- Tests: `npm run test:coverage -- --runInBand`
- Build: `npm run build`, run compiled server with `npm start`.

## 1. Overview

This service exposes APIs to:

- Accept an audio URL and generate a transcription (mocked or via Azure Speech).
- Store transcription data in MongoDB.
- Retrieve all transcriptions created within the last 30 days.
- Optionally run a small workflow engine that progresses documents through “pending → review → approved”.

The project highlights Node.js + TypeScript best practices, including separation of concerns, environment-based config, and scalable design patterns.

## 2. Features

**POST /api/transcription**  
Creates a transcription using a mocked transcription workflow.  
Flow: validate input → mock audio download (with retry) → generate dummy transcription “transcribed text” → store `{ audioUrl, transcription, createdAt }` → return MongoDB `_id`.

**GET /api/transcriptions**  
Returns all transcriptions created within the last 30 days, sorted by newest first.

**POST /api/azure-transcription**  
Azure Cognitive Services integration (real or stubbed). Accepts `audioUrl`, mocks download, calls Azure Speech SDK (or stub), saves `{ audioUrl, transcription, source: "azure", createdAt }`, handles failures/timeouts, supports API keys via env.

**Workflow Engine (Bonus)**  
Lightweight async simulation: pending → review → approved. A background worker transitions eligible documents.

## 3. Code Structure

This project follows a clean, layered structure to maintain clarity, testability, and scalability.

**Repo layout (key paths)**  
```
src/
  app.ts                  # Express app setup
  server.ts               # HTTP server bootstrap
  config/
    env.ts                # Loads environment variables
    db.ts                 # MongoDB connection handler
  models/
    transcription.model.ts
  controllers/
    transcription.controller.ts
  services/
    transcription.service.ts
  routes/
    transcription.routes.ts
  utils/
    downloadAudio.ts
    errorHandler.ts
  dao/
    transcription.dao.ts
  integrations/
    azureIntegration.ts
  types/
    microsoft-cognitiveservices-speech-sdk.d.ts
  workers/
    workflowWorker.ts
tests/                    # Jest (+ Supertest) tests
```

Why this structure? Easy to maintain (logic isolated from routing), easy to test (framework-agnostic services), easy to extend (new providers/workflows), follows common TS backend patterns.

## 4. Assumptions Made

- Audio download is mocked; no real file downloads.  
- Transcription logic is mocked unless Azure endpoint is used.  
- MongoDB stores metadata only, not audio files.  
- Single-tenant; no user/org separation.  
- Workflows are time-based simulations, not production queues.  
- MongoDB available locally unless custom URL provided.  
- No auth layer (out of scope).  
- API accepts audio URLs, not file uploads/streaming.

## 5. Environment Setup

Install dependencies:  
`npm install`

Configure environment variables (`.env` example):  
```
PORT=4000
MONGO_URI=mongodb://localhost:27017/transcription_db

# Azure (optional)
AZURE_SPEECH_KEY=<your-key>
AZURE_REGION=<your-region>

# Mock download retry
DOWNLOAD_MAX_RETRIES=3
DOWNLOAD_RETRY_DELAY_MS=400
```

Start the server:  
`npm run dev`

Run tests:  
`npm test`

**Env Vars (summary)**  
- Required: `MONGO_URI`  
- Optional: `PORT` (default 3000), `AZURE_SPEECH_KEY`, `AZURE_REGION`/`AZURE_SPEECH_REGION`, `DOWNLOAD_MAX_RETRIES`, `DOWNLOAD_RETRY_DELAY_MS`, `AZURE_MAX_RETRIES`, `AZURE_INITIAL_BACKOFF_MS`

## 6. API Details

**POST /api/transcription**  
Request: `{ "audioUrl": "https://example.com/sample.mp3" }`  
Response: `{ "_id": "65ab12..." }`

**GET /api/transcriptions**  
Returns last 30 days of data.

**POST /api/azure-transcription**  
Same input as above; uses Azure Cognitive Speech SDK (or stub).

**Status codes (summary)**  
- POST /api/transcription — 201 on success, 400 if `audioUrl` is missing/invalid.  
- POST /api/azure-transcription — 201 on success, 400 if `audioUrl` is missing/invalid.  
- GET /api/transcriptions — 200 with recent items.  
- GET /health — 200 `{ status: "ok" }`.

## 7. MongoDB Indexing Strategy

The `/transcriptions` endpoint filters by a 30-day window: `{ createdAt: { $gte: cutoffDate } }`

Recommended index (100M+ records):  
`db.transcriptions.createIndex({ createdAt: -1 })`

Why this works: accelerates range queries, matches “latest first” access, avoids full scans.

Optional: TTL for auto-expiration:  
`db.transcriptions.createIndex({ createdAt: 1 }, { expireAfterSeconds: 31536000 })`

Consider sharding at very large scale (e.g., hashed `_id` or bucketed time field).

## 8. Scalability & System Design (10k+ Concurrent Requests)

This section outlines how the service evolves from minimal API to high concurrency.

**8.1 API Layer: Horizontal Scaling**  
Stateless API behind a load balancer; autoscale via K8s HPA/ECS on CPU/RPS/latency.

**8.2 Background Workers**  
Move transcription off the request path: API enqueues jobs (Redis/BullMQ, SQS, Kafka), workers process and update MongoDB. Benefits: predictable latency, absorbs spikes, independent scaling.

**8.3 Queueing System**  
Use retries with backoff, DLQ, visibility timeouts; ensure idempotency and at-least-once processing.

**8.4 MongoDB Scaling**  
Replica set for HA; read scaling on secondaries; shard if needed. Index on `createdAt`, `status`, `source`.

**8.5 Caching (Redis)**  
Cache recent transcriptions, idempotency keys, Azure call dedupe; support throttling.

**8.6 Azure Integration**  
Call from workers only; retries with backoff; circuit breaker; monitor latency/error rates.

**8.7 Observability**  
Track API latency (p95/p99), worker throughput, queue depth, Mongo slow queries, Azure failure rates, correlated error logs.
