# Luma Agentic Roadmap

> Source-of-truth for the **"intelligent retrieval engine with specialized agents"**
> direction. Born from a conversation with the user's PM agent (2026-07-04) and
> pressure-tested against the technical reality of Luma v0.1.

---

## 0. The Vision (one sentence)

> **Luma is not an AI chat over your files. It's an intelligent retrieval engine where
> specialized agents collaborate to recover the exact memory you're looking for.**

This is intentionally different from "ChatGPT over your private disk". The reason is not
aesthetic — chat-over-files is what OpenAI/Apple are already shipping. Specialized
retrieval agents orchestrated by Luma's Java core is a different surface; it's harder to
copy and coherent with what Luma already is (half-built RAG without the generator).

---

## 1. The PM's Vision (unfiltered, what the PM agent proposed)

### The Frame
- **Don't copy Claude / ChatGPT / Manus.** They solve general-purpose tasks.
  Luma solves memory retrieval. That's the domain.
- **An agent in Luma** is *"a specialist in organizing, understanding and retrieving the
  digital memory of the user"*. Not a general assistant.

### The Nine Agents proposed by the PM (with PM's star rating)
| # | Agent | Stars | What it does |
|---|-------|-------|--------------|
| 1 | Search Planner | ⭐⭐⭐⭐⭐ | Expand query into multiple sub-queries, fan out, fusion-rank |
| 2 | Retrieval Planner | ⭐⭐⭐⭐⭐ | Run OCR + metadata + visual + folder + time in parallel, fusion rank |
| 3 | Search Recovery | ⭐⭐⭐⭐⭐ | Zero-results → try semantic expansions (beach→ocean→summer→sand) → find |
| 4 | Progressive Search | ⭐⭐⭐⭐⭐ | Stream results while indexing, don't wait for completion |
| 5 | Search Coach | ⭐⭐⭐⭐ | Learn from user's recurring queries, adapt ranking |
| 6 | Library Health | ⭐⭐⭐⭐⭐ | Audit library: duplicates, screenshots, blurry photos, docs lacking OCR |
| 7 | Memory Curator | ⭐⭐⭐⭐⭐ | Propose virtual albums ("Japan Trip", "Work", "Family") — no file moves |
| 8 | Intake Agent | ⭐⭐⭐⭐⭐ | Auto-classify new files: thumbnail, OCR, embedding, classification |
| 9 | Query Assistant | ⭐⭐⭐⭐ | Pre-retrieval LLM rewrite (small model only, before retriever) |

### The PM's Headline Architecture
```
                Query
                  │
      ┌───────────┴───────────┐
      │                       │
 Search Planner        Query Expansion
      │                       │
      └───────────┬───────────┘
                  │
          Multi-Modal Retrieval
      (OCR + CLIP + Metadata + Time)
                  │
            Fusion Ranking Agent
                  │
         Confidence Evaluation
                  │
         Progressive Result Stream
                  │
             UI + Preview
```

### The PM's Moat Claim
> *"The real asset of Luma will not be CLIP, gRPC, Electron — those change every six
> months. The real asset is the orchestrator: how Luma decides when to use OCR, when
> to rewrite a query, when to launch a second search, when to rerank, when to ask the
> user. Specialized retrieval agents are the IP."*

---

## 2. Engineer's Synthesis (where PM is right, where PM is risky)

### PM is correct on

1. **Luma is already a half-built RAG.** Corpus (filesystem), embedding model (CLIP),
   vector store (Qdrant), retriever (`SearchController`) — only missing the generator.
   Adding reasoning is *completing* the system, not bolting on a feature.

2. **"ChatGPT over your files" is the wrong pitch.** OpenAI/Apple can ship that with
   more resources than Luma. The retrieval-agent-orchestrator angle is harder to clone
   and aligns with what already exists.

3. **Invisible agentic, not "agentic mode".** The user does not toggle a switch. They
   get better results; the agents work behind the curtain. (Already a precedent —
   progressive search via SSE is essentially the PM's "Agent 4" and already exists in
   `Results.tsx` and `FilesystemScanner.scanDirectory`.)

4. **Library Health + Memory Curator are the two vendible agentic features.** Built
   mostly from existing pieces (Duplicate Finder, OCR, metadata). They are what markets
   to users without requiring explanation of the system.

5. **The confirmation-gate principle.** Agents propose, agents do not execute. The
   `.luma-trash/` soft-delete is the template. Virtual albums = metadata-only. Trash =
   staging. Every destructive or organizing action routes through a review UI the
   human confirms.

### PM is risky on — must be corrected

