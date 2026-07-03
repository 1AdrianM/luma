# Luma Development Log

Registro de decisiones, hallazgos y narrativa de desarrollo reconstruida desde las sesiones
de Gemini CLI (`~/.gemini/tmp/luma-{,1}/chats`). Cubre lo NO reflejado en los commits.

---

## Sesiones analizadas (cache Gemini CLI)

| Fecha | ID | Contenido |
|-------|----|-----------|
| 2026-05-18 | `0127d689` | Ideación inicial (carpeta `luma/`) |
| **2026-06-13** | **`e473e7f1`** | **Maratón — toda la historia del proyecto (21 MB / 1499 msgs)** |
| 2026-06-13 | `e473e7f1` (resumen 17:15) | Resume anterior para nueva ventana |
| 2026-06-16 | `459423ea` | Intento de recuperar contexto + pregunta OCR (sólo tool-calls) |
| 2026-06-24 | `486e80f9` | Solo autenticación, sin trabajo |
| 2026-07-01 | `4a88dc33` | Solo contexto, falló auto-update del CLI |

> La única con sustancia real es la `e473e7f1` del 13-jun (referenciada al final del README
> como `gemini --resume e473e7f1-32b7-4601-be9e-d3c3a3c07e38`).

---

## Cronología reconstruida (sesión `e473e7f1`, 13–15 jun)

### 1. Kickoff arquitectural
- Base: `Luma-Specification-v0.1.md`.
- Decisión validada: **hibridismo WebFlux + Virtual Threads** (no uno u otro).
  - Virtual Threads → I/O pesado (scan, thumbs, gRPC).
  - WebFlux → streaming/SSE de resultados progresivos.
- Comunicación Java↔Python: **gRPC + protobuf binario** (evita Base64/JSON, ~33% menos payload).
- Costos: **$0 / cero API keys** — 100% local (CLIP onnx, Qdrant embedded, SQLite).

### 2. Implementación fase a fase
Folder picker nativo (Electron IPC) → stream de indexación SSE → persistencia SQLite.
Bugs resueltos durante la sesión:
- `spawn /bin/sh ENOENT` en start-all.js.
- UI mostraba skeleton que no carga.
- `IncorrectResultSizeDataAccessException` — `findFirstByPath` devolvía múltiples filas
  (carpetas re-escaneadas creaban duplicados en SQLite).

### 3. Primer run exitoso
Reporte del usuario: *"funciona, tremendo, ~85% de precisión en queries, bastante rápido"*.
De esta sesión nació `ARCHITECTURE.md` con los 4 pilares:
**Virtual Threads · WebFlux · gRPC · Qdrant HNSW**.

### 4. Nace la estética "Abyss Pro"
- Inspiración: theme Abyss de VSCode.
- **Crítica explícita del usuario**: *"siento que grita AI y vibecode por doquier"*.
  Rechazó look "Pinterest/Google".
- Decisión: **Pro-Explorer Density** (high density, strict grid, no masonry).
- Señales de confianza visual: borde cian (`--accent`) para matches fuertes, gradient para
  matches débiles (`opacity-30 grayscale` en `<0.65`).

### 5. Dos revisiones con "agente externo"
El usuario pegó prompts de role-play ("Senior Product Designer…",
"Luma Desktopification & Workspace Evolution Review") para validar la dirección.
Conclusiones adoptadas: pasar de *"Web App Inside Electron"* a
*"Professional Desktop Workspace"* sin sacrificar densidad informational.

### 6. Commit intermedio + redesign
> *"commiteas lo que tenemos en este punto y adelante con el redesign"*
→ corresponde a `6fc66c3` (Abyss Pro nativization + thumb handling).

### 7. Design System propuesto
Estructura sugerida (aún no implementada en módulos separados):
`tokens.js` · `Dashboard.jsx` root · `Sidebar` · `SearchBar` · `DashboardCenter`.
El usuario notó: *"vi que eliminaste la animación de análisis de folder"* — cambio
inconsciente que se recuperó parcialmente más adelante.

### 8. Feature "Library"
> *"tenemos un boton que va library, que seria library exactamente… un conjunto de
> carpetas (Cards) que nos da acceso a un folder ya escaneado?"*
→ *"me gusta tu propuesta, por que no la hacemos funcional"*.
Corresponde a `LibraryController.java` (sin commitear).

### 9. Roadmap en `dev-thoughts.md`
Ideas guardadas esa sesión (ya plasmadas en el archivo):
- OCR Enrichment (EasyOCR/PaddleOCR)
- Folder Watchers (Java `WatchService`)
- Duplicate & Near-Duplicate Finder (vector math)
- Local Developer API (plugins Obsidian/Notion/Raycast)
- Video Semantic Search (keyframes en idle)
- **Semantic Albums virtuales** — el usuario enfatizó: *"no darle total control sobre
  el disco (porque esto es peligroso)"*. Los álbumes son virtual folders; el destino en
  disco siempre lo decide el humano.

