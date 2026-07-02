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