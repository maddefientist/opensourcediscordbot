import { Events, GuildMember } from 'discord.js';
import { BotClient } from '../types/index.js';
import { logger } from '../utils/logger.js';
import { sendGoodbyeMessage, logMemberLeave } from '../modules/welcome/index.js';

export const name = Events.GuildMemberRemove;

export async function execute(member: GuildMember) {
  const client = member.client as BotClient;

  logger.info(
    {
      guildId: member.guild.id,
      userId: member.id,
      userTag: member.user.tag,
    },
    'Member left guild'
  );

  // Log member leave
  await logMemberLeave(member, client);

  // Send goodbye message
  await sendGoodbyeMessage(member, client);
}
