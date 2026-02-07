import Database from 'better-sqlite3';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { mkdirSync } from 'fs';
import { dirname } from 'path';

/**
 * Initialize database with WAL mode and migrations
 */
export function initializeDatabase(): Database.Database {
  // Ensure data directory exists
  try {
    mkdirSync(dirname(config.database.path), { recursive: true });
  } catch (err) {
    // Directory might already exist
  }

  const db = new Database(config.database.path);

  // Enable WAL mode for better concurrency
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  logger.info({ path: config.database.path }, 'Database initialized');

  // Run migrations
  runMigrations(db);

  return db;
}

/**
 * Run all database migrations
 */
function runMigrations(db: Database.Database): void {
  logger.info('Running database migrations...');

  // Create guild_configs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS guild_configs (
      guild_id TEXT PRIMARY KEY,
      prefix TEXT DEFAULT '!',
      language TEXT DEFAULT 'en',
      timezone TEXT DEFAULT 'UTC',

      verification_enabled INTEGER DEFAULT 0,
      verification_channel_id TEXT,
      verified_role_id TEXT,
      unverified_role_id TEXT,
      captcha_type TEXT DEFAULT 'image',
      captcha_length INTEGER DEFAULT 6,
      captcha_timeout INTEGER DEFAULT 300000,
      captcha_attempts INTEGER DEFAULT 3,
      captcha_cooldown INTEGER DEFAULT 600000,
      kick_on_fail INTEGER DEFAULT 0,
      dm_on_join INTEGER DEFAULT 1,

      welcome_enabled INTEGER DEFAULT 0,
      welcome_channel_id TEXT,
      welcome_message TEXT,
      welcome_dm_enabled INTEGER DEFAULT 0,
      welcome_dm_message TEXT,
      welcome_image_enabled INTEGER DEFAULT 0,
      goodbye_enabled INTEGER DEFAULT 0,
      goodbye_channel_id TEXT,
      goodbye_message TEXT,

      autorole_enabled INTEGER DEFAULT 0,
      autorole_ids TEXT DEFAULT '',
      autorole_delay INTEGER DEFAULT 0,

      ticket_enabled INTEGER DEFAULT 0,
      ticket_category_id TEXT,
      ticket_log_channel_id TEXT,
      ticket_support_role_ids TEXT DEFAULT '',
      ticket_message TEXT,
      ticket_max_open INTEGER DEFAULT 3,
      ticket_transcript_enabled INTEGER DEFAULT 1,

      log_channel_id TEXT,
      log_joins INTEGER DEFAULT 1,
      log_leaves INTEGER DEFAULT 1,
      log_messages INTEGER DEFAULT 0,
      log_moderation INTEGER DEFAULT 1,
      log_verification INTEGER DEFAULT 1,
      log_tickets INTEGER DEFAULT 1,

      mod_role_ids TEXT DEFAULT '',
      admin_role_ids TEXT DEFAULT '',

      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      updated_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create verification_sessions table
  db.exec(`
    CREATE TABLE IF NOT EXISTS verification_sessions (
      id TEXT PRIMARY KEY,
      guild_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      captcha_answer_hash TEXT NOT NULL,
      captcha_salt TEXT NOT NULL,
      attempts_remaining INTEGER DEFAULT 3,
      status TEXT DEFAULT 'pending',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      expires_at TEXT NOT NULL,
      cooldown_until TEXT
    )
  `);

  // Create tickets table
  db.exec(`
    CREATE TABLE IF NOT EXISTS tickets (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      channel_id TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL,
      ticket_number INTEGER NOT NULL,
      subject TEXT,
      status TEXT DEFAULT 'open',
      claimed_by TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      closed_at TEXT,
      closed_by TEXT
    )
  `);

  // Create ticket_messages table
  db.exec(`
    CREATE TABLE IF NOT EXISTS ticket_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ticket_id INTEGER NOT NULL,
      user_id TEXT NOT NULL,
      content TEXT NOT NULL,
      attachments TEXT DEFAULT '[]',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (ticket_id) REFERENCES tickets(id) ON DELETE CASCADE
    )
  `);

  // Create guild_counters table
  db.exec(`
    CREATE TABLE IF NOT EXISTS guild_counters (
      guild_id TEXT NOT NULL,
      counter_type TEXT NOT NULL,
      value INTEGER DEFAULT 0,
      PRIMARY KEY (guild_id, counter_type)
    )
  `);

  // Create verification_panels table
  db.exec(`
    CREATE TABLE IF NOT EXISTS verification_panels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      message_id TEXT NOT NULL UNIQUE,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create ticket_panels table
  db.exec(`
    CREATE TABLE IF NOT EXISTS ticket_panels (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      message_id TEXT NOT NULL UNIQUE,
      title TEXT DEFAULT 'Support Tickets',
      description TEXT,
      button_label TEXT DEFAULT 'Create Ticket',
      button_emoji TEXT DEFAULT '🎫',
      created_at TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create reaction_roles table
  db.exec(`
    CREATE TABLE IF NOT EXISTS reaction_roles (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      guild_id TEXT NOT NULL,
      channel_id TEXT NOT NULL,
      message_id TEXT NOT NULL,
      emoji TEXT NOT NULL,
      role_id TEXT NOT NULL,
      title TEXT,
      description TEXT,
      created_at TEXT DEFAULT CURRENT_TIMESTAMP,
      UNIQUE(message_id, emoji)
    )
  `);

  // Create indexes
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_verification_sessions_guild_user
    ON verification_sessions(guild_id, user_id);

    CREATE INDEX IF NOT EXISTS idx_verification_sessions_status
    ON verification_sessions(status);

    CREATE INDEX IF NOT EXISTS idx_tickets_guild_status
    ON tickets(guild_id, status);

    CREATE INDEX IF NOT EXISTS idx_tickets_user
    ON tickets(user_id);

    CREATE INDEX IF NOT EXISTS idx_reaction_roles_message
    ON reaction_roles(message_id);
  `);

  logger.info('Database migrations completed');
}

export default initializeDatabase;
