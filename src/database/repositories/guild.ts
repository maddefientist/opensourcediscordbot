import Database from 'better-sqlite3';
import { GuildConfig } from '../../types/index.js';
import { logger } from '../../utils/logger.js';

/**
 * Get guild configuration from database
 */
export function getGuildConfig(db: Database.Database, guildId: string): GuildConfig | null {
  try {
    const stmt = db.prepare('SELECT * FROM guild_configs WHERE guild_id = ?');
    return stmt.get(guildId) as GuildConfig | null;
  } catch (error) {
    logger.error({ error, guildId }, 'Failed to get guild config');
    return null;
  }
}

/**
 * Ensure guild config exists, create with defaults if not
 */
export function ensureGuildConfig(db: Database.Database, guildId: string): GuildConfig {
  let config = getGuildConfig(db, guildId);

  if (!config) {
    try {
      const stmt = db.prepare('INSERT INTO guild_configs (guild_id) VALUES (?)');
      stmt.run(guildId);
      config = getGuildConfig(db, guildId);
      logger.info({ guildId }, 'Created default guild config');
    } catch (error) {
      logger.error({ error, guildId }, 'Failed to create guild config');
      throw error;
    }
  }

  return config!;
}

/**
 * Update guild configuration (partial update)
 */
export function updateGuildConfig(
  db: Database.Database,
  guildId: string,
  updates: Partial<GuildConfig>
): boolean {
  try {
    // Build dynamic update query
    const keys = Object.keys(updates).filter(k => k !== 'guild_id');
    if (keys.length === 0) return false;

    const setClause = keys.map(key => `${key} = @${key}`).join(', ');
    const query = `UPDATE guild_configs SET ${setClause}, updated_at = CURRENT_TIMESTAMP WHERE guild_id = @guild_id`;

    const stmt = db.prepare(query);
    const result = stmt.run({ ...updates, guild_id: guildId });

    logger.info({ guildId, updates }, 'Updated guild config');
    return result.changes > 0;
  } catch (error) {
    logger.error({ error, guildId, updates }, 'Failed to update guild config');
    return false;
  }
}

/**
 * Delete guild configuration
 */
export function deleteGuildConfig(db: Database.Database, guildId: string): boolean {
  try {
    const stmt = db.prepare('DELETE FROM guild_configs WHERE guild_id = ?');
    const result = stmt.run(guildId);
    logger.info({ guildId }, 'Deleted guild config');
    return result.changes > 0;
  } catch (error) {
    logger.error({ error, guildId }, 'Failed to delete guild config');
    return false;
  }
}

/**
 * Get or increment guild counter
 */
export function getAndIncrementCounter(
  db: Database.Database,
  guildId: string,
  counterType: string
): number {
  try {
    // Use transaction for atomic increment
    const getStmt = db.prepare(
      'SELECT value FROM guild_counters WHERE guild_id = ? AND counter_type = ?'
    );
    const updateStmt = db.prepare(
      'UPDATE guild_counters SET value = value + 1 WHERE guild_id = ? AND counter_type = ?'
    );
    const insertStmt = db.prepare(
      'INSERT INTO guild_counters (guild_id, counter_type, value) VALUES (?, ?, 1)'
    );

    const transaction = db.transaction(() => {
      let counter = getStmt.get(guildId, counterType) as { value: number } | undefined;

      if (!counter) {
        insertStmt.run(guildId, counterType);
        return 1;
      }

      updateStmt.run(guildId, counterType);
      return counter.value + 1;
    });

    return transaction();
  } catch (error) {
    logger.error({ error, guildId, counterType }, 'Failed to get and increment counter');
    return 1;
  }
}
