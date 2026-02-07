import { Events, MessageReaction, User, PartialMessageReaction, PartialUser } from 'discord.js';
import { BotClient } from '../types/index.js';
import { getReactionRole } from '../database/repositories/reactionroles.js';
import { logger } from '../utils/logger.js';

export const name = Events.MessageReactionRemove;

export async function execute(
  reaction: MessageReaction | PartialMessageReaction,
  user: User | PartialUser
) {
  // Ignore bot reactions
  if (user.bot) return;

  try {
    // Fetch partial reaction if needed
    if (reaction.partial) {
      try {
        await reaction.fetch();
      } catch (error) {
        logger.error({ error }, 'Failed to fetch partial reaction');
        return;
      }
    }

    // Fetch partial user if needed
    if (user.partial) {
      try {
        await user.fetch();
      } catch (error) {
        logger.error({ error }, 'Failed to fetch partial user');
        return;
      }
    }

    // Must be in a guild
    if (!reaction.message.guild) return;

    const client = reaction.client as BotClient;
    const messageId = reaction.message.id;

    // Get emoji identifier (custom emoji uses id, unicode uses name)
    const emoji = reaction.emoji.id
      ? `<:${reaction.emoji.name}:${reaction.emoji.id}>`
      : reaction.emoji.name;

    if (!emoji) return;

    // Check if this is a tracked reaction role message
    const reactionRole = getReactionRole(client.db, messageId, emoji);

    // Also try with just the emoji name for custom emojis
    const reactionRoleAlt = !reactionRole && reaction.emoji.name
      ? getReactionRole(client.db, messageId, reaction.emoji.name)
      : null;

    const rr = reactionRole || reactionRoleAlt;

    if (!rr) return;

    // Fetch the member
    const member = await reaction.message.guild.members.fetch(user.id).catch(() => null);
    if (!member) return;

    // Check if they have the role
    if (!member.roles.cache.has(rr.role_id)) {
      logger.debug(
        { userId: user.id, roleId: rr.role_id },
        'User does not have reaction role to remove'
      );
      return;
    }

    // Remove the role
    try {
      await member.roles.remove(rr.role_id);
      logger.info(
        {
          guildId: reaction.message.guild.id,
          userId: user.id,
          roleId: rr.role_id,
          messageId,
        },
        'Removed reaction role from user'
      );
    } catch (error) {
      logger.error(
        { error, userId: user.id, roleId: rr.role_id },
        'Failed to remove reaction role'
      );
    }
  } catch (error) {
    logger.error({ error }, 'Error in messageReactionRemove handler');
  }
}
