import {
  GuildMember,
  TextChannel,
  EmbedBuilder,
  AttachmentBuilder,
} from 'discord.js';
import { createCanvas, loadImage } from '@napi-rs/canvas';
import { BotClient } from '../../types/index.js';
import { getGuildConfig } from '../../database/repositories/guild.js';
import { logger } from '../../utils/logger.js';

/**
 * Send welcome message when a member joins
 */
export async function sendWelcomeMessage(
  member: GuildMember,
  client: BotClient
): Promise<void> {
  const config = getGuildConfig(client.db, member.guild.id);

  if (!config || !config.welcome_enabled) {
    return;
  }

  try {
    // Send channel welcome message
    if (config.welcome_channel_id && config.welcome_message) {
      const channel = member.guild.channels.cache.get(config.welcome_channel_id) as TextChannel;
      if (channel) {
        const message = parseTemplate(config.welcome_message, member);

        if (config.welcome_image_enabled) {
          // Generate and send welcome image
          const imageBuffer = await generateWelcomeImage(member);
          const attachment = new AttachmentBuilder(imageBuffer, { name: 'welcome.png' });

          const embed = new EmbedBuilder()
            .setColor(0x57F287)
            .setDescription(message)
            .setImage('attachment://welcome.png')
            .setTimestamp();

          await channel.send({ embeds: [embed], files: [attachment] });
        } else {
          // Send text-only message
          await channel.send(message);
        }

        logger.info(
          { guildId: member.guild.id, userId: member.id },
          'Welcome message sent'
        );
      }
    }

    // Send DM welcome message
    if (config.welcome_dm_enabled && config.welcome_dm_message) {
      const dmMessage = parseTemplate(config.welcome_dm_message, member);

      try {
        await member.send(dmMessage);
        logger.info(
          { guildId: member.guild.id, userId: member.id },
          'Welcome DM sent'
        );
      } catch (error) {
        // User has DMs disabled, silently fail
        logger.debug(
          { guildId: member.guild.id, userId: member.id },
          'Could not send welcome DM'
        );
      }
    }
  } catch (error) {
    logger.error(
      { error, guildId: member.guild.id, userId: member.id },
      'Failed to send welcome message'
    );
  }
}

/**
 * Send goodbye message when a member leaves
 */
export async function sendGoodbyeMessage(
  member: GuildMember,
  client: BotClient
): Promise<void> {
  const config = getGuildConfig(client.db, member.guild.id);

  if (!config || !config.goodbye_enabled) {
    return;
  }

  try {
    if (config.goodbye_channel_id && config.goodbye_message) {
      const channel = member.guild.channels.cache.get(config.goodbye_channel_id) as TextChannel;
      if (channel) {
        const message = parseTemplate(config.goodbye_message, member);
        await channel.send(message);

        logger.info(
          { guildId: member.guild.id, userId: member.id },
          'Goodbye message sent'
        );
      }
    }
  } catch (error) {
    logger.error(
      { error, guildId: member.guild.id, userId: member.id },
      'Failed to send goodbye message'
    );
  }
}

/**
 * Handle auto-role assignment
 */
export async function handleAutoRole(
  member: GuildMember,
  client: BotClient
): Promise<void> {
  const config = getGuildConfig(client.db, member.guild.id);

  if (!config || !config.autorole_enabled || !config.autorole_ids) {
    return;
  }

  try {
    const roleIds = config.autorole_ids.split(',').filter(Boolean);

    if (roleIds.length === 0) {
      return;
    }

    // Delay if configured
    if (config.autorole_delay > 0) {
      await new Promise(resolve => setTimeout(resolve, config.autorole_delay));
    }

    // Add roles
    for (const roleId of roleIds) {
      const role = member.guild.roles.cache.get(roleId);
      if (role) {
        try {
          await member.roles.add(role);
        } catch (error) {
          logger.error(
            { error, guildId: member.guild.id, userId: member.id, roleId },
            'Failed to add auto-role'
          );
        }
      }
    }

    logger.info(
      { guildId: member.guild.id, userId: member.id, roleCount: roleIds.length },
      'Auto-roles assigned'
    );
  } catch (error) {
    logger.error(
      { error, guildId: member.guild.id, userId: member.id },
      'Failed to handle auto-role'
    );
  }
}

/**
 * Parse template variables in message
 */
function parseTemplate(template: string, member: GuildMember): string {
  return template
    .replace(/{user}/g, `<@${member.id}>`)
    .replace(/{username}/g, member.user.username)
    .replace(/{tag}/g, member.user.tag)
    .replace(/{server}/g, member.guild.name)
    .replace(/{membercount}/g, member.guild.memberCount.toString())
    .replace(/{mention}/g, `<@${member.id}>`);
}