Validaron las ideas con un "experto" externo y acordaron: **PHASE 1 = Quick Wins primero**.

### 10. Implementación post-roadmap
"procede con el siguiente feature, luego probamos todo" → build de los features PHASE 1.
**Al final de la sesión: `BUILD FAILED in 4s`** (15-jun 09:17). Coincide con la
introducción de los archivos que aún están **sin commitear** en el working tree:
- `FolderWatcherService.java`
- `DuplicateController.java` + `DuplicateGroupDto.java`
- `LibraryController.java` + `SourceDto.java`
- `VectorService.findSimilar` (recommend API de Qdrant)
- `FilesystemScanner.processFile` (refactor público para reuso por el watcher)

### 11. Pregunta final de OCR (sin respuesta)
La sesión del 16-jun preguntó: *"is the ocr feature on the works or already implemented?"*
— se cortó por fallo de auto-update del CLI.

**Respuesta real al cierre**: OCR NO está implementado; sólo anotado en `dev-thoughts.md`.
Lo que sí quedó código (sin commit): Folder Watcher + Duplicate Finder + Library.

---

## Hallazgos técnicos no documentados

### Features implementados pero no commiteados
- **`FolderWatcherService`** — `WatchService` con Virtual Threads (`ENTRY_CREATE`/`ENTRY_MODIFY`),
  reutiliza `scanner.processFile`.
- **`DuplicateController`** — `GET /api/duplicates?threshold=0.98` vía `recommendAsync` de Qdrant.
- **`LibraryController`** — `GET /api/library/sources` (agrupa por dir padre) y
  `GET /api/library/assets` (paginado).
- **`VectorService.findSimilar(pointId, limit, threshold)`** — recommend API para self-similarity.

### Bugs detectados
- `BUILD FAILED in 4s` al final de la sesión (15-jun). **Verificado al cierre de este análisis
  (2026-07-01):** `./gradlew compileJava` → `BUILD SUCCESSFUL in 8s`. El fallo fue
  transitorio (probablemente edit in-flight); no bloquea nuevo trabajo.
- El endpoint `findFirstByPath` ya producía `IncorrectResultSizeDataAccessException`; el
  re-escaneo duplicaba filas. El `findFirst...` puede seguir sin ser robusto si el watcher
  dispara dos veces el mismo archivo (ENTRY_CREATE + ENTRY_MODIFY seguidos).

### Estado real vs PROJECT_STATUS
`PROJECT_STATUS.md` marca como completados:
- [x] Folder Watcher
- [x] Duplicate Finder
- [x] Pro Workspace UI (Dashboard, Inspector, Command History)

PERO estos cambios **no están commiteados** — son working tree sucio. Comprometerlos
es prerrequisito antes de todo nuevo trabajo.

---

## Decisión arquitectural pendiente
La decisión de adoptar el modelo "híbrido" (Virtual Threads + WebFlux) fue explícita pero
**no está documentada line-by-line en ARCHITECTURE.md**. Sugerencia: añadir un párrafo
"hybrid bridge" que explique que Virtual Threads ejecutan los bloques y WebFlux envuelve
cada bloque para stream/SSE — esto evita que futuros contribuidores lo deshagan por
"redundancia".

---

## 2026-07-02 — Sesión de polish UI y refactor

### Build error encontrado (diagnóstico)
Síntoma: `./gradlew bootRun` terminaba con `BUILD FAILED in 22s` y el stacktrace de
Gradle no revelaba la causa. Filtrando por `Caused by` se identificó:

```
UnsatisfiedDependencyException: Error creating bean with name 'duplicateController'
  └── 'vectorService': Invocation of init method failed
        └── io.grpc.StatusRuntimeException: UNAVAILABLE: io exception
              └── ConnectException: finishConnect failed: localhost/[::1]:6334
```

**Causa raíz:** Qdrant no estaba corriendo. `VectorService` tiene un init-method
(`@PostConstruct`) que bloquea el contexto de Spring si no puede reachear Qdrant al
arranque, y `DuplicateController` no puede inyectar el bean muerto → falla en cascada.

**Acción tomada:** `docker compose up -d qdrant` → subió el contenedor `luma-qdrant-1`
(Qdrant 1.18.2, REST 6333 / gRPC 6334) → `bootRun` terminó en
`Started LumaApplication in 15.699 seconds`.

**Riesgo abierto (deuda técnica):** el arranque de Core API es **hard-coded-dependiente**
de que Qdrant esté vivo en t=0. No hay reconnect ni fallback. Recomendación para
próxima sesión: hacer que `VectorService` no aborte el contexto si Qdrant no responde
en el init, y que los endpoints que dependan de vectores respondan 503 con retry
(lazy connection). Esto permite testing del backend con Qdrant abajo.

---

## Commits de la sesión 2026-07-02

