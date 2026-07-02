# Luma Project Status

**Last sync:** DEVLOG.md (`/run/media/.../Luma/DEVLOG.md`)
**Git:** `master` · HEAD `6fc66c3` (Abyss Pro nativization) · **working tree sucio**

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

## Estado del plan (polish UI en curso)
Trabajo activo: **UI polish** (ver `PLAN.md` en HEAD tras commit, o sección siguiente en `DEVLOG.md`).
Pendientes UI detectados:
- Hero "Memory Retrieval" permanece como onboarding (`isHome`) — la idea era redirigirlo a "Recent Searches" tras primer indexado.
- Sin barra de progreso durante escaneo de folder/disks.
- Thumbnails faltantes: ~60–70 de cada 100 imágenes fallan → requiere placeholder/ícono genérico robusto.
- Sensación aún "web" — reforzar affordances de desktop (menús contextuales, double-click reveal, drag-and-drop nativo).