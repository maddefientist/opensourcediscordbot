import { Events, GuildMember } from 'discord.js';
import { BotClient } from '../types/index.js';
import { logger } from '../utils/logger.js';
import { getGuildConfig } from '../database/repositories/guild.js';
import { startVerification } from '../modules/verification/manager.js';
import { canManageRole } from '../utils/permissions.js';
import {
  sendWelcomeMessage,
  handleAutoRole,
  logMemberJoin,
} from '../modules/welcome/index.js';

export const name = Events.GuildMemberAdd;

export async function execute(member: GuildMember) {
  const client = member.client as BotClient;
  const config = getGuildConfig(client.db, member.guild.id);

  if (!config) {
    logger.warn({ guildId: member.guild.id }, 'No guild config found for member join');
    return;
  }

  logger.info(
    {
      guildId: member.guild.id,
      userId: member.id,
      userTag: member.user.tag,
    },
    'Member joined guild'
  );

  // Log member join
  await logMemberJoin(member, client);

  // Handle verification
  if (config.verification_enabled) {
    try {
      // Add unverified role if configured
      if (config.unverified_role_id && canManageRole(member.guild, config.unverified_role_id)) {
        await member.roles.add(config.unverified_role_id);
      }

      // Start verification process
      if (config.dm_on_join) {
        await startVerification(member, client);
      }
    } catch (error) {
      logger.error(
        { error, guildId: member.guild.id, userId: member.id },
        'Failed to start verification on join'
      );
    }
  }

  // Send welcome message
  await sendWelcomeMessage(member, client);

  // Handle auto-role assignment
  await handleAutoRole(member, client);
}
