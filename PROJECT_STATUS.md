# Luma Project Status

**Last sync:** DEVLOG.md (`/run/media/.../Luma/DEVLOG.md`)
**Git:** `master` · HEAD `10403d3` (refactor App.tsx + polish UI + watcher hardening) · **working tree limpio**

## Session continuity
<!-- El usuario registra aquí el ID de la sesión de opencode para retomar en otra ventana. -->
- **opencode session id:** _<pendiente de completar al cerrar>_
- **última fecha activa:** 2026-07-03 (sesión pausada ~10:29 AST, se reanuda después de 5 PM por política laboral)
- **próximo bloque a ejecutar:** Bloque 4.3 (lazy VectorService) → 4.1 (Duplicate Management) → 4.2 (OCR Enrichment); ver sección "Próxima sesión" más abajo.

> Historial de sesiones de Gemini CLI en `DEVLOG.md`. Para reanudar aquella:
> `gemini --resume e473e7f1-32b7-4601-be9e-d3c3a3c07e38`

### 🔄 RESUME HERE — estado exacto al pausar (2026-07-03 10:29 AST)
- **HEAD commit:** `87df917` (fix(core-api): lazy VectorService)
- **Working tree sucio (NO commitear todavía — 4.1 es half-done):**
  - `services/core-api/src/main/java/com/luma/service/TrashService.java` (nuevo, sin trackear)
  - `services/core-api/src/main/java/com/luma/api/LibraryController.java` (modificado — `DELETE /assets/{id}` + `POST /trash/{name}/restore`)
  - `services/core-api/src/main/java/com/luma/service/VectorService.java` (modificado — `deletePoint()`)
- **Backend 4.1 compila verde** (`./gradlew compileJava` → BUILD SUCCESSFUL in 4s)
- **Falta para cerrar 4.1:**
  1. Frontend: actualizar `apps/desktop/src/renderer/views/Duplicates.tsx` con botones **Trash** (por duplicado, llama `DELETE /api/library/assets/{id}`) y **Keep** (por grupo, no-op visual).
  2. Refrescar grupos tras trash.
  3. `tsc --noEmit` + `vite build` verde.
  4. Commit único con backend + frontend: `feat: duplicate management with .luma-trash soft-delete`.
- **Después:** smoke test e2e recomendado → luego 4.2 OCR Enrichment.

## Core Architecture
- **Desktop:** Electron + React + Vite + Tailwind (Abyss Pro UI — `App.tsx` ~486 líneas monolítico)
- **Core API:** Java 21 + Spring Boot + WebFlux + Virtual Threads (hibrido)
- **AI Service:** Python + FastAPI + CLIP (`openai/clip-vit-base-patch32`) + gRPC
- **Vector DB:** Qdrant (recomend API habilitada para self-similarity)
- **Metadata DB:** SQLite (JPA)

## Estado de features — PARTICIÓN ENTRE LO COMMITEADO Y EL WORKING TREE

### Commiteado (HEAD `6fc66c3`)
- [x] MVP v0.1 funcional (gRPC, scanner, thumbs, Qdrant, search, folder picker)
- [x] Abyss Pro UI nativization (commit de la sesión 13-jun)

### Sin commitear (trabajo de la sesión `e473e7f1` truncado por `BUILD FAILED`)
- [~] **Pro Workspace UI** — Dashboard + Inspector + Command History + Duplicates View + Library View (`App.tsx` modificado, `index.css` con tokens Abyss)
- [~] **Folder Watcher** — `FolderWatcherService.java` (WatchService + Virtual Threads)
- [~] **Duplicate Finder** — `DuplicateController.java` + `VectorService.findSimilar` vía `recommendAsync`
- [~] **Library API** — `LibraryController.java` (`/sources`, `/assets` paginado) + `SourceDto`
- [~] **Refactor `FilesystemScanner.processFile`** — extraído como método público para reuso por el watcher
- [~] **`StatsController`** — presente en el tree (no rastreado aún en diff)

> Acción obligatoria antes de cualquier nuevo trabajo: **commitear todo el working tree**
> y reproducir localmente el `BUILD FAILED in 4s` para resolverlo.

