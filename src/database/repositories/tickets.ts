import Database from 'better-sqlite3';
import { Ticket, TicketMessage, TicketPanel } from '../../types/index.js';
import { logger } from '../../utils/logger.js';

/**
 * Create a new ticket
 */
export function createTicket(
  db: Database.Database,
  guildId: string,
  channelId: string,
  userId: string,
  ticketNumber: number,
  subject?: string
): Ticket {
  try {
    const stmt = db.prepare(`
      INSERT INTO tickets (guild_id, channel_id, user_id, ticket_number, subject)
      VALUES (?, ?, ?, ?, ?)
    `);
    const result = stmt.run(guildId, channelId, userId, ticketNumber, subject || null);

    logger.info({ guildId, userId, ticketNumber }, 'Created ticket');

    return getTicketById(db, result.lastInsertRowid as number)!;
  } catch (error) {
    logger.error({ error, guildId, userId }, 'Failed to create ticket');
    throw error;
  }
}

/**
 * Get ticket by ID
 */
export function getTicketById(db: Database.Database, ticketId: number): Ticket | null {
  try {
    const stmt = db.prepare('SELECT * FROM tickets WHERE id = ?');
    return stmt.get(ticketId) as Ticket | null;
  } catch (error) {
    logger.error({ error, ticketId }, 'Failed to get ticket by ID');
    return null;
  }
}

/**
 * Get ticket by channel ID
 */
export function getTicketByChannel(db: Database.Database, channelId: string): Ticket | null {
  try {
    const stmt = db.prepare('SELECT * FROM tickets WHERE channel_id = ?');
    return stmt.get(channelId) as Ticket | null;
  } catch (error) {
    logger.error({ error, channelId }, 'Failed to get ticket by channel');
    return null;
  }
}

/**
 * Get all open tickets for a user in a guild
 */
export function getUserOpenTickets(
  db: Database.Database,
  guildId: string,
  userId: string
): Ticket[] {
  try {
    const stmt = db.prepare(`
      SELECT * FROM tickets
      WHERE guild_id = ? AND user_id = ? AND status = 'open'
    `);
    return stmt.all(guildId, userId) as Ticket[];
  } catch (error) {
    logger.error({ error, guildId, userId }, 'Failed to get user open tickets');
    return [];
  }
}

/**
 * Get all tickets for a guild
 */
export function getGuildTickets(
  db: Database.Database,
  guildId: string,
  status?: string
): Ticket[] {
  try {
    let stmt;
    if (status) {
      stmt = db.prepare('SELECT * FROM tickets WHERE guild_id = ? AND status = ? ORDER BY created_at DESC');
      return stmt.all(guildId, status) as Ticket[];
    } else {
      stmt = db.prepare('SELECT * FROM tickets WHERE guild_id = ? ORDER BY created_at DESC');
      return stmt.all(guildId) as Ticket[];
    }
  } catch (error) {
    logger.error({ error, guildId, status }, 'Failed to get guild tickets');
    return [];
  }
}

/**
 * Update ticket
 */
export function updateTicket(
  db: Database.Database,
  ticketId: number,
  updates: Partial<Ticket>
): boolean {
  try {
    const keys = Object.keys(updates).filter(k => k !== 'id');
    if (keys.length === 0) return false;

    const setClause = keys.map(key => `${key} = @${key}`).join(', ');
    const query = `UPDATE tickets SET ${setClause} WHERE id = @id`;

    const stmt = db.prepare(query);
    const result = stmt.run({ ...updates, id: ticketId });

    logger.info({ ticketId, updates }, 'Updated ticket');
    return result.changes > 0;
  } catch (error) {
    logger.error({ error, ticketId, updates }, 'Failed to update ticket');
    return false;
  }
}

/**
 * Close ticket
 */
export function closeTicket(
  db: Database.Database,
  ticketId: number,
  closedBy: string
): boolean {
  try {
    const stmt = db.prepare(`
      UPDATE tickets
      SET status = 'closed', closed_at = CURRENT_TIMESTAMP, closed_by = ?
      WHERE id = ?
    `);
    const result = stmt.run(closedBy, ticketId);

    logger.info({ ticketId, closedBy }, 'Closed ticket');
    return result.changes > 0;
  } catch (error) {
    logger.error({ error, ticketId, closedBy }, 'Failed to close ticket');
    return false;
  }
}

/**
 * Delete ticket
 */
export function deleteTicket(db: Database.Database, ticketId: number): boolean {
  try {
    const stmt = db.prepare('DELETE FROM tickets WHERE id = ?');
    const result = stmt.run(ticketId);
    return result.changes > 0;
  } catch (error) {
    logger.error({ error, ticketId }, 'Failed to delete ticket');
    return false;
  }
}

/**
 * Add message to ticket for transcript
 */
export function addTicketMessage(
  db: Database.Database,
  ticketId: number,
  userId: string,
  content: string,
  attachments: string[] = []
): boolean {
  try {
    const stmt = db.prepare(`
      INSERT INTO ticket_messages (ticket_id, user_id, content, attachments)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(ticketId, userId, content, JSON.stringify(attachments));
    return true;
  } catch (error) {
    logger.error({ error, ticketId, userId }, 'Failed to add ticket message');
    return false;
  }
}

/**
 * Get all messages for a ticket
 */
export function getTicketMessages(db: Database.Database, ticketId: number): TicketMessage[] {
  try {
    const stmt = db.prepare(`
      SELECT * FROM ticket_messages
      WHERE ticket_id = ?
      ORDER BY created_at ASC
    `);
    return stmt.all(ticketId) as TicketMessage[];
  } catch (error) {
    logger.error({ error, ticketId }, 'Failed to get ticket messages');
    return [];
  }
}

/**
 * Create ticket panel
 */
export function createTicketPanel(
  db: Database.Database,
  guildId: string,
  channelId: string,
  messageId: string,
  title?: string,
  description?: string,
  buttonLabel?: string,
  buttonEmoji?: string
): TicketPanel {
  try {
    const stmt = db.prepare(`
      INSERT INTO ticket_panels (
        guild_id, channel_id, message_id, title, description, button_label, button_emoji
      ) VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      guildId,
      channelId,
      messageId,
      title || 'Support Tickets',
      description || null,
      buttonLabel || 'Create Ticket',
      buttonEmoji || '🎫'
    );

    const getStmt = db.prepare('SELECT * FROM ticket_panels WHERE message_id = ?');
    return getStmt.get(messageId) as TicketPanel;
  } catch (error) {
    logger.error({ error, guildId, channelId, messageId }, 'Failed to create ticket panel');
    throw error;
  }
}

/**
 * Get ticket panel by message ID
 */
export function getTicketPanel(db: Database.Database, messageId: string): TicketPanel | null {
  try {
    const stmt = db.prepare('SELECT * FROM ticket_panels WHERE message_id = ?');
    return stmt.get(messageId) as TicketPanel | null;
  } catch (error) {
    logger.error({ error, messageId }, 'Failed to get ticket panel');
    return null;
  }
}
