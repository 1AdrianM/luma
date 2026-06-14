# Luma MVP Specification

## Overview

Luma is a local-first AI-powered semantic search desktop application.

Users can find images using natural language instead of relying on filenames, folders, or manual organization.

Example queries:

- "passport photo with blue background"
- "picture of me wearing a black shirt"
- "photo at the beach"
- "screenshot with a database error"

The system uses semantic embeddings to match user intent against local files.

---

# Problem Statement

Traditional operating systems rely on:

- filenames
- folder structures
- manual organization

Humans remember files semantically.

Examples:

❌ IMG_8912.jpg

✅ "The photo where I'm wearing a red shirt"

Luma bridges this gap by allowing semantic retrieval of local files.

---

# Product Goals

The MVP must:

1. Allow users to select folders for scanning.
2. Accept natural language search queries.
3. Generate semantic embeddings.
4. Find relevant images using vector similarity.
5. Display results progressively.
6. Operate entirely on the local machine.

---

# Non Goals

The MVP will NOT include:

- cloud sync
- user accounts
- subscriptions
- face recognition
- video indexing
- smart albums
- document OCR
- enterprise features
- mobile applications

These are future roadmap items.

---

# User Flow

## Search Workflow

1. User launches Luma.
2. User selects one or more folders.
3. User enters a search query.
4. Luma begins query-driven indexing.
5. Matching images appear progressively.
6. User opens the desired file.

---

# Architecture

## Desktop

Technology:
- Electron
- React
- TypeScript

Responsibilities:
- UI
- Folder selection
- Search interactions
- Thumbnail rendering
- Result visualization

---

## Core API

Technology:
- Java 21
- Spring Boot
- WebFlux

Responsibilities:
- Filesystem traversal
- Metadata extraction
- Thumbnail orchestration
- Embedding orchestration
- Search ranking
- Progress streaming

---

## AI Service

Technology:
- Python
- FastAPI

Responsibilities:
- Image embeddings
- Text embeddings

Future:
- OCR
- Face detection
- Object detection

---

# Query Driven Indexing

Luma does not require complete indexing before search.

Instead:

Query
→ Folder Selection
→ Progressive Scan
→ Progressive Embeddings
→ Progressive Results

Benefits:

- Immediate value
- Reduced onboarding time
- Faster first search

---

# Filesystem Traversal

Implementation:

Java NIO

Preferred API:

Files.walkFileTree()

Requirements:

- Recursive traversal
- Permission handling
- Folder filtering
- File type filtering
- Cancellation support

---

# Supported File Types

MVP:

Images only

Supported formats:

- jpg
- jpeg
- png
- webp

Future:

- pdf
- docx
- videos

---

# Metadata Extraction

For each file store:

- path
- filename
- extension
- size
- createdAt
- modifiedAt
- width
- height

Metadata stored in SQLite.

---

# Thumbnail System

Purpose:

Fast UI rendering.

For every image:

Generate:

256x256 thumbnail

Store:

Local thumbnail cache

Original files remain untouched.

---

# Embedding Pipeline

## Query Embedding

User query:

"passport photo"

↓

Generate text embedding.

---

## Image Embedding

Image

↓

Generate visual embedding.

---

## Model

Initial candidates:

- CLIP
- SigLIP

Model selection to be finalized during implementation.

---

# Similarity Search

Metric:

Cosine Similarity

Workflow:

query_embedding

↓

image_embedding

↓

similarity score

↓

ranking

---

# Search Ranking

MVP:

score = visual_similarity

Future:

score =
visual_similarity +
ocr_similarity +
metadata_boost

---

# Progressive Results

Results should stream while scanning.

Users should not wait for complete traversal.

Behavior:

New matches appear immediately as they are discovered.

---

# Persistence

## SQLite

Stores:

- metadata
- scan state
- thumbnail references

---

## Qdrant

Stores:

- image embeddings

Purpose:

High-performance vector similarity search.

---

# Concurrency Model

Implementation:

Java Virtual Threads

Used for:

- filesystem scanning
- metadata extraction
- thumbnail generation
- AI service communication

---

# Communication

Frontend ↔ Backend

- REST
- WebSockets

Backend ↔ AI Service

Phase 1:
- REST

Phase 2:
- gRPC

---

# Success Criteria

The MVP is considered successful if:

1. User can search a folder of images.
2. Semantic matches are returned.
3. Results appear progressively.
4. Search feels significantly better than filename-based search.

---

# Future Roadmap

## V2

- OCR enrichment
- Metadata boosting
- Persistent indexing
- Incremental indexing

## V3

- Video embeddings
- Face detection
- Smart albums
- Semantic clustering

## V4

- SaaS synchronization
- Team workspaces
- Enterprise search