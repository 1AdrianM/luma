# Luma Architecture 🛰️

Luma is built on a modern, high-performance stack designed for local-first AI processing. This document outlines the key architectural pillars that make Luma fast and efficient.

## 🏗️ The 3-Tier Stack

1.  **Cerebro (AI Service - Python):** Pure inference layer using `CLIP` and `gRPC`.
2.  **Corazón (Core API - Java):** High-throughput orchestration using `Virtual Threads` and `Spring WebFlux`.
3.  **Cara (Desktop App - Electron/React):** Modern UI providing real-time visual feedback.

---

## 🚀 Architectural Pillars

### 1. Java 21 Virtual Threads (The I/O Muscle)
Traditional platform threads are heavy and limited. Luma uses **Project Loom (Virtual Threads)** to handle massive I/O operations.
*   **Application:** Used for Filesystem Traversal, Thumbnail generation, and gRPC network calls.
*   **Why it's fast:** Virtual threads allow us to spawn thousands of concurrent tasks (one per image discovered) without the overhead of context switching. We can saturate disk I/O while maintaining a low memory footprint.

### 2. Spring WebFlux (The Streaming Radio)
To achieve "Query Driven Indexing" and "Progressive Results," we need real-time communication.
*   **Application:** Server-Sent Events (SSE) from the Core API to the Electron App.
*   **Why it's fast:** The API is non-blocking. It doesn't make the user wait for the scan to finish; it "broadcasts" every image discovery instantly through a reactive sink.

### 3. gRPC & Protobuf (The High-Speed Bridge)
Communication between Java and Python is usually a bottleneck. Luma solves this with gRPC.
*   **Application:** Sending binary image data to the AI Service and receiving 512-dimensional vectors.
*   **Why it's fast:** Unlike JSON (which requires Base64 encoding for binaries), gRPC sends raw bytes. This reduces payload size by ~33% and eliminates the CPU cost of string serialization.

### 4. Vector Database: Qdrant (The Semantic Memory)
Traditional databases can't "search" meanings. Luma uses Qdrant for vector similarity search.
*   **Application:** Storing CLIP embeddings and performing cosine similarity lookups.
*   **Why it's fast:** Qdrant uses HNSW (Hierarchical Navigable Small World) graphs, enabling semantic searches across thousands of images in less than 5ms.

---

## 🛠️ The Indexing Pipeline (Step-by-Step)

1.  **Discovery:** Java Virtual Threads walk the filesystem using `Files.walkFileTree`.
2.  **Preparation:** Java generates a 256x256 thumbnail and saves technical metadata in **SQLite**.
3.  **Inference:** Java sends the image to the Python AI Service via **gRPC**. Python returns a 512-float vector.
4.  **Persistence:** Java inserts the vector into **Qdrant**.
5.  **Streaming:** The discovery event is emitted via **WebFlux** to the UI, making the image "pop up" on screen immediately.

---

## 🔎 How Semantic Search Works

When you type *"A dog playing in the park"*:
1.  **Query Embedding:** Java asks Python for the vector representation of that specific text.
2.  **Vector Search:** Java sends that vector to Qdrant.
3.  **Mathematical Matching:** Qdrant finds points in 512D space that are "closest" to the query vector.
4.  **Metadata Retrieval:** Java takes the resulting IDs, joins them with **SQLite** metadata, and returns the full image paths to the UI.

---

## 📈 Roadmap to V2 (Optimization)
- **SigLIP Migration:** Move from OpenAI CLIP to Google's SigLIP for better zero-shot accuracy.
- **OCR Layer:** Integrate Tesseract/EasyOCR in the Python service to enable text-based image search (memes, screenshots).
- **Batching:** Implement request batching in the gRPC bridge to improve GPU utilization.
