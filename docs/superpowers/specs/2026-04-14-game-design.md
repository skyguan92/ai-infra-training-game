# AI Infra Training Game — Design Spec

A pixel-art browser game that teaches AI infrastructure (inference domain) pre-sales through simulation. Players take on the role of a junior pre-sales consultant, learning industry knowledge by completing client engagements powered by LLM-driven NPCs and real-time web research.

## Target Audience

- **Primary A**: New hires entering the AI infra pre-sales role — need to learn industry knowledge, terminology, and client communication from scratch
- **Primary B**: Broader AI industry practitioners (product, engineering, sales) — want to understand the inference infrastructure landscape through gamified experience
- No deep technical background assumed; all terminology introduced progressively

## Game Genre & Style

- Pixel-art 2D top-down RPG, browser-based
- Hybrid gameplay: dialog-driven story + sandbox solution configuration
- Chapter-based progression, each chapter focused on one industry theme

## Architecture

### System Overview

```
Browser Client (Phaser.js + React overlays)
        │
        │  WebSocket + REST
        ▼
Node.js Backend
  ├── Game Engine     — state, scoring, chapter progression
  ├── LLM Service     — NPC dialog, scenario generation, proposal evaluation
  ├── Research Service — web search tool for player research
  └── LLM Adapter     — abstraction layer, currently Kimi API
        │
        │  Tool Calling (RAG)
        ▼
Knowledge Base (docs/)
```

### Frontend

- **Phaser.js** — game world rendering, character movement, NPC interaction triggers, scene management, pixel-art mode
- **React overlays** — Solution Builder panel, data tables, charts (mounted on top of Phaser canvas)
- **Dialog System** — NPC conversation UI with LLM-generated responses, quick-ask tags, and free text input

### Backend

- **Node.js + TypeScript** — API server
- **Game Engine** — manages game state (chapter progress, task status, scores, growth tree), deterministic scoring logic
- **LLM Service** — manages per-NPC system prompts and personas, calls Kimi API with tool-calling for knowledge retrieval
- **Research Service** — wraps Kimi's web search capability as a player-facing research tool
- **LLM Adapter** — abstract interface for LLM calls; default implementation is Kimi API, swappable to other providers

### Data

- **SQLite** (or JSON files for MVP) — game saves, chapter script data, scoring records
- No heavyweight database needed for MVP

### LLM Integration Pattern

- All LLM calls are **asynchronous**, decoupled from the Phaser render loop
- **Deterministic game mechanics in code** (scoring formulas, state transitions), **narrative intelligence from LLM** (dialog, scenario generation, proposal evaluation)
- Cache LLM results where possible; pre-generate common scenarios to reduce latency

## Knowledge Base (Core Content Asset)

The knowledge base is the game's primary content layer — NPC quality is directly determined by document quality.

### Structure

```
docs/
├── hardware/
│   ├── nvidia-b200.md
│   ├── nvidia-a100.md
│   ├── amd-mi300x.md
│   ├── huawei-ascend-910c.md
│   └── cambricon-590.md
├── frameworks/
│   ├── vllm.md
│   ├── tensorrt-llm.md
│   └── sglang.md
├── solutions/
│   ├── inference-architecture.md
│   └── tco-model.md
├── market/
│   ├── cloud-pricing.md
│   └── industry-trends.md
└── products/
    ├── our-platform.md
    └── competitor-matrix.md
```

### RAG Mechanism

Each NPC has a `search_docs(query)` tool that retrieves relevant document chunks from the knowledge base. NPC responses are grounded in retrieved content, not memorized.

### NPC Document Access Permissions

| NPC | Accessible Directories |
|---|---|
| Tech Expert | `/hardware/`, `/frameworks/`, `/solutions/` |
| Industry Analyst | `/market/`, `/hardware/` (competitive angle) |
| Product Manager | `/products/`, `/solutions/` |
| Account Manager | `/market/` (client side), `/solutions/` (commercial angle) |
| Solution Director | All directories |

### Maintenance

Documents are independently maintained and updated. When industry data changes (new GPU released, pricing updated), only the relevant markdown files need updating — NPC responses automatically reflect the changes without code modifications.

## Game World

### Hub & Spoke Map Layout

One central office hub with functional rooms, plus exits to client sites.

**Office Hub (central):**
- **Team Room** — 5 NPC teammates, ask questions, get briefings
- **Research Lab** — player's web search terminal, docs browser
- **Meeting Room** — client presentations, submit proposals, get scored
- **Exit** — travel to client sites (unlocked per mission)

