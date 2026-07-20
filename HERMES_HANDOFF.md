# Hermes Handoff Briefing — Luma Industrial Memory

> Source-of-truth file for the orchestrator. Read this first; everything else
> (DEVLOG, MARKETING_STRATEGY, AGENTIC_ROADMAP, ARCHITECTURE, etc.) is referenced from here.

**Last sync:** 2026-07-04 (post-PM-strategy session, pre-handoff to Hermes)
**Git HEAD:** `1c86396` (docs(marketing): snapshot v0.1 marketing strategy)
**Working tree:** clean (only runtime binaries untracked: qdrant_storage, luma.db)
**Branch:** `master` (single branch, 10 commits, linear history)

---

## 0. What Luma is (one paragraph)

Luma is a **local-first AI semantic retrieval desktop application**. Users pick folders, the
app indexes their images into CLIP embeddings stored in Qdrant + metadata in SQLite, and
they can search by natural language ("beach sunset", "passport photo with blue background").
Nothing ever leaves the user's machine — no cloud, no accounts, no API keys. The product
pitch is *"spotlight for images, except it actually understands what's in the photo"*. The
long-term vision is the **orchestrator of specialized retrieval agents**, not a chat-over-files.

---

## 1. Stack & Repository Layout

```
Luma/
├── apps/desktop/         # Electron + React + Vite + Tailwind (the "Abyss Pro" UI)
│   └── src/
│       ├── main/         # Electron main process (folder picker IPC, etc.)
│       ├── preload/      # contextBridge API surface
│       └── renderer/     # React UI ← heavy refactor in commit 10403d3
│           ├── App.tsx              # state container + layout composition
│           ├── types.ts             # shared types (Metadata, ViewMode, etc.)
│           ├── components/          # Sidebar, SearchBar, InspectorPanel, AssetCard,
│           │                        # ContextMenu, StatusBar, LumaIcon, Primitives
│           └── views/               # Onboarding, Dashboard, Library, Duplicates, Results
├── services/
│   ├── ai-service/       # Python + FastAPI + CLIP + gRPC (the "Cerebro")
│   │   ├── main.py
│   │   ├── requirements.txt
│   │   └── Dockerfile
│   └── core-api/         # Java 21 + Spring Boot + WebFlux + Virtual Threads
│       └── src/main/java/com/luma/
│           ├── api/       # Controllers (Health, Stats, Search, Indexing, Library,
│           │              # Media, Duplicate) + dto/
│           ├── config/    # WebConfig, GlobalExceptionHandler
│           ├── data/      # Metadata (JPA entity)
│           ├── repository/ # MetadataRepository
│           ├── service/   # FilesystemScanner, ThumbnailService, VectorService,
│           │              # TrashService, AIServiceClient, FolderWatcherService,
│           │              # QdrantUnavailableException
│           ├── integration/ # gRPC client wrappers
│           └── LumaApplication.java
├── shared/
│   ├── contracts/luma.proto
│   └── types/index.ts
├── tools/scripts/         # start-all.js (dev orchestrator), build.js (packaging)
├── docker-compose.yml     # Qdrant service
├── *.md                   # docs (list below)
└── README.md              # high-level vision
```

### Key technology choices
- **Hybrid concurrency:** Virtual Threads for I/O (filesystem, thumbnails, gRPC network)
  + WebFlux for streaming (SSE of indexing results to desktop). Not exclusive — both, deliberately.
- **gRPC + protobuf** between Java and Python (not REST). Binary payloads, ~33% smaller than JSON.
- **Qdrant** for vector search (HNSW + cosine). Runs as a Docker container. REST 6333, gRPC 6334.
- **SQLite + JPA** for metadata (one row per indexed file).
- **CLIP ViT-B/32** (openai/clip-vit-base-patch32) — 512-dim embeddings, CPU-targeted.
- **Abyss palette** (from VSCode) — dark cyan-accent Pro-Explorer aesthetic. Not a
  Pinterest/Google lookalike. Explicit user veto on "vibecode AI" aesthetic.

### Quick start
```bash
docker compose up -d qdrant
node tools/scripts/start-all.js
```

---

## 2. Documentation Index (all MD files in the repo)

