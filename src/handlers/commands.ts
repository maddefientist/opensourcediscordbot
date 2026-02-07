import { REST, Routes } from 'discord.js';
import { readdirSync } from 'fs';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { BotClient, Command } from '../types/index.js';
import { logger } from '../utils/logger.js';
import { config } from '../config/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Load all command files and register them in the client
 */
export async function loadCommands(client: BotClient): Promise<void> {
  const commandsPath = join(__dirname, '..', 'commands');
  const commandFolders = readdirSync(commandsPath);

  let commandCount = 0;

  for (const folder of commandFolders) {
    const folderPath = join(commandsPath, folder);
    const commandFiles = readdirSync(folderPath).filter(file => file.endsWith('.js'));

    for (const file of commandFiles) {
      try {
        const filePath = join(folderPath, file);
        const command = (await import(`file://${filePath}`)).default as Command;

        if ('data' in command && 'execute' in command) {
          client.commands.set(command.data.name, command);
          commandCount++;
          logger.debug({ command: command.data.name, category: folder }, 'Loaded command');
        } else {
          logger.warn({ file }, 'Command file missing required "data" or "execute" property');
        }
      } catch (error) {
        logger.error({ error, file }, 'Failed to load command');
      }
    }
  }

  logger.info({ count: commandCount }, 'Commands loaded');
}

/**
 * Deploy commands to Discord API
 */
export async function deployCommands(clientId: string): Promise<void> {
  const commands = [];
  const commandsPath = join(__dirname, '..', 'commands');
  const commandFolders = readdirSync(commandsPath);

  // Gather all command data
  for (const folder of commandFolders) {
    const folderPath = join(commandsPath, folder);
    const commandFiles = readdirSync(folderPath).filter(file => file.endsWith('.js'));

    for (const file of commandFiles) {
      try {
        const filePath = join(folderPath, file);
        const command = (await import(`file://${filePath}`)).default as Command;
        if ('data' in command) {
          commands.push(command.data.toJSON());
        }
      } catch (error) {
        logger.error({ error, file }, 'Failed to load command for deployment');
      }
    }
  }

  // Deploy to Discord
  const rest = new REST().setToken(config.discord.token);

  try {
    logger.info({ count: commands.length }, 'Started refreshing application commands');

    await rest.put(
      Routes.applicationCommands(clientId),
      { body: commands }
    );

    logger.info({ count: commands.length }, 'Successfully reloaded application commands');
  } catch (error) {
    logger.error({ error }, 'Failed to deploy commands');
    throw error;
  }
}