**Client Sites** (per mission):
- Each mission introduces a client site with its own visual theme
- Client NPCs are only present at their site

### Navigation

- WASD / Arrow keys for movement
- Interact key (Space/Enter) to talk to NPCs or use objects
- Menu/Tab to open Solution Builder overlay

## NPC System

### Team NPCs (5)

| NPC | Name | Role | Personality |
|---|---|---|---|
| Tech Expert | Chen Wei | Hardware & framework advice, technical feasibility review | Precise, data-driven, slightly nerdy |
| Industry Analyst | Zhang Yue | Market trends, competitive intelligence, event briefings | Sharp, opinionated, always tracking the market |
| Product Manager | Liu Fang | Company product capabilities, feature mapping | Enthusiastic about the product, knows every feature |
| Account Manager | Zhao Ming | Client background, budget hints, communication tips | Street-smart, relationship-focused, pragmatic |
| Solution Director | Wang Lei | Proposal review, directional advice, chapter progression triggers | Senior, mentoring tone, high standards |

### NPC Implementation

Each NPC is an LLM agent with:
- **System prompt** — persona, communication style, role boundaries
- **Tool calling** — `search_docs(query)`, `search_web(query)`, `get_product_spec(id)`, `get_benchmark(config)`
- **Scoped document access** — each NPC only retrieves from their authorized directories
- **Dialog context** — maintains conversation history within a mission for coherent multi-turn dialog

### Client NPCs

Generated per mission by the LLM based on mission scripts. Each client has:
- A persona (role, company type, pain points, decision criteria)
- Prepared tough questions tied to the mission's learning objectives
- A satisfaction meter influenced by proposal quality and Q&A performance

## Core Gameplay Loop

### Per-Mission Flow

```
① Event Trigger
   LLM generates industry event based on chapter theme + real news

② Mission Assignment
   Solution Director briefs player on client and objectives

③ Information Gathering (free phase)
   - Talk to team NPCs for advice and intel
   - Use Research Lab for web search (real data)
   - NPC conversations reference knowledge base via RAG

④ Solution Design (sandbox phase)
   - Solution Builder panel: select hardware, framework, deployment, estimate TCO
   - Write proposal highlights (free text)
   - Real-time cost/performance estimates update as configuration changes

⑤ Pre-submission Review (optional)
   - Ask Solution Director for feedback before submitting
   - LLM evaluates draft and points out issues/gaps

⑥ Client Presentation (climax)
   - Enter Meeting Room, present to client NPCs
   - Client asks tough questions (LLM-generated based on proposal + persona)
   - Player responds via choice selection or free text
   - Multi-round Q&A dialog

⑦ Scoring & Growth
   - Four-dimension scoring (see Scoring System)
   - EXP, reputation, knowledge graph updates
```

### Research Mechanism (Dual Channel)

- **Passive**: Team NPCs proactively push relevant research findings (LLM + web search)
- **Active**: Player uses Research Lab terminal to search for specific information (real web data)
- Active research earns bonus points in the "research depth" scoring dimension

## Scoring System

### Per-Mission Scoring (100 points total)

| Dimension | Points | What's Evaluated | Data Source |
|---|---|---|---|
| Technical Fit | 25 | Hardware selection, framework choice, architecture feasibility | Proposal config vs. client requirements |
| Cost Reasonableness | 25 | TCO within budget, price-performance vs. competitors | Proposal cost estimates vs. knowledge base pricing |
| Presentation Performance | 25 | Q&A answer quality, data-backed arguments, persuasiveness | Meeting dialog content, LLM evaluation |
| Research Depth | 25 | Proactive research, real data citations in proposal | Research activity log + proposal text analysis |

### Rating Scale

- **S** (90+): Exceptional — client signs immediately
- **A** (75-89): Strong — client moves to next stage
- **B** (60-74): Acceptable — client asks for revision
- **C** (<60): Weak — client goes with competitor

### Scoring Implementation

Scoring combines deterministic checks (hardware specs match requirements, TCO within budget) with LLM evaluation (Q&A quality, proposal narrative). The deterministic portion ensures consistency; the LLM portion evaluates nuance.

## Progression System

### Experience & Levels

| Level | Title | Unlock |
|---|---|---|
| 1 | Junior Consultant | Base gameplay |
| 2 | Consultant | "Deep Research" tool — LLM does deeper analysis |
| 3 | Senior Consultant | "Competitive Intel" — Analyst NPC provides competitor proposal comparisons |
| 4 | Solution Architect | "Proposal Templates" — access past high-scoring proposals as starting points |

### Reputation

