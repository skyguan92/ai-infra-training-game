# AI Infra Training Game — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a pixel-art browser game that teaches AI inference infrastructure pre-sales through LLM-driven NPC interactions, real-time web research, and sandbox solution configuration. MVP = Chapter 1 with tutorial + 3 missions.

**Architecture:** Phaser.js game client with React overlays communicates via REST/WebSocket to a Node.js backend. The backend orchestrates Kimi API (tool-calling) for NPC dialog, with a markdown knowledge base providing RAG-grounded responses. Game state stored in SQLite.

**Tech Stack:** Phaser.js 3, React 18, TypeScript, Vite, Node.js, Express, Socket.IO, better-sqlite3, Kimi API (OpenAI-compatible), phaser3-rex-plugins

---

## File Structure

See design spec for complete file tree. Key directories:

- `client/` — Phaser.js + React frontend (Vite)
- `server/` — Node.js + Express backend
- `server/knowledge-base/` — Markdown docs for NPC RAG
- `shared/` — TypeScript types shared between client and server
- `tests/` — Vitest test suite

---

## Task 1: Project Scaffolding

Sets up the monorepo with client (Phaser + React + Vite), server (Express + TypeScript), shared types, and test infrastructure.

**Files:**
- Create: `package.json`, `tsconfig.base.json`, `.gitignore`
- Create: `client/package.json`, `client/tsconfig.json`, `client/vite.config.ts`, `client/index.html`
- Create: `server/package.json`, `server/tsconfig.json`
- Create: `tests/vitest.config.ts`, `tests/package.json`
- Create: `shared/types.ts`

Full code for each file is provided in the design spec's Tech Stack section. The shared types file defines all core interfaces: PlayerState, MissionScript, ProposalConfig, MissionScore, DialogMessage, etc.

See design spec "Tech Stack Summary" section for exact dependency versions.

- [ ] Create root package.json with dev scripts (concurrently runs client + server)
- [ ] Create tsconfig.base.json (ES2022, strict, bundler moduleResolution)
- [ ] Create .gitignore (node_modules, dist, .env, *.db, .superpowers)
- [ ] Create shared/types.ts with all game interfaces (PlayerState, MissionScript, ProposalConfig, MissionScore, DialogMessage, HardwareSpec, FrameworkSpec, etc.)
- [ ] Create client/package.json (phaser, phaser3-rex-plugins, react, react-dom, socket.io-client, vite, @vitejs/plugin-react)
- [ ] Create client/tsconfig.json (extends base, jsx: react-jsx, path alias for @shared)
- [ ] Create client/vite.config.ts (react plugin, @shared alias, proxy /api and /socket.io to localhost:3001)
- [ ] Create client/index.html (game-container div + react-overlay div, dark background, no-scroll styles)
- [ ] Create server/package.json (express, socket.io, better-sqlite3, openai, cors, dotenv, gray-matter, tsx)
- [ ] Create server/tsconfig.json (extends base, path alias for @shared)
- [ ] Create tests/package.json and tests/vitest.config.ts (vitest, aliases for @server and @shared)
- [ ] Install all dependencies: npm install in root, client, server, tests
- [ ] Verify no install errors
- [ ] Commit: "feat: project scaffolding with client/server/shared structure"

---

## Task 2: SQLite Database + Game Engine

Implements game state persistence and the core state machine for player progression and mission phases.

**Files:**
- Create: `server/src/data/schema.sql` — players, mission_results, research_log tables
- Create: `server/src/db.ts` — SQLite connection helper
- Create: `server/src/services/game-engine.ts` — GameEngine class
- Create: `server/src/data/chapter1.ts` — Chapter 1 mission scripts (4 missions)
- Create: `server/src/types.ts` — server-only types (LLMMessage, LLMToolCall)
- Test: `tests/server/services/game-engine.test.ts`