## Reporte de performance (de la sesión)
- Precision reportada: **~85% en queries de lenguaje natural**
- Latencia: cuasi-instantánea (CLIP ViT-B/32 en CPU + Qdrant HNSW local)

## Roadmap (textos vivos en `dev-thoughts.md` y `DEVLOG.md`)
- **PHASE 1 — Quick Wins:** OCR Enrichment · Duplicate Management UI · Folder Watcher (este último ya en código)
- **PHASE 2 — Growth:** Local Developer API (plugins Obsidian/Notion/Raycast)
- **PHASE 3 — Ambitious:** Video Semantic Search · Semantic Albums (virtuales, sin auto-mover archivos)

## How to Run
1. `docker-compose up -d qdrant`
2. `node tools/scripts/start-all.js`

> Última corrida reportada (15-jun 09:17): `BUILD FAILED in 4s`. **Verificado al cierre:** el Core
> API compila limpio (`./gradlew compileJava` → `BUILD SUCCESSFUL in 8s`). El fallo fue
> transitorio (archivos en mid-edit durante la sesión); no bloquea nuevo trabajo.

## Estado del plan (polish UI cerrado 2026-07-02)

4 commits semánticos aplicados en orden estricto (HEAD `10403d3`):

| Bloque | Commit | Qué |
|--------|--------|------|
| 0 — Higiene | `20bec2a` | Commit del working tree (Folder Watcher, Duplicates, Library) |
| 1 — Polish UI | `b4bb918` | Progress bar real, context menu, thumbnail placeholder, onboarding redirect |
| 3 — Hardening watcher | `1e06918` | findByPathOrderByModifiedAtDesc + debounce 500ms en watcher |
| 2 — Refactor | `10403d3` | App.tsx → 14 módulos (components/ + views/) + wire-fix handleStartIndexing |

**Verificaciones pasadas (2026-07-02):**
- `apps/desktop` tsc + vite build verdes
- Core API `./gradlew compileJava` y `bootRun` con Qdrant up → `Started LumaApplication`

## Próxima sesión — Bloque 4 (fase 1 real)

### Build error resuelto hoy
- Síntoma: `BUILD FAILED in 22s` sin causa visible en stacktrace.
- Causa: Qdrant no estaba running; `VectorService.@PostConstruct` aborta el contexto si no
  reachea `localhost:6334` al arranque, y `DuplicateController` lo arrastra.
- Fix: `docker compose up -d qdrant` (luma-qdrant-1, 1.18.2, gRPC 6334).
- Deuda abierta: hacer lazy connection + retry para soportar arranque sin Qdrant.

### TO-DO Bloque 4
- **4.1 Duplicate Management UI** — acciones Keep / Reveal / Move-to-trash. Definir la
  política "trash" (preferible `.luma-trash/` local por la cautela del usuario sobre
  control del disco).
- **4.2 OCR Enrichment** (lo que la sesión original dejó sin empezar):
  - Extender `luma.proto` con `ExtractText`.
  - PaddleOCR/EasyOCR en `services/ai-service/main.py`.
  - Columna `ocr_text` en `Metadata` + `schema.sql`.
  - Score híbrido en `SearchController` (visual + ocr + metadata).
  - Toggle "Include OCR matches" en UI.
- **4.3 Robustez arranque Core API** — lazy connection + 503 retry para VectorService.

### Smoke test end-to-end (recomendado antes de empezar Bloque 4)
1. `docker compose up -d qdrant`
2. `node tools/scripts/start-all.js`
3. Pick folder → ver progreso y assets indexándose
4. Search query → matches con barra de confianza en inspector
5. Library browsable; Duplicates listados
6. Right-click tile → Open / Reveal / Copy Path / Inspect


                                   ▄     
  █▀▀█ █▀▀█ █▀▀█ █▀▀▄ █▀▀▀ █▀▀█ █▀▀█ █▀▀█
  █  █ █  █ █▀▀▀ █  █ █    █  █ █  █ █▀▀▀
  ▀▀▀▀ █▀▀▀ ▀▀▀▀ ▀▀▀▀ ▀▀▀▀ ▀▀▀▀ ▀▀▀▀ ▀▀▀▀

  Session   Recopilar contexto de md, cache Gemini y git
  Continue  opencode -s ses_0dff736a1ffetdDZf5AWoWQEdr