import { readdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { BotClient } from '../types/index.js';
import { logger } from '../utils/logger.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Load all event files and register them with the client
 */
export async function loadEvents(client: BotClient): Promise<void> {
  const eventsPath = join(__dirname, '..', 'events');
  const eventFiles = readdirSync(eventsPath).filter(file => file.endsWith('.js'));

  let eventCount = 0;

  for (const file of eventFiles) {
    try {
      const filePath = join(eventsPath, file);
      const event = await import(`file://${filePath}`);

      if (event.once) {
        client.once(event.name, (...args) => event.execute(...args));
      } else {
        client.on(event.name, (...args) => event.execute(...args));
      }

      eventCount++;
      logger.debug({ event: event.name, once: event.once || false }, 'Loaded event');
    } catch (error) {
      logger.error({ error, file }, 'Failed to load event');
    }
  }

  logger.info({ count: eventCount }, 'Events loaded');
}

export default loadEvents;