Key behaviors to test:
- createPlayer() creates player with level 1, Junior Consultant title, 0 EXP
- startMission() sets currentMission and phase to 'briefing'
- advancePhase() progresses: briefing -> gathering -> designing -> reviewing -> presenting -> scored
- completeMission() awards EXP, updates reputation, merges knowledge nodes, clears mission state
- getAvailableMissions() returns Chapter 1 missions

- [ ] Write failing tests for GameEngine (createPlayer, startMission, advancePhase, completeMission, getAvailableMissions)
- [ ] Run tests, verify they fail
- [ ] Create schema.sql (players table with all PlayerState fields, mission_results, research_log)
- [ ] Create db.ts (createDatabase, initSchema helpers)
- [ ] Create chapter1.ts with 4 MissionScript objects (tutorial + 3 missions with full client personas, requirements, challenge questions, knowledge nodes)
- [ ] Create game-engine.ts implementing GameEngine class with all methods
- [ ] Create server/src/types.ts re-exporting shared types + adding LLMMessage, LLMToolCall, LLMToolDefinition
- [ ] Run tests, verify all pass
- [ ] Commit: "feat: SQLite schema, game engine with state management and progression"

---

## Task 3: LLM Adapter + Kimi Provider

Creates the LLM abstraction layer and Kimi API implementation using the OpenAI-compatible SDK.

**Files:**
- Create: `server/src/services/llm-adapter.ts` — LLMAdapter interface
- Create: `server/src/services/kimi-provider.ts` — KimiProvider class
- Create: `server/.env.example`
- Test: `tests/server/services/llm-adapter.test.ts`

LLMAdapter interface:
- chat(messages, options?) -> { content, toolCalls }
- chatWithTools(messages, tools, options?) -> { content, toolCalls }

KimiProvider uses the openai npm package with baseURL https://api.moonshot.cn/v1.

- [ ] Write failing test using a MockLLMProvider that implements LLMAdapter interface (test basic chat returns content, test chatWithTools returns tool calls)
- [ ] Run tests, verify they fail
- [ ] Create llm-adapter.ts defining LLMAdapter interface, LLMChatOptions, LLMResponse
- [ ] Create kimi-provider.ts using openai SDK with Kimi baseURL, implementing both chat and chatWithTools methods
- [ ] Create .env.example with KIMI_API_KEY and KIMI_MODEL placeholders
- [ ] Run tests, verify they pass
- [ ] Commit: "feat: LLM adapter interface and Kimi provider implementation"

---

## Task 4: Knowledge Base + Retriever

Creates the markdown knowledge base documents and a BM25-style keyword retriever for NPC RAG.

**Files:**
- Create: `server/src/knowledge/loader.ts` — loads and parses markdown files with gray-matter
- Create: `server/src/knowledge/retriever.ts` — KnowledgeRetriever with scoped search
- Create: 12 knowledge base markdown files across hardware/, frameworks/, solutions/, market/, products/
- Test: `tests/server/knowledge/retriever.test.ts`

Knowledge base documents (each with YAML frontmatter: title, category, vendor):
- hardware/: nvidia-a100.md, nvidia-b200.md, amd-mi300x.md, huawei-ascend-910c.md, cambricon-590.md
- frameworks/: vllm.md, tensorrt-llm.md, sglang.md
- solutions/: inference-architecture.md, tco-model.md
- market/: cloud-pricing.md, industry-trends.md
- products/: our-platform.md, competitor-matrix.md

Each doc includes: overview, key specs, performance data, pricing, "when to recommend" guidance.

Retriever features:
- BM25-lite scoring (term frequency with diminishing returns + title boost)
- Directory scope filtering (each NPC only searches their authorized dirs)
- Returns top-N results with filePath, title, content, score

- [ ] Write failing tests for KnowledgeRetriever (loads docs, searches by keyword, respects directory scope, returns chunks with metadata)
- [ ] Run tests, verify they fail
- [ ] Create all 12+ knowledge base markdown documents with real industry data
- [ ] Create loader.ts (walks directory, parses frontmatter with gray-matter, returns DocChunk[])
- [ ] Create retriever.ts with BM25-lite search and directory scoping
- [ ] Run tests, verify all pass
- [ ] Commit: "feat: knowledge base with industry docs and BM25 retriever"

