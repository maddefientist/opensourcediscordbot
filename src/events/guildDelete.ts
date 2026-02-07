import { Events, Guild } from 'discord.js';
import { BotClient } from '../types/index.js';
import { logger } from '../utils/logger.js';

export const name = Events.GuildDelete;

export async function execute(guild: Guild) {
  const client = guild.client as BotClient;

  logger.info(
    {
      guildId: guild.id,
      guildName: guild.name,
    },
    'Bot left guild'
  );

  // Note: We don't delete guild config to preserve settings if bot is re-invited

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
