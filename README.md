
# Luma 🛰️

Local-first AI-powered semantic retrieval for your files. Find anything using natural language, 100% offline and private.

## 📖 Documentation
- [Architecture & Technical Design](ARCHITECTURE.md) — Deep dive into Virtual Threads, WebFlux and gRPC.
- [Project Status & Roadmap](PROJECT_STATUS.md) — Current MVP progress and future features.

## 🚀 Getting Started

### Prerequisites
- Node.js 20+, Java 21, Python 3.11+
- Docker (for Qdrant)

### Run in Development
1. **Start Infrastructure:**
   ```bash
   docker-compose up -d qdrant
   ```
2. **Start All Services:**
   ```bash
   node tools/scripts/start-all.js
   ```

---

# Vision

Modern operating systems still rely heavily on:
- filenames
- folders
- manual organization

But humans remember files semantically:
- "the picture at the beach"
- "the contract I signed last month"
- "the screenshot with the red error"

Luma aims to become:
> "The semantic search layer your operating system should have had."

---

# Core Concepts

## Local-First

Luma is designed with a privacy-first architecture.

Files remain on the user's machine.
Embeddings, thumbnails, metadata, and indexing are handled locally.

The application only scans folders explicitly selected by the user.

---

# Semantic Retrieval

Luma does not rely primarily on:
- filenames
- tags
- folder names

Instead, it uses:
- image embeddings
- text embeddings
- OCR enrichment
- metadata-assisted ranking

to retrieve semantically relevant results.

---

# Query-Driven Indexing

Unlike traditional indexing systems that require scanning the entire disk before usage, Luma supports progressive query-driven indexing.

Example flow:
1. User selects folders/disks.
2. User enters a natural language query.
3. Luma progressively scans files.
4. Matching results appear in real-time.
5. Generated embeddings are cached for future searches.

This allows:
- faster onboarding
- lower initial compute cost
- immediate "magic moment"
- progressive semantic indexing

---

# Architecture

## Apps

### `desktop`
Electron + React + Vite desktop application.

Responsibilities:
- rich UI rendering
- folder selection
- search experience
- progressive result streaming
- thumbnail rendering
- orchestration bootstrap
- native desktop integrations

---

## Services

### `core-api`
Spring Boot (Java 21) + WebFlux orchestration service.

Responsibilities:
- filesystem scanning
- indexing orchestration
- thumbnail generation
- metadata extraction
- retrieval orchestration
- ranking pipelines
- cache management
- filesystem watchers
- WebSocket streaming
- communication with AI services

The backend acts as the semantic retrieval engine of Luma.

---

### `ai-service`
FastAPI (Python) inference service.

Responsibilities:
- image embeddings
- text embeddings
- OCR processing
- future multimodal enrichments

The AI service is intentionally isolated and replaceable.

---

## Shared

### `types`
Shared TypeScript definitions.

### `contracts`
Shared API contracts and DTOs.

### `config`
Shared environment and application configuration.

---

# Retrieval Pipeline

## Phase 1 — Fast Indexing

The initial indexing pipeline prioritizes:
- responsiveness
- low latency
- progressive usability

Pipeline:
```text
Filesystem Scan
    ↓
File Filtering
    ↓
Metadata Extraction
    ↓
Thumbnail Generation
    ↓
Embedding Generation
    ↓
Vector Persistence
````

---

## Phase 2 — AI Enrichment

Optional asynchronous enrichments:

* OCR
* face detection
* object detection
* clustering
* semantic grouping

These enrichments run progressively in the background.

---

# Search Pipeline

```text
User Query
    ↓
Text Embedding
    ↓
Vector Similarity Search
    ↓
Metadata Ranking
    ↓
Progressive Result Streaming
    ↓
UI Rendering
```

---

# Thumbnail System

Luma generates optimized thumbnail caches for images.

Purpose:

* fast rendering
* smooth scrolling
* responsive grids
* reduced memory consumption

Original files remain untouched.

Example:

```text
Original Image
    ↓
Thumbnail Generation
    ↓
Local Thumbnail Cache
```

---

# Embeddings & Vector Search

Luma uses multimodal embeddings for semantic retrieval.

Planned models:

* CLIP
* SigLIP

Potential OCR:

* PaddleOCR
* EasyOCR
* Tesseract

---

# Vector Database Strategy

## Metadata Storage

SQLite is used for:

* metadata
* paths
* hashes
* cache references
* indexing state

SQLite was selected because:

* lightweight
* local-first
* embeddable
* fast
* excellent for desktop applications

---

## Vector Search

Planned vector search options:

* Qdrant (preferred)
* sqlite-vector
* sqlite-vss

### Why Qdrant?

Qdrant provides:

* local vector search
* ANN indexing
* metadata filtering
* high retrieval performance
* lightweight deployment
* Docker compatibility

Qdrant will initially run locally alongside Luma.

---

# Tech Stack

## Frontend

* React
* TypeScript
* Vite
* TailwindCSS
* shadcn/ui
* Framer Motion
* Zustand
* TanStack Query

---

## Desktop

* Electron

---

## Backend

* Java 21
* Spring Boot 3.4
* WebFlux
* Gradle
* SQLite
* R2DBC

---

## AI

* Python 3.11
* FastAPI
* ONNX Runtime
* HuggingFace Transformers

---

## Vector Search

* Qdrant

---

# Communication Architecture

## Frontend ↔ Backend

* REST APIs
* WebSockets for streaming updates

## Electron IPC

Used only for:

* native dialogs
* OS integrations
* filesystem selection
* tray functionality

## Backend ↔ AI Service

* HTTP/REST communication

---

# Development Philosophy

Luma prioritizes:

* local-first architecture
* fast retrieval
* progressive indexing
* modular services
* AI-native UX
* beautiful interactions
* privacy-first design

The focus is not building a chatbot.

The focus is building:

> "A semantic retrieval engine for human memory."

---

# Getting Started

## Prerequisites

* Node.js 20+
* Java 21
* Python 3.11+
* Docker (recommended)
* npm

---

# Development

## Install dependencies

```bash
npm install
```

---

## Start Vector Database

```bash
docker-compose up -d qdrant
```

---

## Start AI Service

```bash
docker-compose up -d ai-service

# OR

cd services/ai-service
python main.py
```

---

## Start Backend

```bash
cd services/core-api
./gradlew bootRun
```

---

## Start Desktop App

```bash
npm run dev
```

---

# Build & Packaging

Build the complete desktop application:

```bash
node tools/scripts/build.js
```

Generated artifacts:

* Electron installer → `apps/desktop/dist`
* Spring Boot JAR → `services/core-api/build/libs`

---

# Project Structure

```text
/apps
  /desktop

/services
  /core-api
  /ai-service

/shared
  /contracts
  /types
  /config

/tools
  /scripts
```

---

# Future Roadmap

Planned features:

* OCR enrichment
* semantic clustering
* smart albums
* duplicate detection
* video embeddings
* semantic timelines
* cross-device sync
* collaborative retrieval
* enterprise semantic search

---

# Long-Term Vision

Luma is not simply a file search tool.

The long-term vision is to build:

* a semantic filesystem layer
* a multimodal retrieval engine
* an AI-native memory interface for local computing
gemini --resume e473e7f1-32b7-4601-be9e-d3c3a3c07e38 