---

## Task 5: NPC Service

Implements the NPC dialog orchestration: persona management, tool-calling loop with RAG, scoped document access, and conversation history.

**Files:**
- Create: `server/src/services/npc-service.ts`
- Create: `server/src/data/npc-personas.ts` — 5 NPC persona definitions
- Test: `tests/server/services/npc-service.test.ts`

NPC personas (each with name, title, systemPrompt, accessibleDirectories):
- tech_expert (Chen Wei) -> hardware, frameworks, solutions
- analyst (Zhang Yue) -> market, hardware
- product_manager (Liu Fang) -> products, solutions
- account_manager (Zhao Ming) -> market, solutions
- director (Wang Lei) -> all directories

NPCService.chat() flow:
1. Build message array: system prompt + conversation history + player message
2. Call LLM with search_docs tool definition
3. If LLM returns tool call, execute search against scoped directories
4. Feed search results back as tool response
5. Loop up to 3 rounds until LLM returns final text response
6. Append to conversation history (keep last 20 messages)
7. Return response + doc references + suggested follow-up questions

- [ ] Write failing tests (chat returns response with doc references, suggestions are provided, directory scoping works correctly per NPC role)
- [ ] Run tests, verify they fail
- [ ] Create npc-personas.ts with 5 detailed NPC definitions (system prompts include personality, rules, tool usage instructions)
- [ ] Create npc-service.ts with chat method implementing the tool-calling loop
- [ ] Run tests, verify all pass
- [ ] Commit: "feat: NPC service with persona system prompts and scoped RAG"

---

## Task 6: Scoring Service

Implements deterministic scoring for proposal evaluation across 4 dimensions.

**Files:**
- Create: `server/src/services/scoring-service.ts`
- Test: `tests/server/services/scoring-service.test.ts`

Hardware catalog (built-in, used for deterministic scoring):
- nvidia_a100_80gb: qpsPerUnit=40, monthlyCost=30000, ttft=80ms
- nvidia_h100_80gb: qpsPerUnit=80, monthlyCost=45000, ttft=50ms
- nvidia_b200: qpsPerUnit=200, monthlyCost=65000, ttft=25ms
- amd_mi300x: qpsPerUnit=70, monthlyCost=38000, ttft=60ms
- huawei_ascend_910c: qpsPerUnit=55, monthlyCost=22000, ttft=100ms, domestic=true
- cambricon_590: qpsPerUnit=20, monthlyCost=13000, ttft=180ms, domestic=true

Framework multipliers: vllm=1.0, tensorrt_llm=1.25, sglang=1.1, mindspore=0.8

Scoring methods:
- scoreTechnicalFit(proposal, requirements) -> 0-25 (checks domestic compliance, QPS, TTFT, framework compatibility)
- scoreCostReasoning(proposal, requirements) -> 0-25 (budget fit, efficiency ratio)
- getEstimatedCost/QPS/TTFT(proposal) -> live estimates for Solution Builder
- calculateRating(total) -> S(90+), A(75-89), B(60-74), C(<60)

- [ ] Write failing tests (good proposal scores high technical fit, domestic violation scores low, within-budget scores high cost, over-budget scores low, rating thresholds correct)
- [ ] Run tests, verify they fail
- [ ] Create scoring-service.ts with hardware catalog, framework multipliers, all scoring methods
- [ ] Run tests, verify all pass
- [ ] Commit: "feat: scoring service with deterministic technical fit and cost evaluation"

---

## Task 7: Express Server + API Routes

Wires all services together into an Express server with REST API routes.

