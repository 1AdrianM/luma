# AGENTS.md — Instructions for Orchestrators and Sub-agents

This file is read by opencode/AI agents working in this repository. It exists so the
next orchestrator (Hermes) and any sub-agents it spawns know the verification commands
and the hard rules without having to re-derive them.

## Read order

1. `HERMES_HANDOFF.md` — full briefing (read first, end-to-end)
2. `AGENTIC_ROADMAP.md` — the product direction (locked, don't drift)
3. `PROJECT_STATUS.md` — current state + session continuity
4. `DEVLOG.md` — prior session narrative and decisions
5. This file — commands and rules

## Verification commands (run after every change)

```bash
# Java backend compiles
cd services/core-api && bash gradlew compileJava
# expected: BUILD SUCCESSFUL

# Desktop renderer type-checks
cd apps/desktop && npx tsc --noEmit -p tsconfig.json
# expected: no output (success)

# Desktop renderer builds
cd apps/desktop && npx vite build
# expected: built in ~15s with three output bundles (renderer + main + preload)

# Full app smoke test
docker compose up -d qdrant
node tools/scripts/start-all.js

# Backend resilience test (Core API must start WITHOUT Qdrant up)
docker compose stop qdrant
cd services/core-api && bash gradlew bootRun &
sleep 20 && curl -s -o /dev/null -w 'duplicates %{http_code}\n' http://localhost:8080/api/duplicates
# expected: 503 with {status:qdrant_unavailable, retryable:true}
curl -s -o /dev/null -w 'health %{http_code}\n' http://localhost:8080/api/health
# expected: 200
```

If any verification returns other than expected, stop the session and surface the
failure to atomic_dev25 before proceeding. Do not paper over a broken build.

## Hard rules (constitution)

1. **Reasoning stays local.** No PR may add an outbound HTTP call to an external LLM.
   Cloud reasoning kills the local-first brand. Reject such PRs.
2. **Agents propose, humans execute.** Any destructive or organizing action (delete,
   move, album population) MUST route through a confirmation gate. Agents write to
   `~/.luma/trash/` (staging) or to metadata-only virtual-album tables, never to real
   file paths without the user's click.
3. **No implicit personalization.** No silent learning from user behavior. User-defined
   query templates and explicit preferences only.
4. **Architecture self-heals.** Adding a new external dependency (another infra service,
   a network resource) must follow the lazy-reconnect + 503-with-`retryable:true`
   pattern established in `VectorService` + `GlobalExceptionHandler`. No startup aborts
   on missing infra.
5. **No "AI" in user-facing copy.** Use "semantic" or "natural language". "AI" is burned
   and screams vibecode.
6. **Pro-Explorer density.** No masonry, no Pinterest hero. Strict grid, dense, dark
   Abyss palette (tokens in `apps/desktop/src/renderer/index.css`).
7. **No comments inside code** unless the user explicitly asks (per opencode system
   policy). README files and .md docs are the right place for context.

## Branching and commits

- Single branch: `master`. Linear history. Do not introduce feature branches without
  the user's explicit OK.
- Commit messages follow the existing style: `type(scope): summary` + body explaining
  *why* not *what*. Recent types used: `feat`, `fix`, `refactor`, `docs`, `style`.
  Recent scopes: `ui`, `core-api`, `watcher`, `desktop`, `marketing`.
- Never commit the runtime binaries: `qdrant_storage/`, `services/core-api/luma.db`.
  (Currently `qdrant_storage/` shows up as modified because `.gitignore` does not
  exclude it — add to `.gitignore` if doing a working-tree hygiene pass.)
- Never update git config, never force push, never amend commits already pushed.

## Where things live

| Concern | Path |
|---------|------|
| Electron main / preload | `apps/desktop/src/main/`, `apps/desktop/src/preload/` |
| React UI root | `apps/desktop/src/renderer/App.tsx` |
| UI views | `apps/desktop/src/renderer/views/` |
| UI components | `apps/desktop/src/renderer/components/` |
| UI design tokens | `apps/desktop/src/renderer/index.css` |
| Java controllers | `services/core-api/src/main/java/com/luma/api/` |
| Java services | `services/core-api/src/main/java/com/luma/service/` |
| gRPC contracts | `shared/contracts/luma.proto` |
| Python AI service | `services/ai-service/main.py` |
| Qdrant runtime | Docker container `luma-qdrant-1`, ports 6333 (REST) + 6334 (gRPC) |
| Trash staging | `~/.luma/trash/` (per-user) |
| Thumbnail cache | `~/.luma/thumbnails/` (per-user) |

## After modifying `luma.proto`

Both stubs must be regenerated:

```bash
# Python side
cd services/ai-service && python -m grpc_tools.protoc \
  -I../shared/contracts --python_out=. --grpc_python_out=. \
  ../shared/contracts/luma.proto

# Java side (handled by Gradle)
cd services/core-api && bash gradlew generateProto
```

## Tooling gaps (do not be surprised)

- No ESLint, no Prettier, no Checkstyle configured. Verification is `tsc --noEmit` +
  `vite build` + `gradlew compileJava`.
- No automated test suite yet. The "test" is the smoke-test protocol in this file.
- No CI. All verification is local.
- `dev-thougthts.md` (note typo in filename) is a historical Spanish brainstorm note.
  Do not edit it; treat as context only.