/**
 * Generate welcome image with canvas
 */
async function generateWelcomeImage(member: GuildMember): Promise<Buffer> {
  const canvas = createCanvas(800, 300);
  const ctx = canvas.getContext('2d');

  // Background gradient
  const gradient = ctx.createLinearGradient(0, 0, 800, 300);
  gradient.addColorStop(0, '#667eea');
  gradient.addColorStop(1, '#764ba2');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 800, 300);

  // Add overlay pattern
  ctx.fillStyle = 'rgba(0, 0, 0, 0.1)';
  for (let i = 0; i < 20; i++) {
    ctx.beginPath();
    ctx.arc(
      Math.random() * 800,
      Math.random() * 300,
      Math.random() * 50 + 20,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }

  // Draw avatar circle
  const avatarSize = 150;
  const avatarX = 120;
  const avatarY = 150;

  try {
    const avatarURL = member.user.displayAvatarURL({ extension: 'png', size: 256 });
    const avatar = await loadImage(avatarURL);

    // Draw circle mask for avatar
    ctx.save();
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarSize / 2, 0, Math.PI * 2);
    ctx.closePath();
    ctx.clip();

    // Draw avatar
    ctx.drawImage(
      avatar,
      avatarX - avatarSize / 2,
      avatarY - avatarSize / 2,
      avatarSize,
      avatarSize
    );
    ctx.restore();

    // Draw avatar border
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(avatarX, avatarY, avatarSize / 2, 0, Math.PI * 2);
    ctx.stroke();
  } catch (error) {
    logger.error({ error, userId: member.id }, 'Failed to load avatar for welcome image');
  }

  // Draw welcome text
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetX = 2;
  ctx.shadowOffsetY = 2;

  // "Welcome" text
  ctx.font = 'bold 48px Arial, sans-serif';
  ctx.fillText('Welcome!', 280, 100);

  // Username
  ctx.font = 'bold 36px Arial, sans-serif';
  const username = member.user.username;
  const truncatedUsername = username.length > 20 ? username.substring(0, 17) + '...' : username;
  ctx.fillText(truncatedUsername, 280, 150);

  // Member count
  ctx.font = '24px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
  ctx.fillText(`Member #${member.guild.memberCount}`, 280, 190);

  // Server name
  ctx.font = '20px Arial, sans-serif';
  ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
  const serverName = member.guild.name;
  const truncatedServer = serverName.length > 30 ? serverName.substring(0, 27) + '...' : serverName;
  ctx.fillText(truncatedServer, 280, 230);

  return canvas.toBuffer('image/png');
}

/**
 * Log member join event
 */
export async function logMemberJoin(
  member: GuildMember,
  client: BotClient
): Promise<void> {
  const config = getGuildConfig(client.db, member.guild.id);

  if (!config || !config.log_channel_id || !config.log_joins) {
    return;
  }

  try {
    const logChannel = member.guild.channels.cache.get(config.log_channel_id) as TextChannel;
    if (!logChannel) return;

    const embed = new EmbedBuilder()
      .setColor(0x57F287)
      .setTitle('📥 Member Joined')
      .setThumbnail(member.user.displayAvatarURL())
      .addFields(
        { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
        { name: 'Account Created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
        { name: 'Member Count', value: member.guild.memberCount.toString(), inline: true }
      )
      .setFooter({ text: `User ID: ${member.id}` })
      .setTimestamp();

    await logChannel.send({ embeds: [embed] });
  } catch (error) {
    logger.error(
      { error, guildId: member.guild.id, userId: member.id },
      'Failed to log member join'
    );
  }
}

/**
 * Log member leave event
 */
export async function logMemberLeave(
  member: GuildMember,
  client: BotClient
): Promise<void> {
  const config = getGuildConfig(client.db, member.guild.id);

  if (!config || !config.log_channel_id || !config.log_leaves) {
    return;
  }

  try {
    const logChannel = member.guild.channels.cache.get(config.log_channel_id) as TextChannel;
    if (!logChannel) return;

    const joinedAt = member.joinedTimestamp
      ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`
      : 'Unknown';

    const embed = new EmbedBuilder()
      .setColor(0xED4245)
      .setTitle('📤 Member Left')
      .setThumbnail(member.user.displayAvatarURL())
      .addFields(
        { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
        { name: 'Joined', value: joinedAt, inline: true },
        { name: 'Member Count', value: member.guild.memberCount.toString(), inline: true }
      )
      .setFooter({ text: `User ID: ${member.id}` })
      .setTimestamp();

    await logChannel.send({ embeds: [embed] });
  } catch (error) {
    logger.error(
      { error, guildId: member.guild.id, userId: member.id },
      'Failed to log member leave'
    );
  }
}
