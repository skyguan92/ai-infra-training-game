import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import { createServer } from 'node:http';
import { Server } from 'socket.io';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { createDatabase, initSchema } from './db.js';
import { GameEngine } from './services/game-engine.js';
import { KimiProvider } from './services/kimi-provider.js';
import { loadKnowledgeBase } from './knowledge/loader.js';
import { KnowledgeRetriever } from './knowledge/retriever.js';
import { NPCService } from './services/npc-service.js';
import { ScoringService } from './services/scoring-service.js';
import { ResearchService } from './services/research-service.js';
import { MissionEvaluationService } from './services/mission-evaluation-service.js';
import type { LLMAdapter } from './services/llm-adapter.js';

import { createGameRouter } from './routes/game.js';
import { createDialogRouter } from './routes/dialog.js';
import { createResearchRouter } from './routes/research.js';
import { createSolutionRouter } from './routes/solution.js';
import { createMeetingRouter } from './routes/meeting.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── Database ────────────────────────────────────────────────────────────────

const dataDir = path.resolve(__dirname, '../data');
fs.mkdirSync(dataDir, { recursive: true });

const dbPath = path.resolve(dataDir, 'game.db');
const db = createDatabase(dbPath);
initSchema(db);
const engine = new GameEngine(db);

// ── LLM ─────────────────────────────────────────────────────────────────────

let llm: LLMAdapter;
try {
  llm = new KimiProvider();
} catch {
  console.warn('KIMI_API_KEY not set — LLM features disabled');
  llm = {
    async chat() {
      return { content: 'LLM not configured. Set KIMI_API_KEY in .env', toolCalls: [] };
    },
    async chatWithTools() {
      return { content: 'LLM not configured. Set KIMI_API_KEY in .env', toolCalls: [] };
    },
  };
}

// ── Knowledge Base ──────────────────────────────────────────────────────────

const knowledgeBasePath = path.resolve(__dirname, '../knowledge-base');
const docs = loadKnowledgeBase(knowledgeBasePath);
const retriever = new KnowledgeRetriever(docs);

// ── Services ────────────────────────────────────────────────────────────────

const npcService = new NPCService(llm, retriever);
const scoringService = new ScoringService();
const evaluationService = new MissionEvaluationService(llm, scoringService);
const researchService = new ResearchService(llm, retriever);

// ── Express App ─────────────────────────────────────────────────────────────

const app = express();
app.use(cors());
app.use(express.json());

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', docs: docs.length });
});

// Routes
app.use('/api/game', createGameRouter(engine));
app.use('/api/dialog', createDialogRouter(npcService));
app.use('/api/research', createResearchRouter(researchService, engine));
app.use('/api/solution', createSolutionRouter(scoringService, evaluationService));
app.use('/api/meeting', createMeetingRouter(llm, engine, evaluationService));

// ── Socket.IO ───────────────────────────────────────────────────────────────

const server = createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

io.on('connection', (socket) => {
  console.log(`Client connected: ${socket.id}`);
  socket.on('disconnect', () => {
    console.log(`Client disconnected: ${socket.id}`);
  });
});

// ── Start ───────────────────────────────────────────────────────────────────

const PORT = process.env.PORT || 3001;
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
  console.log(`${docs.length} documents loaded`);
});
