# Luma Development Thoughts & Future Ideas 🧠

> Living tactical roadmap. The polished vision for "intelligent retrieval engine with
> specialized agents" lives in `AGENTIC_ROADMAP.md`. This file holds the operational
> decisions and quick mentions that don't yet warrant living in the formal roadmap.

---

## 🎯 Product Direction (locked)

Luma is **not** an AI chat over your files. It is an intelligent retrieval engine where
specialized agents collaborate to recover the exact memory you're looking for.

- The orchestrator (Java core-api) is the moat, not the models.
- Agents propose, humans execute destructive/organizing actions. No exceptions.
- Reasoning is local, period. Cloud reasoning kills the brand.
- The agent's judgment is visible in the UI, its internal monologue is not.
- Reasoning lives at both ends of the retriever: pre-retrieval (query expansion via
  small LLM) AND post-retrieval (justification LLM in inspector panel).

See `AGENTIC_ROADMAP.md` for the full vision and the nine-agent map.

---

## 🏗️ Tactical Roadmap (Priority Order, updated 2026-07-04)

### PHASE 0 — Pre-Launch Vetos (BLOCKING v1 public release)
- [ ] **OCR Enrichment** — EasyOCR in ai-service + `ExtractText` gRPC + `ocr_text`
  SQLite column + hybrid score in `SearchController` + "Include OCR matches" toggle in UI.
  *This is the next concrete coding task. See `HERMES_HANDOFF.md` section 3 for the layer-by-layer plan.*
- [ ] **In-app onboarding wizard** — pick folder → watch it index → try sample query.
  Today's first run is opaque.
- [ ] **Settings/preferences panel** — trash location, OCR toggle, cache clear, future
  model selection (SigLIP, etc.).
- [ ] **Real installer Win/Mac end-to-end** — `node tools/scripts/build.js` exists but
  is untested outside Linux.
- [ ] **Branding decision** — `luma.io` and "Luma" are taken by 4-5 other products.
  Veto on public landing page. User to own this call.

### PHASE 1 — Specialized Retrieval Agents (incremental, in this order)
Per `AGENTIC_ROADMAP.md` and the PM's vision; each one a small commit, no big-bang:

1. **Agent 3 — Search Recovery** (lowest cost, biggest wow; zero-results handler that
   expands the query semantically and retries; UI explains "tried X, found Y").
2. **Agent 6 — Library Health** (vendible without OCR; aggregates duplicates,
   screenshots, blurry photos, text-less docs into a review tray).
3. **Agent 7 — Memory Curator** (vendible; virtual albums via clustering; user-naming;
   no file moves).
4. **Agent 1 — Search Planner** (invisible moat; query expansion via small LLM).
5. **Agent 9 — Query Assistant** (pre-retrieval LLM rewrite; establishes local-LLM-as-tool pattern).
6. **Agent 4 — Progressive Search** (formalize what already exists in the SSE stream).
7. **Agent 8 — Intake Agent** (extends FolderWatcher with OCR + classification).
8. **Agent 5 — Search Coach** (user-defined query templates only — no implicit learning).
9. **Post-retrieval justification LLM** (Engineered addition in inspector panel: "Why this match").

### PHASE 2 — Reasoning Layer (after Agent 9 lands; local-LLM-as-tool pattern established)
- Quantized 3B-7B local LLM in ai-service (Phi-3-mini / Qwen2.5-3B / Llama-3.2-3B) via
  `llama.cpp` or `onnxruntime-genai`.
- New gRPC RPC: `Reason(query, retrieved_context) -> answer`.
- Retrieve-then-reason pipeline in SearchController (retrieval first, generation last).
- UI mode toggle "Reasoning" (off by default; explicit opt-in for users with ≥16 GB RAM).
- Landing copy states "Reasoning Mode requires 16 GB RAM".

### PHASE 3 — Distribution & Ecosystem
- **Local Developer API** — expose REST/gRPC endpoints for plugin developers
  (Obsidian, Notion, Raycast). High-leverage free distribution.
- **Automation recipes** — user-enabled cron jobs built on FolderWatcher + Library
  Health audits. All routed through confirmation gates.

### PHASE 4 — Heavy Lifting (proceed with caution)
- **Video Semantic Search** — index keyframes in idle background. High CPU/GPU cost.
- **Cross-device sync** — only acceptable subscription tier. Core remains one-time.
- **Semantic Albums (full)** — virtual folders with user-naming; build on Memory Curator.

---

## 🏆 Presentation & UI Principles (refined)

- **Pro-Explorer Density** — high information density, strict grid (no masonry).
- **Subtle Guidance** — Abyss Pro confidence signals (cyan accent line for strong
  matches, dimmed + grayscale for weak matches at `< 0.65` confidence).
- **State Visibility** — always show the "Pulse" of the local engine (disk activity,
  AI status, agent-activity indicators in a future iteration).
- **Invisible agentic, visible judgment** — when an agent influenced the query or
  ranking, the UI surfaces that ("Expanded: passport, id, portrait"). Internal process
  stays behind the curtain.
- **No "AI" in copy** — say "semantic" or "natural language". "AI" is burned in 2026.

---

## 🛡️ Universal Product Rules (constitution)

1. **No agent executes destructive or organizing actions.** Agents propose; the user
   clicks through. Virtual = metadata-only. Trash = staging directory. No exceptions.
2. **Reasoning is local.** Hard rule: any PR adding an external HTTP LLM call must be
   rejected by review. The brand dies the day reasoning goes cloud.
3. **No implicit personalization.** Templates and explicit preferences only.
   Learning from user behavior silently is forbidden (predictability > cleverness).
4. **Architecture self-heals.** Service-level degradation (503 with `retryable:true`)
   is the pattern; startup aborts are unacceptable. Verified in `87df917`.
5. **Agents act on representations, not paths.** A virtual album is rows in SQLite;
   an agent never `Files.move`s anything during curation; only on human-triggered action.

---

## 💰 The Value Proposition (updated)

 Originally: *"Luma is the Semantic Layer for your local storage."*

 Updated (post-PM, post-agentic decision, 2026-07-04):

 > Luma is an intelligent retrieval engine where specialized agents collaborate to
 > recover the exact memory you're looking for — locally, privately, and without ever
 > taking control of your disk away from you.

Pitch de 10 segundos: *"Spotlight for images, except it actually understands what's in
the photo. And nothing ever leaves your disk."*

---

## 📚 Reference

- `HERMES_HANDOFF.md` — full briefing for the orchestrator. Read this first.
- `AGENTIC_ROADMAP.md` — the PM vision + engineer synthesis (specialized agents).
- `MARKETING_STRATEGY.md` — go-to-market snapshot for v0.1.
- `PROJECT_STATUS.md` — live feature/roadmap state + session continuity.
- `DEVLOG.md` — narrative log reconstructed from Gemini CLI sessions.
- `ARCHITECTURE.md` — 4 technical pillars (Virtual Threads, WebFlux, gRPC, Qdrant).