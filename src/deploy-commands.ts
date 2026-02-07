import { config } from './config/index.js';
import { deployCommands } from './handlers/commands.js';
import { logger } from './utils/logger.js';

/**
 * Standalone script to deploy slash commands to Discord
 */
async function main() {
  try {
    logger.info('Deploying commands...');
    await deployCommands(config.discord.clientId);
    logger.info('Commands deployed successfully');
    process.exit(0);
  } catch (error) {
    logger.error({ error }, 'Failed to deploy commands');
    process.exit(1);
  }
}

main();
