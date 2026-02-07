import Database from 'better-sqlite3';
import { VerificationSession, VerificationPanel } from '../../types/index.js';
import { logger } from '../../utils/logger.js';
import { randomBytes } from 'crypto';

/**
 * Create a new verification session
 */
export function createVerificationSession(
  db: Database.Database,
  guildId: string,
  userId: string,
  answerHash: string,
  salt: string,
  attemptsAllowed: number,
  timeoutMs: number
): VerificationSession {
  try {
    const id = randomBytes(16).toString('hex');
    const expiresAt = new Date(Date.now() + timeoutMs).toISOString();

    const stmt = db.prepare(`
      INSERT INTO verification_sessions (
        id, guild_id, user_id, captcha_answer_hash, captcha_salt,
        attempts_remaining, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(id, guildId, userId, answerHash, salt, attemptsAllowed, expiresAt);

    logger.info({ guildId, userId, sessionId: id }, 'Created verification session');

    return getVerificationSession(db, id)!;
  } catch (error) {
    logger.error({ error, guildId, userId }, 'Failed to create verification session');
    throw error;
  }
}

/**
 * Get verification session by ID
 */
export function getVerificationSession(
  db: Database.Database,
  sessionId: string
): VerificationSession | null {
  try {
    const stmt = db.prepare('SELECT * FROM verification_sessions WHERE id = ?');
    return stmt.get(sessionId) as VerificationSession | null;
  } catch (error) {
    logger.error({ error, sessionId }, 'Failed to get verification session');
    return null;
  }
}

/**
 * Get active session for a user in a guild
 */
export function getActiveUserSession(
  db: Database.Database,
  guildId: string,
  userId: string
): VerificationSession | null {
  try {
    const stmt = db.prepare(`
      SELECT * FROM verification_sessions
      WHERE guild_id = ? AND user_id = ? AND status = 'pending'
      ORDER BY created_at DESC LIMIT 1
    `);
    return stmt.get(guildId, userId) as VerificationSession | null;
  } catch (error) {
    logger.error({ error, guildId, userId }, 'Failed to get active user session');
    return null;
  }
}

/**
 * Update verification session
 */
export function updateVerificationSession(
  db: Database.Database,
  sessionId: string,
  updates: Partial<VerificationSession>
): boolean {
  try {
    const keys = Object.keys(updates).filter(k => k !== 'id');
    if (keys.length === 0) return false;

    const setClause = keys.map(key => `${key} = @${key}`).join(', ');
    const query = `UPDATE verification_sessions SET ${setClause} WHERE id = @id`;

    const stmt = db.prepare(query);
    const result = stmt.run({ ...updates, id: sessionId });

    return result.changes > 0;
  } catch (error) {
    logger.error({ error, sessionId, updates }, 'Failed to update verification session');
    return false;
  }
}

/**
 * Delete verification session
 */
export function deleteVerificationSession(
  db: Database.Database,
  sessionId: string
): boolean {
  try {
    const stmt = db.prepare('DELETE FROM verification_sessions WHERE id = ?');
    const result = stmt.run(sessionId);
    return result.changes > 0;
  } catch (error) {
    logger.error({ error, sessionId }, 'Failed to delete verification session');
    return false;
  }
}

/**
 * Clean up expired sessions
 */
export function cleanupExpiredSessions(db: Database.Database): number {
  try {
    const stmt = db.prepare(`
      UPDATE verification_sessions
      SET status = 'expired'
      WHERE status = 'pending' AND datetime(expires_at) < datetime('now')
    `);
    const result = stmt.run();

    if (result.changes > 0) {
      logger.info({ count: result.changes }, 'Cleaned up expired verification sessions');
    }

    return result.changes;
  } catch (error) {
    logger.error({ error }, 'Failed to cleanup expired sessions');
    return 0;
  }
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
