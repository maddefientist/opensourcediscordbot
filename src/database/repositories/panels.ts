import Database from 'better-sqlite3';
import { logger } from '../../utils/logger.js';

export interface VerificationPanel {
  id: number;
  guild_id: string;
  channel_id: string;
  message_id: string;
  created_at: string;
}

export interface RulesPanel {
  id: number;
  guild_id: string;
  channel_id: string;
  message_id: string;
  title: string;
  description: string;
  created_at: string;
}

export interface WelcomePanel {
  id: number;
  guild_id: string;
  channel_id: string;
  message_id: string;
  title: string;
  description: string;
  created_at: string;
}

/**
 * Create verification panel
 */
export function createVerificationPanel(
  db: Database.Database,
  guildId: string,
  channelId: string,
  messageId: string
): VerificationPanel {
  try {
    const stmt = db.prepare(`
      INSERT INTO verification_panels (guild_id, channel_id, message_id)
      VALUES (?, ?, ?)
    `);
    stmt.run(guildId, channelId, messageId);

    const getStmt = db.prepare('SELECT * FROM verification_panels WHERE message_id = ?');
    logger.info({ guildId, channelId, messageId }, 'Created verification panel');
    return getStmt.get(messageId) as VerificationPanel;
  } catch (error) {
    logger.error({ error, guildId, channelId, messageId }, 'Failed to create verification panel');
    throw error;
  }
}

/**
 * Get verification panel by message ID
 */
export function getVerificationPanel(
  db: Database.Database,
  messageId: string
): VerificationPanel | null {
  try {
    const stmt = db.prepare('SELECT * FROM verification_panels WHERE message_id = ?');
    return stmt.get(messageId) as VerificationPanel | null;
  } catch (error) {
    logger.error({ error, messageId }, 'Failed to get verification panel');
    return null;
  }
}

/**
 * Get all verification panels for a guild
 */
export function getGuildVerificationPanels(
  db: Database.Database,
  guildId: string
): VerificationPanel[] {
  try {
    const stmt = db.prepare('SELECT * FROM verification_panels WHERE guild_id = ?');
    return stmt.all(guildId) as VerificationPanel[];
  } catch (error) {
    logger.error({ error, guildId }, 'Failed to get guild verification panels');
    return [];
  }
}
