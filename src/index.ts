import { config } from './config/index.js';
import { logger } from './utils/logger.js';
import initializeDatabase from './database/index.js';
import createClient from './client.js';
import { loadCommands } from './handlers/commands.js';
import { loadEvents } from './handlers/events.js';

/**
 * Main bot entry point
 */
async function main() {
  try {
    logger.info('Starting SlopeGuardian...');

    // Initialize database
    const db = initializeDatabase();

    // Create Discord client
    const client = createClient(db);

    // Load commands and events
    await loadCommands(client);
    await loadEvents(client);

    // Login to Discord
    await client.login(config.discord.token);

    // Graceful shutdown
    process.on('SIGINT', async () => {
      logger.info('Received SIGINT, shutting down gracefully...');
      client.destroy();
      db.close();
      process.exit(0);
    });

    process.on('SIGTERM', async () => {
      logger.info('Received SIGTERM, shutting down gracefully...');
      client.destroy();
      db.close();
      process.exit(0);
    });
  } catch (error) {
    logger.fatal({ error }, 'Failed to start bot');
    process.exit(1);
  }
}

main();