**Files:**
- Create: `server/src/index.ts` — Express + Socket.IO entry point
- Create: `server/src/routes/game.ts` — player CRUD, mission management
- Create: `server/src/routes/dialog.ts` — NPC chat endpoint
- Create: `server/src/routes/research.ts` — web search endpoint
- Create: `server/src/routes/solution.ts` — proposal estimation endpoint
- Create: `server/src/routes/meeting.ts` — client Q&A session endpoints
- Create: `server/src/services/research-service.ts` — web search via Kimi

API endpoints:
- POST /api/game/players — create player
- GET /api/game/players/:id — get player state
- GET /api/game/players/:id/missions — list available missions
- POST /api/game/players/:id/missions/:missionId/start — start mission
- POST /api/game/players/:id/advance-phase — advance mission phase
- POST /api/game/players/:id/missions/:missionId/complete — complete with score
- POST /api/dialog/chat — NPC dialog (npcRole, playerMessage, missionId)
- POST /api/research/search — web research (query, playerId, missionId)
- POST /api/solution/estimate — live proposal estimates (proposal config)
- POST /api/meeting/start — start client meeting (missionId, proposalSummary)
- POST /api/meeting/respond — player response in meeting (missionId, playerResponse)

- [ ] Create research-service.ts (wraps LLM with search_web tool for player research)
- [ ] Create game.ts route (player CRUD, mission start/advance/complete)
- [ ] Create dialog.ts route (POST /chat proxies to NPCService)
- [ ] Create research.ts route (POST /search, logs research for scoring)
- [ ] Create solution.ts route (POST /estimate returns live cost/QPS/TTFT)
- [ ] Create meeting.ts route (POST /start initializes client persona, POST /respond handles Q&A turns)
- [ ] Create index.ts wiring all services and routes together (Express + Socket.IO + dotenv)
- [ ] Start server, verify "Server running" + "N documents loaded" output
- [ ] Test basic endpoint with curl: POST /api/game/players, GET /api/game/players/:id
- [ ] Commit: "feat: Express server with all API routes"

---

## Task 8: Phaser Client — Boot + Office Scene

Builds the core game client: Phaser configuration, asset loading, office map with NPC placement, and player movement.

**Files:**
- Create: `client/src/main.ts` — Phaser game config
- Create: `client/src/config.ts` — game constants (tile size, speeds, NPC positions)
- Create: `client/src/scenes/BootScene.ts` — loading screen + placeholder texture generation
- Create: `client/src/scenes/OfficeScene.ts` — hub map with 3 rooms, 5 NPCs
- Create: `client/src/entities/Player.ts` — player sprite + WASD/arrow movement
- Create: `client/src/entities/NPC.ts` — NPC container (sprite + name label + interact prompt)
- Create: `client/src/types.ts` — client type re-exports

Config values: TILE_SIZE=32, GAME_WIDTH=960, GAME_HEIGHT=640, PLAYER_SPEED=120, NPC_INTERACT_DISTANCE=48

Phaser game config: AUTO renderer, pixelArt=true, arcade physics (no gravity), FIT scale mode.

OfficeScene draws 3 rooms (Team Room, Research Lab, Meeting Room) with colored rectangles, places 5 NPC entities with different colors, and listens for E key to trigger dialog.

- [ ] Create config.ts with all constants and NPC position map
- [ ] Create client/src/types.ts re-exporting shared types
- [ ] Create Player.ts (Phaser sprite, WASD + arrow input, world bounds collision, normalized diagonal movement)
- [ ] Create NPC.ts (container with colored rectangle, name label, "[E] Talk" proximity prompt, isPlayerNearby check)
- [ ] Create BootScene.ts (loading bar, generate placeholder player texture)
- [ ] Create OfficeScene.ts (room outlines, 5 NPCs, player, E-key interaction trigger, emits dialog:open event)
- [ ] Create main.ts (Phaser.Game with BootScene + OfficeScene, pixelArt mode, FIT scaling)
- [ ] Start client dev server, verify: dark office, colored NPC squares, gold player square, WASD movement works, "[E] Talk" appears near NPCs
- [ ] Commit: "feat: Phaser client with office scene, player movement, NPC interaction zones"

