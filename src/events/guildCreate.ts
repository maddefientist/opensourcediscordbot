import { Events, Guild } from 'discord.js';
import { BotClient } from '../types/index.js';
import { logger } from '../utils/logger.js';
import { ensureGuildConfig } from '../database/repositories/guild.js';

export const name = Events.GuildCreate;

export async function execute(guild: Guild) {
  const client = guild.client as BotClient;

  logger.info(
    {
      guildId: guild.id,
      guildName: guild.name,
      memberCount: guild.memberCount,
    },
    'Bot joined new guild'
  );

  // Create default guild configuration
  ensureGuildConfig(client.db, guild.id);

  // Update presence with new guild count
  client.user?.setPresence({
    activities: [
      {
        name: `${client.guilds.cache.size} servers`,
        type: 3, // ActivityType.Watching
      },
    ],
    status: 'online',
  });
}
