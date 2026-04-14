import Database from 'better-sqlite3';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * Create a SQLite database connection with WAL mode and foreign keys enabled.
 */
export function createDatabase(dbPath: string = ':memory:'): Database.Database {
  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  return db;
}

/**
 * Read the schema SQL from the bundled schema.sql file.
 */
export function readSchema(): string {
  const schemaPath = path.join(__dirname, 'data', 'schema.sql');
  return fs.readFileSync(schemaPath, 'utf-8');
}

/**
 * Initialize the database schema from schema.sql.
 */
export function initSchema(db: Database.Database): void {
  const schema = readSchema();
  db.exec(schema);
}