| File | Purpose | Audience |
|------|---------|----------|
| `README.md` | Vision + getting started + tech stack overview | anyone |
| `ARCHITECTURE.md` | 4 technical pillars (Virtual Threads, WebFlux, gRPC, Qdrant) | engineers |
| `Luma-Specification-v0.1.md` | Original MVP spec | historical reference |
| `DEVLOG.md` | Narrative log reconstructed from Gemini CLI sessions + 2026-07-02 polish session | engineers |
| `PROJECT_STATUS.md` | Living state of features + roadmap + session continuity | engineers |
| `dev-thoughts.md` | Tactical roadmap + ideas | engineers |
| `dev-thougthts.md` | Original Spanish brainstorm note (typo filename) | historical |
| `MARKETING_STRATEGY.md` | v0.1 go-to-market snapshot | product/marketing |
| `AGENTIC_ROADMAP.md` | PM's vision + technical synthesis (specialized retrieval agents) | engineers + PM |
| `HERMES_HANDOFF.md` | **THIS FILE — full briefing for the orchestrator** | Hermes |

---

## 3. Current Feature State (verified at handoff)

### ✅ Working (shipped, in master)
- Folder picker (Electron IPC) → progressive indexing with **real progress bar** (SSE stream)
- Semantic search via CLIP → ~85% query accuracy, sub-second latency
- Thumbnail cache (256x256) with robust filename-on-placeholder fallback
- **Folder Watcher** (live re-index on ENTRY_CREATE/ENTRY_MODIFY, debounced 500ms)
- **Duplicate Finder** via Qdrant recommend API (self-similarity > 98% threshold)
- **Duplicate Management UI** with Keep Original / Reveal / Trash buttons
- **Trash soft-delete** (`~/.luma/trash/`) — never destructive, restore endpoint available
- Library view (source cards grouped by parent dir + global asset grid, paginated)
- Pro-Explorer UI: dense grid, context menu (Open/Reveal/Copy Path/Inspect),
  double-click reveal, inspector panel with confidence bar
- **Resilient backend boot**: Core API starts even if Qdrant is down. Endpoints that
  depend on vectors return HTTP 503 `{status:qdrant_unavailable, retryable:true}`; the
  reconnect loop self-heals every 5s.
- Health endpoint, stats endpoint — light self-monitoring

### 🟡 In progress, not started yet (next up: OCR)

#### Bloque 4.2 — OCR Enrichment (PHASE 1, launch veto)

**What's needed, layer by layer:**

- `shared/contracts/luma.proto` — add new RPC:
  ```proto
  rpc ExtractText(ImageRequest) returns (TextResponse) {}
  ```
  Regenerate `luma_pb2.py` and `luma_pb2_grpc.py` in ai-service; regenerate Java stubs.

- `services/ai-service/main.py` — load EasyOCR (preferred over PaddleOCR for lighter
  deps; revisit if Spanish robustness is critical). Add `ExtractText` handler that takes
  bytes, runs OCR, returns top-1 text or full text. Cache model load at app startup.

