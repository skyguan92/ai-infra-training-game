-- Players table
CREATE TABLE IF NOT EXISTS players (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  level INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL DEFAULT 'Junior Consultant',
  exp INTEGER NOT NULL DEFAULT 0,
  exp_to_next_level INTEGER NOT NULL DEFAULT 100,
  reputation INTEGER NOT NULL DEFAULT 0,
  current_chapter INTEGER NOT NULL DEFAULT 1,
  current_mission TEXT,
  current_phase TEXT,
  knowledge_nodes TEXT NOT NULL DEFAULT '[]',
  completed_missions TEXT NOT NULL DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Mission results table
CREATE TABLE IF NOT EXISTS mission_results (
  id TEXT PRIMARY KEY,
  player_id TEXT NOT NULL,
  mission_id TEXT NOT NULL,
  technical_fit INTEGER NOT NULL,
  cost_reasoning INTEGER NOT NULL,
  presentation INTEGER NOT NULL,
  research_depth INTEGER NOT NULL,
  total INTEGER NOT NULL,
  rating TEXT NOT NULL,
  feedback TEXT NOT NULL DEFAULT '',
  proposal_config TEXT DEFAULT '{}',
  completed_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (player_id) REFERENCES players(id)
);

-- Research log table
CREATE TABLE IF NOT EXISTS research_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player_id TEXT NOT NULL,
  mission_id TEXT NOT NULL,
  query TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (player_id) REFERENCES players(id)
);
