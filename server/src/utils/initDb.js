import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '../../data/trades.db');

let db = null;

export function getDb() {
  if (!db) {
    db = new Database(dbPath);
    db.pragma('journal_mode = WAL');
  }
  return db;
}

export function initializeDatabase() {
  const db = getDb();

  // Create positions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS positions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticker TEXT NOT NULL,
      entry_price REAL NOT NULL,
      position_size REAL NOT NULL,
      stop_loss REAL,
      take_profit REAL,
      status TEXT DEFAULT 'active' CHECK(status IN ('active', 'closed')),
      exit_price REAL,
      created_at TEXT DEFAULT (datetime('now')),
      closed_at TEXT,
      updated_at TEXT DEFAULT (datetime('now'))
    )
  `);

  // Create thesis table
  db.exec(`
    CREATE TABLE IF NOT EXISTS thesis (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      position_id INTEGER NOT NULL,
      raw_thesis TEXT NOT NULL,
      clarified_thesis TEXT,
      timeframe TEXT,
      catalysts TEXT,
      invalidation_criteria TEXT,
      conviction_level TEXT,
      is_complete INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE CASCADE
    )
  `);

  // Create thesis_chat table for conversation history
  db.exec(`
    CREATE TABLE IF NOT EXISTS thesis_chat (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      thesis_id INTEGER NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('user', 'assistant')),
      content TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (thesis_id) REFERENCES thesis(id) ON DELETE CASCADE
    )
  `);

  // Create analysis_cache table
  db.exec(`
    CREATE TABLE IF NOT EXISTS analysis_cache (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      position_id INTEGER NOT NULL,
      sentiment TEXT NOT NULL,
      thesis_status TEXT NOT NULL,
      narrative TEXT NOT NULL,
      key_factors TEXT,
      suggested_action TEXT,
      trading_wisdom TEXT,
      price_at_analysis REAL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE CASCADE
    )
  `);

  // Create news_cache table
  db.exec(`
    CREATE TABLE IF NOT EXISTS news_cache (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      position_id INTEGER NOT NULL,
      ticker TEXT NOT NULL,
      headline TEXT NOT NULL,
      description TEXT,
      url TEXT,
      source TEXT,
      published_at TEXT,
      relevance_score REAL,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE CASCADE
    )
  `);

  // Create events table
  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      position_id INTEGER NOT NULL,
      ticker TEXT NOT NULL,
      event_type TEXT NOT NULL,
      event_date TEXT NOT NULL,
      description TEXT,
      source TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (position_id) REFERENCES positions(id) ON DELETE CASCADE
    )
  `);

  // Create llm_usage table for cost tracking
  db.exec(`
    CREATE TABLE IF NOT EXISTS llm_usage (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      model TEXT NOT NULL,
      input_tokens INTEGER NOT NULL,
      output_tokens INTEGER NOT NULL,
      cost_usd REAL NOT NULL,
      purpose TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  // Create trading_principles table
  db.exec(`
    CREATE TABLE IF NOT EXISTS trading_principles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      principle TEXT NOT NULL,
      context TEXT NOT NULL,
      applies_when TEXT NOT NULL
    )
  `);

  // Seed trading principles if empty
  const principleCount = db.prepare('SELECT COUNT(*) as count FROM trading_principles').get();
  if (principleCount.count === 0) {
    seedTradingPrinciples(db);
  }

  console.log('Database tables created successfully');
  return db;
}

function seedTradingPrinciples(db) {
  const principles = [
    {
      principle: "Cut losses short, let winners run",
      context: "When a position moves against you significantly, accept the loss early rather than hoping for recovery. When winning, don't rush to take profits.",
      applies_when: JSON.stringify(["position_losing", "position_winning"])
    },
    {
      principle: "Never add to a losing position",
      context: "Averaging down often leads to larger losses. If your thesis is wrong, adding more capital won't make it right.",
      applies_when: JSON.stringify(["position_losing", "considering_add"])
    },
    {
      principle: "Take partial profits at predetermined levels",
      context: "When your position reaches profit targets, consider taking some profits off the table to lock in gains.",
      applies_when: JSON.stringify(["approaching_target", "significant_profit"])
    },
    {
      principle: "If the thesis is invalidated, exit regardless of P&L",
      context: "Your original reason for entering no longer exists. Being right about the thesis matters more than the current P&L.",
      applies_when: JSON.stringify(["thesis_invalidated"])
    },
    {
      principle: "Don't let a winning trade turn into a losing trade",
      context: "If you have significant unrealized gains, consider adjusting your stop loss to protect profits.",
      applies_when: JSON.stringify(["significant_profit", "price_reversing"])
    },
    {
      principle: "The market can stay irrational longer than you can stay solvent",
      context: "Even if your thesis is correct, timing matters. Be patient but also respect your stop levels.",
      applies_when: JSON.stringify(["thesis_intact", "position_losing"])
    },
    {
      principle: "Plan your trade and trade your plan",
      context: "Stick to your predetermined entry, stop, and target levels. Emotional mid-trade adjustments usually hurt performance.",
      applies_when: JSON.stringify(["always"])
    },
    {
      principle: "Risk management is more important than being right",
      context: "You can be wrong on many trades and still be profitable if you manage risk properly.",
      applies_when: JSON.stringify(["always"])
    },
    {
      principle: "Be patient for the right setup, then be decisive",
      context: "Don't force trades. But when your criteria are met, act with conviction.",
      applies_when: JSON.stringify(["new_position"])
    },
    {
      principle: "Review and learn from every trade",
      context: "After closing a position, analyze what went right and wrong to improve future decisions.",
      applies_when: JSON.stringify(["position_closed"])
    }
  ];

  const insert = db.prepare(`
    INSERT INTO trading_principles (principle, context, applies_when)
    VALUES (@principle, @context, @applies_when)
  `);

  for (const p of principles) {
    insert.run(p);
  }

  console.log('Trading principles seeded');
}

// Run if called directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  initializeDatabase();
}