- Earned based on mission ratings (S gives most, C gives least)
- Higher reputation unlocks harder clients (large enterprises, government projects)
- Visible as a star rating (1-5 stars)

### Knowledge Graph

A visual skill tree organized by domain:

```
                  AI Inference
                 /            \
          Hardware             Software
         /   |   \            /   |   \
     NVIDIA  AMD  Domestic  vLLM  TRT  SGLang
       |      |      |       |     |      |
     H100   MI300X  Ascend  Basic Optim  Adv
     B200   MI350   Cambr   Deploy Quant  ...
```

Each node lights up when the player completes a mission involving that technology. Provides visual coverage of knowledge gaps and motivates exploration of different domains.

### Chapter Summary

End of each chapter shows:
- Mission score recap
- New knowledge graph nodes
- LLM-generated personalized feedback (e.g., "Your technical selection is solid, but cost optimization needs work")
- Overall chapter rating (determines next chapter's unlocked clients/scenarios)

## Chapter 1: "First Steps"

### Story

Player joins an AI infrastructure company (inference platform vendor) as a new pre-sales consultant. Starting from basics, they learn the industry landscape through progressively challenging client engagements.

### Mission 0: Onboarding (Tutorial)

- **Objective**: Meet the team, learn game controls
- **Flow**: Walk to each NPC, get introductions; Product Manager gives company product overview (first knowledge base interaction)
- **No scoring** — pure guidance

### Mission 1: First Client — Internet Company's Inference Service

- **Client**: Mid-size internet company deploying AI customer service, 100K requests/day, cost-sensitive
- **Learning**: Inference basics (TTFT, throughput, QPS), mainstream frameworks (vLLM vs TensorRT-LLM), basic GPU selection
- **Difficulty**: Easy — clear requirements, NPCs proactively hint key information
- **Solution Config**: GPU model + inference framework + QPS capacity estimate + monthly cost
- **Client Challenge**: "Can your solution handle our Double-11 traffic spike?"

### Mission 2: Domestic Compliance — Bank's Migration

- **Client**: City commercial bank migrating from NVIDIA to domestic chips, strong compliance requirements
- **Learning**: Domestic AI chip ecosystem (Ascend 910C, Cambricon), performance gaps and mitigation strategies, adaptation frameworks (MindSpore, CANN)
- **Difficulty**: Medium — requires proactive research on domestic chip benchmarks, NPCs don't give direct answers
- **Solution Config**: Domestic hardware selection + adaptation plan + performance comparison + migration roadmap
- **Client Challenge**: "How much performance degradation after migration? Any same-industry success cases?"

### Mission 3: Emergency RFP — Responding to Market Disruption

- **Client**: Large tech company, originally evaluating your platform, suddenly adds requirement to support a newly open-sourced model (triggered by chapter event)
- **Learning**: Handling requirement changes, new model deployment challenges (memory, framework compatibility), competitive positioning
- **Difficulty**: Hard — time pressure (timed), requires synthesizing knowledge from previous missions, client uses competitor proposals as leverage
- **Solution Config**: Adjust existing proposal + new model adaptation + differentiation from competitors
- **Client Challenge**: "Your competitor claims xx ms first-token latency — what's your response?"

### Chapter Event Timeline

```
Onboarding → [Event: GPU price fluctuation] → Mission 1
→ [Event: Domestic chip policy tightens] → Mission 2
→ [Event: DeepSeek new model release] → Mission 3
→ Chapter Summary & Rating
```

Events are generated by LLM based on real industry news, delivered by the Industry Analyst NPC between missions.

## Tech Stack Summary

| Layer | Technology | Purpose |
|---|---|---|
| Game Engine | Phaser.js (v4) | Pixel-art world, character movement, NPC interaction, scene management |
| UI Overlays | React + TypeScript | Solution Builder panel, data displays, menus |
| Pixel Art Assets | Tiled (map editor) + custom sprites | Office map, character sprites, NPC portraits |
| Backend | Node.js + TypeScript | API server, game logic, LLM orchestration |
| LLM | Kimi API (tool calling) | NPC dialog, scenario generation, proposal evaluation, web search |
| Knowledge Base | Markdown files + vector search | RAG source for NPC responses |
| Data Storage | SQLite | Game saves, scores, player progression |
| Dialog Plugins | phaser3-rex-plugins | Typewriter text, dialog boxes, choice menus |

## Out of Scope (MVP)

- Multiplayer / leaderboards
- Chapters beyond Chapter 1
- Mobile optimization
- Voice acting / audio beyond basic SFX
- User-generated content / modding
- Advanced analytics dashboard