---

## Task 9: Dialog Box UI + API Client

Builds the in-game dialog box with typewriter text effect and integrates with backend NPC chat API.

**Files:**
- Create: `client/src/ui/DialogBox.ts` — Phaser-based dialog UI
- Create: `client/src/services/api.ts` — HTTP client for all backend endpoints
- Modify: `client/src/scenes/OfficeScene.ts` — integrate dialog box + ESC close

api.ts provides typed fetch wrappers for all endpoints (createPlayer, getPlayer, getMissions, startMission, advancePhase, chatNPC, research, estimateSolution, startMeeting, meetingRespond).

DialogBox features:
- Full-width bottom panel (200px height, dark background)
- NPC name in colored text
- Typewriter text effect (30ms per character)
- Doc reference line (showing which KB files were referenced)
- Clickable suggestion tags for follow-up questions
- ESC/click to close

- [ ] Create api.ts with typed HTTP helpers for all endpoints
- [ ] Create DialogBox.ts (Phaser container at bottom of screen, typewriter effect, suggestion tags, doc reference display, open/close methods)
- [ ] Modify OfficeScene.ts: add DialogBox instance, wire dialog:open event to open(), add ESC key to close, set dialogActive flag to freeze player movement during dialog
- [ ] Start both client + server, walk to NPC, press E — verify dialog box appears, LLM response shows with typewriter effect, suggestions are clickable, ESC closes
- [ ] Commit: "feat: dialog box UI with typewriter effect, suggestions, and NPC chat integration"

---

## Task 10: HUD Overlay

Adds the persistent top-bar HUD showing player progression info.

**Files:**
- Create: `client/src/ui/HUD.ts`
- Modify: `client/src/scenes/OfficeScene.ts` — add HUD + update it

HUD displays: Level badge (Lv.N), title text, EXP progress bar, chapter label, reputation stars.

- [ ] Create HUD.ts (Phaser container at y=0, depth=90, all display elements)
- [ ] Add HUD to OfficeScene create(), call hud.update(playerState) in update loop
- [ ] Verify HUD renders correctly at top of screen
- [ ] Commit: "feat: HUD overlay with level, EXP bar, chapter, and reputation display"

---

## Task 11: React Overlays — Solution Builder + Research Terminal

Builds the React-based UI panels that overlay on top of Phaser for complex interactions.

**Files:**
- Create: `client/src/ui/ReactOverlay.tsx` — React root mount + overlay switching
- Create: `client/src/ui/SolutionBuilder.tsx` — proposal configuration panel
- Create: `client/src/ui/ResearchTerminal.tsx` — web search interface
- Modify: `client/src/main.ts` — mount React overlay root
- Modify: `client/src/scenes/OfficeScene.ts` — add TAB and R key triggers

Communication: Phaser dispatches CustomEvents on window (overlay:open, overlay:close), React listens.

SolutionBuilder features:
- Hardware dropdown (6 options), quantity +/- buttons
- Framework chip selector (4 options, toggle style)
- Deployment mode dropdown (3 options)
- Highlights textarea (free text)
- Live estimate panel: monthly cost, QPS, TTFT, cost-per-1K, annual TCO (auto-updates via /api/solution/estimate)
- "Ask Director to Review" and "Submit to Client" buttons

ResearchTerminal features:
- Search input + button
- Results list with summary text and source citations
- Search history (most recent first)

- [ ] Create ReactOverlay.tsx (React root, CustomEvent listeners for overlay:open/close, dark modal backdrop, renders active overlay)
- [ ] Create SolutionBuilder.tsx (hardware/framework/deployment config, live estimate panel calling api.estimateSolution on config change, submit buttons)
- [ ] Create ResearchTerminal.tsx (search input, calls api.research, displays result history)
- [ ] Mount React overlay in main.ts
- [ ] Add TAB and R keyboard triggers in OfficeScene (only when dialog is not active)
- [ ] Verify: TAB opens Solution Builder with working estimates, R opens Research Terminal with working search, ESC closes overlays
- [ ] Commit: "feat: React overlays for Solution Builder and Research Terminal"