1. **"Reasoning very small, only before retrieval, never after."**
   Pre-retrieval LLM is query rewriting (PM's Agent 9, correct). But post-retrieval
   reasoning is *not* polish — it's **trust**. When a user sees 5 results from "beach
   sunset" they don't always know why each one matched. A short post-retrieval
   justification ("matched for orange palette + composition", "matched for ocean
   context despite being daytime") closes the magic-moment loop. Without it, agentic
   retrieval feels unexplained and users distrust the system.
   **Resolution**: Both ends get a small LLM. Different roles, different sizes.
   Pre-retrieval LLM is ~250M-3B for query expansion. Post-retrieval justification
   LLM is ~1B-3B for 2-3 sentence rationale.

2. **"Multi-agent handoff like LangGraph"** as the implicit architecture.
   The PM describes agents collaborating but doesn't say how. If we implement agents
   calling agents through LLM-decided handoffs, latency explodes (10s+ for a single
   query), predictability collapses, and we risk infinite loops. Real users won't
   tolerate 10s latency for "passport photo".
   **Resolution**: The orchestrator is **deterministic Java code in `core-api`** with
   explicit policy. Agents are *tools* called under a policy, not autonomous
   decision-makers. The visible "9 agents" are a logical decomposition; the
   implementation is a Java state machine calling specialized functions. Search latency
   budget remains sub-second for the simple case and ≤3s for the agentic case.

3. **"Search Coach" (Agent 5) is implicit personalization.**
   Personalization collides hardest with the local-first privacy promise. If Luma
   silently learns and adapts ranking, the user loses predictability and we lose
   defensibility (why is *this* sorted first?).
   **Resolution**: No implicit learning. Explicit user-defined query templates only
   ("when I type 'work' I mean invoices from last 30 days"). Templates are honest,
   local, deletable, and auditable.

4. **Missing: how agentic surfaces in the UI.**
   The PM says "no agentic mode, everything invisible". Right for the pipeline, wrong
   for the UX. When agents changed the query, the UI must show it: *"Searched:
   passport photo · Expanded: passport, id, white background, portrait, …"*. When
   Search Recovery saves a query, it says: *"No direct matches. Tried: beach, ocean,
   summer. Showing best alternatives."* When Library Health proposes actions, a
   sidebar tray shows "47 items to review". When a virtual album is proposed: a
   section "Suggested Albums" with Confirm/Reject.
   **Resolution**: Internal process invisible. Judgment visible. The agent's
   *decision* is surfaced, not its internal monologue.

---

## 3. The Unified Direction (PM vision + engineer safety)

### First Principles (constitution)

1. **Agents propose, humans execute** destructive or organizing actions. No exceptions.
2. **Agents act on representations, not paths.** Virtual albums = metadata rows; trash
   = staging directory with review; classification = tag columns. Never mutate
   real disk locations without the user's click.
3. **Reasoning is local, period.** No cloud LLM in the chain. Failure modes if cloud:
   privacy brand dies, product becomes OpenAI wrapper, defensibility collapses.
4. **The orchestrator is deterministic Java policy.** Agents are tools under policy,
   not autonomous deciders. Latency budget: sub-second simple, ≤3s agentic.
5. **The agent's judgment is visible in the UI, not its internal monologue.**
6. **Reasoning lives at both ends of the retriever.** Pre-retrieval (query expansion)
   and post-retrieval (justification of results). Different models, different sizes.
7. **No implicit learning.** User-defined templates and explicit preferences only.

### Roadmap Order (Recommended Sequencing)

Not all agents at once. Order is chosen by (vendibility × cheap-to-build × moat-build):

| Step | Agent | Why first | Cost |
|------|-------|-----------|------|
| 1 | **Agent 3 — Search Recovery** | Lowest cost, biggest wow. Zero-results → expand → retry. UI line explaining "tried X, found Y". | Low |
| 2 | **Agent 6 — Library Health** | Vendible without OCR. Aggregates duplicates + screenshots + blurry + text-less into review tray. Mostly composed of existing pieces. | Med |
| 3 | **Agent 7 — Memory Curator** | Vendible. Virtual albums = clusters of similar embeddings with user-naming. No file moves. | Med |
| 4 | **Agent 1 — Search Planner** | Invisible moat. Query expansion via small LLM. Improves recall without needing explanation. | Med |
| 5 | **Agent 9 — Query Assistant** | Pre-retrieval LLM rewrite. Establishes local-LLM-as-tool pattern for later agents. | Med |
| 6 | **Agent 4 — Progressive Search** (formalize) | Already partially exists as SSE stream. Wrap a confidence-evaluation layer + fusion-rank signal. | Low |
| 7 | **Agent 8 — Intake Agent** | Extension of FolderWatcher. Adds OCR + classification to every new file. Requires OCR Phase 1 first. | Med |
| 8 | **Agent 5 — Search Coach (revised)** | User-defined query templates only. Not silent personalization. | Low |
| 9 | **Post-retrieval justification LLM** (not in PM's list) | Engineered addition. Inspector panel: "Why this match" with 1-3 sentence local-LLM rationale. Trust multiplier. | Med-High |

### Architecture Extension (recommendation)

```
Desktop UI  ─HTTP/SSE─▶  core-api (Java orchestrator)
                              │
                              ├─▶ Qdrant (retrieval)
                              ├─▶ SQLite (metadata)
                              ├─▶ ai-service (gRPC)
                              │     ├─▶ CLIP embeddings
                              │     ├─▶ OCR (EasyOCR)
                              │     ├─▶ Reasoning LLM (3B-7B quantized)  ← new for Phase 2
                              │     └─▶ Small query-rewrite LLM (250M-3B) ← new for Phase 2
                              └─▶ Agent policies (deterministic Java code)
                                    ├─ Search Planner policy
                                    ├─ Search Recovery policy
                                    ├─ Library Health audit job (cron)
                                    ├─ Memory Curator clusters job (cron)
                                    └─ Intake (extends FolderWatcher)
```

**Critical**: Agents are not LLMs talking to LLMs. They are Java methods with explicit
policies that may *invoke* LLMs as tools. Never the reverse. LLMs decide nothing about
flow; they decide content within a single step.

---

## 4. Risks & Mitigations

| Risk | Mitigation |
|------|-----------|
| Reasoning model is too heavy for "lightweight desktop app" | Make reasoning opt-in. Landing states "Reasoning Mode requires 16 GB RAM". Tiered: 3B (Lite) / 7B (Pro). |
| Latency blowup from agent chains | Deterministic orchestrator, parallel tool calls where possible, latency budget enforced per agent. |
| User loses one precious photo to an agent | Universal confirmation gate. Virtual = metadata-only. Trash = staging. Never auto-mutate. |
| Silent personalization ruins predictability | User-defined templates only. No implicit learning. Always show "what is *currently* ranked and why" in inspector. |
| Brand dilution by adding "AI features" | Never say "AI" in copy. Say "semantic" or "natural language". Keep "local-first" main-stage. |
| Agent hallucinates metadata | Never write agent LLM output directly to SQLite. Agent *proposes*, user confirms, then row updates. |
| Cloud LLM temptation under deadline pressure | Hard rule, written into AGENTS.md if needed: any PR adding an external HTTP LLM call must be rejected by review. |

---

## 5. Migration from current codebase

Existing pieces that already do agentic-flavored work (already shipped):

| Existing | Maps to agentic target |
|----------|-------------------------|
| `FolderWatcherService` | Agent 8 — Intake (needs OCR and classification added) |
| `DuplicateController` | Agent 6 — Library Health (one input to it) |
| `SearchController` (visual search) | Base retriever, multi-modal expandable to Agent 2 |
| SSE stream in `Results.tsx` | Agent 4 — Progressive Search (formalize) |
| `TrashService` + Library Health review tray pattern | Agent propose/human execute principle, already templated |

Pieces needed soon but not blocking agentic Phase 2:

- Reasoning LLM service (Python)
- Hybrid ranking in `SearchController` (after OCR lands)
- Inspector panel "Why this match" section
- Cron scheduler for Library Health audits
- Virtual-album persistence table (SQLite)
- Agent policy classes in `com.luma.service.agents` (new package)

---

## 6. How to Verify This Direction Without Building Everything

Do not commit to nine agents at once. Ship **one** as proof-of-concept and observe:

1. Implement **Agent 3 (Search Recovery)** only.
2. Release it to a closed beta (5 photographers the user trusts).
3. Measure: queries that previously returned 0 results now return ≥1.
4. If impact is positive and trust signal holds → greenlight Agent 6, then Agent 7.
5. If impact is negligible or users feel "the app is making stuff up" → rework the
   principle before building more agents.

This is the cheapest way to validate the agentic thesis without the cost of building all
nine agents on a hypothesis.

---

## 7. Communication Protocol

When new agents are proposed (by user or PM):

1. Validate against the seven First Principles (section 3).
2. Specify the **policy** (deterministic Java code) — not just the behavior.
3. Specify the **UI signal** that surfaces the agent's judgment.
4. Specify the **confirmation gate** for any state-changing action.
5. Append to this file in section 1.5 or 1.6, with star rating, cost estimate, and
   sequencing rationale.

When agents are implemented:
- Tag commits `feat(agent-N-short-name): ...` for traceability.
- Update `PROJECT_STATUS.md` table of agents (to be added after first agent lands).
- Update `DEVLOG.md` with the policy code reference and any new model deps.