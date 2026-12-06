// Obertura i migracions de la base de dades SQLite local.

import * as SQLite from 'expo-sqlite';

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) dbPromise = openAndMigrate();
  return dbPromise;
}

async function openAndMigrate(): Promise<SQLite.SQLiteDatabase> {
  const db = await SQLite.openDatabaseAsync('kakebo.db');
  await db.execAsync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const version = row?.user_version ?? 0;
  if (version < 1) {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS accounts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        kind TEXT NOT NULL DEFAULT 'banc',
        color TEXT NOT NULL DEFAULT '#7C3AED',
        icon TEXT NOT NULL DEFAULT 'bank',
        created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS categories (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        icon TEXT NOT NULL DEFAULT 'dots',
        color TEXT NOT NULL DEFAULT '#94A3B8',
        kind TEXT NOT NULL DEFAULT 'despesa',
        budget_cents INTEGER,
        sort_order INTEGER NOT NULL DEFAULT 0,
        archived INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS transactions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        amount_cents INTEGER NOT NULL,
        category_id INTEGER NOT NULL REFERENCES categories(id),
        account_id INTEGER NOT NULL REFERENCES accounts(id),
        date TEXT NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        recurring_id INTEGER,
        created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_tx_date ON transactions(date);
      CREATE INDEX IF NOT EXISTS idx_tx_cat ON transactions(category_id);
      CREATE TABLE IF NOT EXISTS recurring (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type TEXT NOT NULL,
        amount_cents INTEGER NOT NULL,
        category_id INTEGER NOT NULL REFERENCES categories(id),
        account_id INTEGER NOT NULL REFERENCES accounts(id),
        day_of_month INTEGER NOT NULL,
        note TEXT NOT NULL DEFAULT '',
        active INTEGER NOT NULL DEFAULT 1,
        last_generated_date TEXT
      );
      CREATE TABLE IF NOT EXISTS goals (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        target_cents INTEGER NOT NULL,
        saved_cents INTEGER NOT NULL DEFAULT 0,
        deadline TEXT,
        color TEXT NOT NULL DEFAULT '#7C3AED',
        icon TEXT NOT NULL DEFAULT 'star',
        created_at TEXT NOT NULL,
        completed_at TEXT
      );
      CREATE TABLE IF NOT EXISTS monthly_basis (
        period_key TEXT PRIMARY KEY,
        amount_cents INTEGER NOT NULL
      );
      PRAGMA user_version = 1;
    `);
  }
  if (version < 2) {
    // Regles apreses en importar extractes: concepte del banc → categoria
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS import_rules (
        concept_key TEXT PRIMARY KEY,
        category_id INTEGER NOT NULL
      );
      PRAGMA user_version = 2;
    `);
  }
  return db;
}
