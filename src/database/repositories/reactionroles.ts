import Database from 'better-sqlite3';
import { logger } from '../../utils/logger.js';

export interface ReactionRole {
  id: number;
  guild_id: string;
  channel_id: string;
  message_id: string;
  emoji: string;
  role_id: string;
  title: string | null;
  description: string | null;
  created_at: string;
}

/**
 * Create a reaction role entry (bot posts message and tracks it)
 */
export function createReactionRole(
  db: Database.Database,
  guildId: string,
  channelId: string,
  messageId: string,
  emoji: string,
  roleId: string,
  title?: string,
  description?: string
): ReactionRole {
  try {
    const stmt = db.prepare(`
      INSERT INTO reaction_roles (guild_id, channel_id, message_id, emoji, role_id, title, description)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(guildId, channelId, messageId, emoji, roleId, title || null, description || null);

    logger.info({ guildId, messageId, emoji, roleId }, 'Created reaction role');

    const getStmt = db.prepare('SELECT * FROM reaction_roles WHERE message_id = ? AND emoji = ?');
    return getStmt.get(messageId, emoji) as ReactionRole;
  } catch (error) {
    logger.error({ error, guildId, messageId, emoji }, 'Failed to create reaction role');
    throw error;
  }
}

/**
 * Get reaction role by message ID and emoji
 */
export function getReactionRole(
  db: Database.Database,
  messageId: string,
  emoji: string
): ReactionRole | null {
  try {
    const stmt = db.prepare('SELECT * FROM reaction_roles WHERE message_id = ? AND emoji = ?');
    return stmt.get(messageId, emoji) as ReactionRole | null;
  } catch (error) {
    logger.error({ error, messageId, emoji }, 'Failed to get reaction role');
    return null;
  }
}

/**
 * Get all reaction roles for a message
 */
export function getMessageReactionRoles(
  db: Database.Database,
  messageId: string
): ReactionRole[] {
  try {
    const stmt = db.prepare('SELECT * FROM reaction_roles WHERE message_id = ?');
    return stmt.all(messageId) as ReactionRole[];
  } catch (error) {
    logger.error({ error, messageId }, 'Failed to get message reaction roles');
    return [];
  }
}

/**
 * Get all reaction roles for a guild
 */
export function getGuildReactionRoles(
  db: Database.Database,
  guildId: string
): ReactionRole[] {
  try {
    const stmt = db.prepare('SELECT * FROM reaction_roles WHERE guild_id = ? ORDER BY created_at DESC');
    return stmt.all(guildId) as ReactionRole[];
  } catch (error) {
    logger.error({ error, guildId }, 'Failed to get guild reaction roles');
    return [];
  }
}

/**
 * Delete a reaction role by message ID and emoji
 */
export function deleteReactionRole(
  db: Database.Database,
  messageId: string,
  emoji: string
): boolean {
  try {
    const stmt = db.prepare('DELETE FROM reaction_roles WHERE message_id = ? AND emoji = ?');
    const result = stmt.run(messageId, emoji);
    logger.info({ messageId, emoji }, 'Deleted reaction role');
    return result.changes > 0;
  } catch (error) {
    logger.error({ error, messageId, emoji }, 'Failed to delete reaction role');
    return false;
  }
}

/**
 * Delete all reaction roles for a message
 */
export function deleteMessageReactionRoles(
  db: Database.Database,
  messageId: string
): number {
  try {
    const stmt = db.prepare('DELETE FROM reaction_roles WHERE message_id = ?');
    const result = stmt.run(messageId);
    logger.info({ messageId, count: result.changes }, 'Deleted message reaction roles');
    return result.changes;
  } catch (error) {
    logger.error({ error, messageId }, 'Failed to delete message reaction roles');
    return 0;
  }
}

/**
 * Delete reaction role by ID
 */
export function deleteReactionRoleById(
  db: Database.Database,
  id: number
): boolean {
  try {
    const stmt = db.prepare('DELETE FROM reaction_roles WHERE id = ?');
    const result = stmt.run(id);
    logger.info({ id }, 'Deleted reaction role by ID');
    return result.changes > 0;
  } catch (error) {
    logger.error({ error, id }, 'Failed to delete reaction role by ID');
    return false;
  }
}
