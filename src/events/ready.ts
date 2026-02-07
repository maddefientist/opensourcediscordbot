import { Events, ActivityType } from 'discord.js';
import { BotClient } from '../types/index.js';
import { logger } from '../utils/logger.js';
import cron from 'node-cron';
import { cleanupExpiredSessions } from '../database/repositories/verification.js';

export const name = Events.ClientReady;
export const once = true;

export async function execute(client: BotClient) {
  logger.info({ tag: client.user?.tag, guilds: client.guilds.cache.size }, 'Bot is ready');

  // Set bot presence
  client.user?.setPresence({
    activities: [
      {
        name: `${client.guilds.cache.size} servers`,
        type: ActivityType.Watching,
      },
    ],
    status: 'online',
  });

  // Schedule cleanup job for expired verification sessions (every 5 minutes)
  cron.schedule('*/5 * * * *', () => {
    const cleaned = cleanupExpiredSessions(client.db);
    if (cleaned > 0) {
      logger.debug({ count: cleaned }, 'Cleaned up expired verification sessions');
    }
  });

  logger.info('Cron jobs scheduled');
}
