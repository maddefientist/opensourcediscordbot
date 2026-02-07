import { Client, Collection, GatewayIntentBits, Partials } from 'discord.js';
import { BotClient, Command } from './types/index.js';
import Database from 'better-sqlite3';

/**
 * Create extended Discord client with custom properties
 */
export function createClient(db: Database.Database): BotClient {
  const client = new Client({
    intents: [
      GatewayIntentBits.Guilds,
      GatewayIntentBits.GuildMembers,
      GatewayIntentBits.GuildMessages,
      GatewayIntentBits.GuildMessageReactions,
      GatewayIntentBits.DirectMessages,
      GatewayIntentBits.MessageContent,
    ],
    partials: [
      Partials.Channel,
      Partials.Message,
      Partials.User,
      Partials.GuildMember,
      Partials.Reaction,
    ],
  }) as BotClient;

  // Add custom properties
  client.commands = new Collection<string, Command>();
  client.db = db;

  return client;
}

export default createClient;