- `services/core-api` Java side:
  - `Metadata.java` — add `private String ocrText;` field
  - `schema.sql` — `ALTER TABLE metadata ADD COLUMN ocr_text TEXT` (or document the
    migration path; `CREATE TABLE IF NOT EXISTS` doesn't re-apply UNIQUE when table
    exists — same debt applies here)
  - `AIServiceClient.java` — add `extractText(bytes, filename)` reactive wrapper
  - `FilesystemScanner.processFile` — call OCR async after image embedding; persist
    ocr_text on the metadata row
  - `SearchController.java` — hybrid score:
    `score = visual_similarity + ocr_similarity + metadata_boost`
    (spec'd in `Luma-Specification-v0.1.md` as Phase 2 ranking — accelerate to Phase 1)
  - `VectorService` — either store ocr embeddings separately (extra Qdrant collection
    `text_in_images`) or score OCR with a text embed pass via CLIP text encoder
- Frontend:
  - `SearchBar.tsx` — add toggle "Include OCR matches" (default on)
  - `InspectorPanel.tsx` — new section "Extracted Text" showing the OCR result for
    selected asset (great trust signal)

### ⏳ Not started — pre-launch veto list

Per `MARKETING_STRATEGY.md` section 7, the public launch-v1 is blocked on:

1. **OCR Enrichment** (above)
2. **In-app onboarding guide** — today's first run is opaqueness. Need a
   "click → index → try this query" wizard.
3. **Settings/preferences panel** — trash location, model selection (future SigLIP),
   clear cache, OCR on/off. Without settings, app feels toy.
4. **Real installer Win/Mac end-to-end** — `node tools/scripts/build.js` exists but
   untested outside Linux.
5. **Branding decision (Luma vs rename)** — `luma.io` and "Luma" name are taken by
   4-5 other products including an AI flows tool. Veto on any public landing page.

### ⏳ Planned, larger features (PHASE 2-4)

- **Reasoning layer (local LLM, 3B-7B quantized)** — Phi-3-mini / Qwen2.5-3B / Llama-3.2-3B
  via llama.cpp or onnxruntime-genai. **MUST be local; cloud reasoning kills the brand.**
  See `AGENTIC_ROADMAP.md` for the retrieve-then-reason architecture.

- **Bounded agentic capabilities** — see `AGENTIC_ROADMAP.md`. The PM's vision is the
  retrieved engine is *the orchestrator* of specialized agents (Search Planner,
  Search Recovery, Library Health, Memory Curator, Intake Agent, etc.). All operate on
  **representations**, never on real file paths directly. Confirmation gate is the
  universal license for agentic at all.

- **Automation recipes** — `FolderWatcherService` is the seed. Cron jobs, scheduled
  library audits, OCR-on-ingest, etc.

- **Local Developer API** — expose REST/gRPC endpoints, let community build Obsidian/
  Notion/Raycast plugins.

- **Video Semantic Search** — keyframes index in background. High CPU/GPU cost; defer.

- **Cross-device sync** — would require a managed subscription service (only acceptable
  subscription tier; core app remains one-time purchase).

---

## 4. Architectural Decisions (locked, do not undo)

### 4.1 Hybrid concurrency (Virtual Threads + WebFlux)
Virtual Threads execute heavy I/O (filesystem walk, thumbnail generation, gRPC calls);
WebFlux wraps those to expose SSE streams of progressive results. This is **not
redundant** — each handles a different concern. Removing either one breaks the design.

### 4.2 gRPC + protobuf for Java↔Python
Native binary protocol, no Base64. Reduces payload ~33% vs JSON, removes serialization CPU.
Do not refactor to REST "for simplicity"; it's the right call for this workload.

### 4.3 Local-first is identity, not feature
$0 cost, $0 API keys, 0 telemetry, 0 cloud. Adding cloud reasoning would invalidate the
brand promise. Cloud sync (when added) must be opt-in and exist at the level of an *extra*
subscription service, never required for core functionality.

### 4.4 Soft-delete policy (user constraint, absolute)
*"No darle total control sobre el disco porque es peligroso."* Every destructive or
organizing action (delete, move, album population) goes to staging
(`~/.luma/trash/` or virtual-albums-in-metadata-only). User confirms.

### 4.5 Pro-Explorer Density UI (not Pinterest/Google)
Strict grid, high density, no masonry, no hero after onboarding. Cyan accent = strong
match, grayscale/dimmed = weak match. The user explicitly rejected look-a-likes of
Pinterest, Google Photos, and "AI vibecode" generic designs.

### 4.6 Architecture must self-heal, not fail-fast
Verified commit `87df917`: Core API starts with Qdrant down. Same pattern must extend to
the AI service. Service-level degradation (503 with `retryable:true`) beat; startup
aborts are unacceptable. Future agents/integrations should follow the same lazy pattern.

### 4.7 Monolith last, modular when needed
Until commit `10403d3`, App.tsx was 528 lines of inline components. After refactor, the
desktop renderer has `components/` and `views/`. Follow the pattern: a view per screen,
a component per reusable UI primitive. The previous monolith grew without bound and
swallowed new features invisibly.

---

## 5. Codebase Conventions

### Java (core-api)
- Lombok everywhere (`@Data`, `@Builder`, `@RequiredArgsConstructor`, `@Slf4j`).
- Controllers in `com.luma.api` use `@RestController` + `@RequestMapping`.
- DTOs in `com.luma.api.dto` with `@Data @Builder @AllArgsConstructor @NoArgsConstructor`.
- Services in `com.luma.service` are `@Service`, constructor-injected via Lombok.
- Reactive endpoints via `Flux<T>` and `Mono<T>`. Blocking work wrapped in
  `Mono.fromCallable()` to avoid thread starvation.
- `@PostConstruct` for resource acquisition, `@PreDestroy` for cleanup.
- Log messages frequently include emoji 🛰️🔍📡🎯 — used as visual anchors in the
  terminal tail. Don't strip them.

### TypeScript (desktop)
- No classes; functional components with hooks.
- `motion.div` from framer-motion for layout animation, `AnimatePresence` for transitions.
- TailwindCSS classes inline; arbitrary values `bg-[var(--bg1)]` referencing CSS tokens.
- `var(--*)` comes from `index.css` :root. Tokens: `--bg0` to `--bg3`, `--text0` to
  `--text-dead`, `--border0`, `--accent`.
- Sizes in `text-[NNpx]` and `tracking[0.NNem]` — tight, monospace-heavy, uppercase.
- No CSS-in-JS, no styled-components. Tailwind only.
- Components are stateless unless they need local UI state (e.g., `useState` for img error
  flag in AssetCard).

### Python (ai-service)
- FastAPI + gRPC stubs (`luma_pb2.py`, `luma_pb2_grpc.py` — regenerated from `luma.proto`).
- ONNX runtime for CLIP. Model loaded once at startup, reused.
- Globals for `clip_model`, `clip_preprocess` — fine for single-worker desktop.
- Dockerfile uses python:3.11-slim, installs via requirements.txt.

### Shared contracts
- `shared/contracts/luma.proto` is the source of truth.
- After modifying it, regenerate both Python stubs (`python -m grpc_tools.protoc ...`)
  and Java stubs (Gradle `generateProto` task).

---

## 6. Verification Commands (use these!)

After any change, run **all of these** before considering work done:

```bash
# Java backend compiles
cd services/core-api && bash gradlew compileJava
# expected: BUILD SUCCESSFUL

# Desktop renderer type-checks
cd apps/desktop && npx tsc --noEmit -p tsconfig.json
# expected: no output (success)

# Desktop renderer builds
cd apps/desktop && npx vite build
# expected: ✓ built in ~15s with bundler output for renderer + main + preload

# Full app startup (with infra)
docker compose up -d qdrant
node tools/scripts/start-all.js

# Backend self-test (with qdrant up)
cd services/core-api && bash gradlew bootRun
# expected: "Started LumaApplication in ~15s"

# Backend robustness test (qdrant down should also boot)
docker compose stop qdrant
cd services/core-api && bash gradlew bootRun
# expected: starts anyway, warns "Qdrant not reachable ... retrying in 5s"
# GET http://localhost:8080/api/duplicates → HTTP 503 with retryable:true
# GET http://localhost:8080/api/health    → HTTP 200 UP
```

**Lint/format commands**: none configured yet (no ESLint config, no Prettier config,
no Checkstyle). If establishing one, write to `AGENTS.md` so the orchestrator picks it up.

---

## 7. Session Continuity (sources of state for Hermes)

### Past Gemini CLI sessions (`~/.gemini/tmp/luma-1/chats/`)
| Date | Session ID | Note |
|------|------------|------|
| 2026-05-18 | `0127d689` | Ideation |
| **2026-06-13** | **`e473e7f1-32b7-4601-be9e-d3c3a3c07e38`** | **Marathon session — entire project history** |
| 2026-06-13 17:15 | `e473e7f1` (resumed) | Compact resume |
| 2026-06-16 | `459423ea` | Mostly tool calls; OCR question left unanswered |
| 2026-06-24 | `486e80f9` | Only auth session |
| 2026-07-01 | `4a88dc33` | Only context + auto-update failed |

To resume the marathon session:
```
gemini --resume e473e7f1-32b7-4601-be9e-d3c3a3c07e38
```

### Current Opencode session
The user (atomic_dev25) has been orchestrating this work in two opencode sessions:
- **Session 1:** polish UI + refactor + lazy VectorService + Duplicate Management
- **Session 2 (current):** markdown consolidation + agentic roadmap + handoff

The user will record opencode session IDs in `PROJECT_STATUS.md` under
`## Session continuity`.

---

## 8. Open Decisions / Veto Points awaiting Product

These are **not** for the orchestrator to decide; they are explicitly the user's:

1. **Branding — renaming Luma or acquiring a domain.** Veto on public landing page.
   Suggested renaming candidates (not yet discussed): "Remembra", "Mnemos", "Volta",
   "Pillar", "Cortex". User must own this.

2. **Pricing model.** MARKETING_STRATEGY.md recommends $39 personal / $79 pro / 14-day
   trial. User must confirm.

3. **Agentic direction adoption.** AGENTIC_ROADMAP.md proposes repositioning Luma as
   "intelligent retrieval engine with specialized agents". If adopted, this reshapes
   the roadmap and reorders PHASE 2 to be "Reasoning query mode" instead of "Local Dev API".

4. **Model selection for reasoning layer (when added).** Phi-3-mini vs Qwen2.5-3B vs
   Llama-3.2-3B. Trade-offs: licensing, multilingual, quantization availability, speed.

5. **Should Library Health be in v1 public launch or in Phase 2?** It's vendible
   without OCR dependency and almost entirely built from existing pieces. User to decide
   sequencing.

---

## 9. Working Tree Hygiene Policy

The working tree at handoff time is **clean** except for untracked runtime binaries
(`qdrant_storage/`, `services/core-api/luma.db`). These should NEVER be committed:
they're runtime state of the user's local indexed library.

`.gitignore` currently excludes:
- `*.sqlite`, `*.sqlite-journal` — but Luma's db is named `luma.db` (no extension match).
  Consider adding `*.db` to `.gitignore` or naming it `luma.sqlite` to align.

The `qdrant_storage/` directory should also be added to `.gitignore` — it currently shows
up as thousands of modified binaries between runs. See `to-do` below.

### Hygiene TODOs (do soon, low-priority)
- Add `*.db` and `qdrant_storage/` to `.gitignore`.
- Add `AGENTS.md` with the verification commands from section 6 so the orchestrator
  picks them up automatically.

---

## 10. The Next Three Sessions (recommended order, pending user OK)

Assuming the user adopts the agentic-poetic but practical direction (PM vision + my safety
analysis), here's the recommended execution order:

### Session A — Close out PHASE 1 launch vetos
1. Bloque 4.2: OCR Enrichment (end-to-end per section 3 of this doc)
2. In-app onboarding wizard
3. Settings/preferences panel
4. Real installer smoke test (Win + Mac, at minimum via VM)
5. Branding decision (user-driven)

Output: v1 public launch candidate.

### Session B — Phase 2 reasoning layer
1. Add quantized 3B-7B local LLM to `ai-service` (gRPC `Reason` RPC).
2. Wire retrieve-then-reason pipeline in `core-api`.
3. UI: post-retrieval justification in inspector panel ("Why this match").
4. UI: opt-in reasoning toggle on answer mode.
5. README + landing copy updated to reflect retrieval-engine positioning.

### Session C — First agentic features (per AGENTIC_ROADMAP.md)
1. **Agent 3: Search Recovery** (cheapest wow — zero-results handler that expands query
   and retries).
2. **Agent 6: Library Health** (vendible — aggregates duplicates + screenshots + blurry
   + text-less into a review tray).
3. **Agent 7: Memory Curator** (vendible — virtual-album proposals requiring confirmation).
4. **Agent 1: Search Planner** (invisible moat — query expansion via small LLM).
5. **Agent 4: Progressive Search** (formalize what already partially exists as stream).

Agents inherit the **propose, don't execute** principle. Virtual = always over
representations; destructive = always to staging with confirmation gate.

---

## 11. People Involved

- **atomic_dev25** — owner, dev, final product decision-maker.
- **1AdrianM <20198252@itla.edu.do>** — git author (same user).
- **"PM agent"** — the user's other AI (not opencode) acting as product manager in
  parallel. Delivered the 9-agent specialized-retrieval vision that is now captured in
  `AGENTIC_ROADMAP.md`. Hermes should treat PM-agent's vision as **product N henceforward**,
  with the caveats already documented in `AGENTIC_ROADMAP.md` (UI visibility, deterministic
  orchestration policy, post-retrieval reasoning still needed for trust).

---

## 12. Closing — for Hermes specifically

The user (atomic_dev25) is bringing you in as **orchestrator** of the next phase of
Luma. You receive:

- A working v0.1 desktop app (local-first semantic search + duplicate management)
- A clean git history (10 commits, linear, signed by 1AdrianM)
- Two living markdown knowledge bases already in repo: DEVLOG (technical narrative) and
  PROJECT_STATUS (live state + continuity).
- A captured product/marketing snapshot (MARKETING_STRATEGY.md).
- A captured agentic vision from the PM (AGENTIC_ROADMAP.md, written by opencode).
- A resilient backend pattern (lazy VectorService + 503 advice) you can reuse for any
  future "external dep may be down" components.
- A modularized frontend codebase (App.tsx + views/ + components/).

**Your mandate, as I understand it** is to drive the implementation forward in the order
recommended in section 10, surfacing decisions to atomic_dev25 (the vetos in section 8),
running verification commands from section 6 after every change, and writing new commits
that match the conventions in section 5. Don't drift the architecture (section 4). Don't
ship cloud reasoning (it kills the brand). Don't bypass confirmation gates (it kills trust).

The existing orchestrator log (`DEVLOG.md`) is your reference for how prior sessions
documented their decisions — keep appending to it as you go.

The existing `PROJECT_STATUS.md` `## Session continuity` section is where the user records
session IDs; respect that and update it as the state moves.

Welcome to Luma. The miss is fixing what the OS got wrong about filenames — semantically,
privately, locally. 👋