| Commit | Bloque | Descripción |
|--------|--------|--------------|
| `20bec2a` | 0 — Higiene | Commit del working tree sucio dejado por la sesión `e473e7f1`: FolderWatcher, Duplicate Finder, Library API, ProjectStatus y DevLog. |
| `b4bb918` | 1 — Polish UI | Progress bar real durante escaneo (stream SSE); menú contextual desktop (Open / Reveal / Copy Path / Inspect) con doble-click reveal; placeholder de thumbnail robusto (tile con filename en vez de `opacity-10`); onboarding redirige a dashboard una vez hay historial. |
| `1e06918` | 3 — Hardening watcher | `MetadataRepository.findByPathOrderByModifiedAtDesc` + `findLatestByPath` reemplazan `findFirstByPath` (ya no throw bajo >/1 row); `FilesystemScanner.processFile` purga stale dup rows; `FolderWatcherService` debounce 500 ms por path (ScheduledExecutor) para colapsar ENTRY_CREATE + ENTRY_MODIFY. |
| `10403d3` | 2 — Refactor | `App.tsx` de 528 líneas → orquestador + 9 módulos en `components/` y 5 vistas en `views/`. Wire-fix: `handleStartIndexing` estaba definido pero nunca invocado → pick folder era no-op; ahora se encadena desde `handleSelectFolder`. |

### Verificaciones pasadas
- `./gradlew compileJava` → `BUILD SUCCESSFUL`
- `apps/desktop`: `tsc --noEmit` limpio + `vite build` verde (renderer + main + preload)
- `./gradlew bootRun` con Qdrant up → `Started LumaApplication in 15.699 seconds`

### Hallazgos no triviales
- **Wire-break silencioso heredado:** `handleStartIndexing` era dead code desde el MVP.
  El "pick folder no escanea" reportado por el usuario en sesiones previas era este bug,
  no de scanner. Corregido en `10403d3`.
- **No-idempotencia del schema:** `CREATE TABLE IF NOT EXISTS` no re-aplica UNIQUE cuando
  la tabla ya existe sin la constraint. Las dup rows acumuladas durante las sesiones
  previas disparaban `IncorrectResultSizeDataAccessException`. La purga incremental en
  `processFile` restaura la surface UNIQUE archivo-a-archivo, sin migración destructiva.

---

## Pendiente para la próxima sesión — Bloque 4 (Phase 1 real)

### 4.1 — Duplicate Management UI (frontend, alcance mediano)
- `Duplicates.tsx` hoy sólo lista grupos. Añadir acciones por grupo:
  - `Keep original` (no-op, marca el grupo como resuelto en UI).
  - `Reveal` (ya existe por duplicado).
  - `Move duplicate to trash` → requiere endpoint `DELETE /api/library/{id}` que mueva
    el archivo real (con la cautela explícita del usuario: *"no darle total control sobre
    el disco, es peligroso"*). Decisión pendiente:ите mover a una `.luma-trash/` local
    en vez de `Trash` del SO, para mid-control.
- Refrescar grupos tras acción.

### 4.2 — OCR Enrichment (cross-layer, alcance grande)
**Lo que falta por hacer** (la pregunta final sin respuesta de la sesión `e473e7f1`):
- Extender `shared/contracts/luma.proto` con un nuevo RPC `ExtractText(ImageRequest)
  returns (TextResponse)`.
- Implementar en `services/ai-service/main.py` con PaddleOCR o EasyOCR (preferir
  EasyOCR por dependencias más livianas; PaddleOCR si se quiere español robusto).
- En el `AIServiceClient` de Java agregar `extractText(bytes, filename)` con reactive
  wrap del stub gRPC.
- Persistir OCR text en `Metadata` (nueva columna `ocr_text TEXT`) y `schema.sql`.
- Integrar en `SearchController`: score híbrido
  `visual_similarity + ocr_similarity + metadata_boost` (especificado en
  `Luma-Specification-v0.1.md` como Phase 2 pero acelerable).
- UI: toggle "Include OCR matches" en `SearchBar.tsx`.

### 4.3 — Bug abierto: arranque duro de Core API (deuda de robustez)
- `VectorService` no debe abortar el arranque si Qdrant está abajo al t=0.
- Implementar lazy connection con retry-backoff; endpoints vector-dependientes responden
  503 hasta que Qdrant viva. Permite probar backend sin infra.

### 4.4 — Smoke test end-to-end pendiente
Antes de abrir Bloque 4 el usuario debe ejecutar manualmente el happy path:
1. `docker compose up -d qdrant` (ya verificado 2026-07-02)
2. `node tools/scripts/start-all.js`
3. Pick folder → ver progreso y assets indexándose en el grid
4. Search query → verificar match visual y barra de confianza en el inspector
5. Library → browsable; Duplicates → grupos listados
6. Click derecho en tile → Open / Reveal / Copy Path / Inspect