---

## Task 12: Meeting Scene

Builds the client presentation UI where players defend their proposal in a Q&A format.

**Files:**
- Create: `client/src/ui/MeetingUI.tsx` — meeting dialog with satisfaction meter
- Modify: `client/src/ui/ReactOverlay.tsx` — add meeting overlay type

MeetingUI features:
- Client satisfaction bar (color-coded: red/yellow/green, with label)
- Chat-style turn display (client left, player right, with avatar icons)
- Text input for player responses + Enter to send
- Loading state ("Client is thinking...")
- Auto-starts meeting on mount (calls api.startMeeting, then first meetingRespond)

- [ ] Create MeetingUI.tsx (satisfaction bar, turn-based dialog display, input field, auto-initialization)
- [ ] Add meeting overlay to ReactOverlay.tsx (listen for overlay:meeting CustomEvent with missionId and proposalSummary)
- [ ] Wire SolutionBuilder "Submit to Client" button to dispatch overlay:meeting event
- [ ] Verify meeting flow: submit proposal -> meeting opens -> client asks question -> player responds -> multi-turn Q&A
- [ ] Commit: "feat: meeting UI with client Q&A and satisfaction meter"

---

## Task 13: Integration — Full Mission Flow

Wires all components into a complete playable mission loop.

**Files:**
- Create: `client/src/services/gameState.ts` — client-side state manager (singleton)
- Modify: `client/src/main.ts` — initialize game state on load
- Modify: `client/src/scenes/OfficeScene.ts` — pass mission context to dialogs, update HUD from game state
- Modify: `server/src/routes/game.ts` — add mission completion endpoint

gameState manages: player state (from localStorage playerId), mission lifecycle methods (init, startMission, advancePhase, refresh).

End-to-end flow:
1. Player created/loaded on game start
2. Walk to Director -> get mission briefing (startMission API call)
3. Phase advances to 'gathering' -> talk to team NPCs (dialog includes missionId for context)
4. Press R -> Research Terminal (queries logged for scoring)
5. Press TAB -> Solution Builder (configure + see live estimates)
6. Submit to Client -> Meeting opens (phase advances to 'presenting')
7. Complete Q&A -> score calculated -> completeMission API call
8. Player state updated (EXP, reputation, knowledge nodes)
9. HUD reflects new state

- [ ] Create gameState.ts (singleton with init from localStorage, startMission, advancePhase, refresh methods)
- [ ] Initialize gameState in main.ts before Phaser game creation
- [ ] Update OfficeScene: pass gameState.player.currentMission to dialog box, update HUD with gameState.player in update loop
- [ ] Wire Director NPC interaction to trigger mission start
- [ ] Wire SolutionBuilder submit to advance phase + open meeting
- [ ] Add mission completion endpoint to game.ts route
- [ ] Test complete flow: start game -> tutorial -> mission 1 -> gather info -> build solution -> present -> score
- [ ] Commit: "feat: end-to-end mission flow wiring with game state management"

---

## Task 14: Polish + README

Final cleanup, documentation, and verification.

**Files:**
- Modify: `README.md` — project description, quick start guide, controls
- Verify: `.gitignore` covers all generated files
- Verify: all tests pass

- [ ] Update README.md with: project description, quick start (clone, install, configure .env, run), controls (WASD, E, TAB, R, ESC), tech stack summary
- [ ] Verify .gitignore includes: node_modules, dist, .env, *.db, .superpowers, .DS_Store
- [ ] Run full test suite: npm test — verify all pass
- [ ] Manual playtest: walk around, talk to NPCs, research, build solution, present to client
- [ ] Commit: "docs: update README with getting started guide and game controls"
