import {
  GuildMember,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  AttachmentBuilder,
  TextChannel,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ButtonInteraction,
  ModalSubmitInteraction,
} from 'discord.js';
import { BotClient } from '../../types/index.js';
import { generateCaptcha, generateMathCaptcha } from './captcha.js';
import { getGuildConfig } from '../../database/repositories/guild.js';
import {
  createVerificationSession,
  getVerificationSession,
  updateVerificationSession,
  deleteVerificationSession,
  getActiveUserSession,
} from '../../database/repositories/verification.js';
import { verifyCaptcha } from '../../utils/crypto.js';
import { canManageRole } from '../../utils/permissions.js';
import { logger } from '../../utils/logger.js';

/**
 * Start verification process for a member
 */
export async function startVerification(
  member: GuildMember,
  client: BotClient
): Promise<void> {
  const config = getGuildConfig(client.db, member.guild.id);
  if (!config || !config.verification_enabled) {
    return;
  }

  try {
    // Check if user already has an active session
    const existingSession = getActiveUserSession(client.db, member.guild.id, member.id);
    if (existingSession) {
      // Check if they're on cooldown
      if (existingSession.cooldown_until) {
        const cooldownEnd = new Date(existingSession.cooldown_until).getTime();
        if (Date.now() < cooldownEnd) {
          const remainingMs = cooldownEnd - Date.now();
          const remainingMin = Math.ceil(remainingMs / 60000);

          await member.send({
            content: `⏳ You're on cooldown. Please wait ${remainingMin} more minute(s) before trying again.`,
          }).catch(() => {});
          return;
        }
      }

      // Delete old session if not on cooldown
      deleteVerificationSession(client.db, existingSession.id);
    }

    // Generate captcha
    const captcha = config.captcha_type === 'math'
      ? generateMathCaptcha()
      : generateCaptcha(config.captcha_length);

    // Create verification session
    const session = createVerificationSession(
      client.db,
      member.guild.id,
      member.id,
      captcha.hash,
      captcha.salt,
      config.captcha_attempts,
      config.captcha_timeout
    );

    // Send captcha to user
    await sendCaptchaMessage(member, captcha.buffer, session.id, config.captcha_type);

    logger.info(
      { guildId: member.guild.id, userId: member.id, sessionId: session.id },
      'Verification started'
    );
  } catch (error) {
    logger.error({ error, guildId: member.guild.id, userId: member.id }, 'Failed to start verification');
    throw error;
  }
}

/**
 * Send captcha image to user
 */
async function sendCaptchaMessage(
  member: GuildMember,
  imageBuffer: Buffer,
  sessionId: string,
  captchaType: string
): Promise<void> {
  const attachment = new AttachmentBuilder(imageBuffer, { name: 'captcha.png' });

  const embed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('🔒 Verification Required')
    .setDescription(
      captchaType === 'math'
        ? 'Solve the math problem shown in the image below.'
        : 'Enter the code shown in the image below to verify you\'re human.'
    )
    .setImage('attachment://captcha.png')
    .setFooter({ text: 'This verification will expire in 5 minutes.' })
    .setTimestamp();

  const answerButton = new ButtonBuilder()
    .setCustomId(`verify_answer:${sessionId}`)
    .setLabel('Enter Answer')
    .setStyle(ButtonStyle.Primary)
    .setEmoji('✍️');

  const refreshButton = new ButtonBuilder()
    .setCustomId(`verify_refresh:${sessionId}`)
    .setLabel('New Captcha')
    .setStyle(ButtonStyle.Secondary)
    .setEmoji('🔄');

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(answerButton, refreshButton);

  try {
    await member.send({
      embeds: [embed],
      files: [attachment],
      components: [row],
    });
  } catch (error) {
    // If DM fails, try to notify in verification channel
    const client = member.client as BotClient;
    const config = getGuildConfig(client.db, member.guild.id);
    if (config?.verification_channel_id) {
      const channel = member.guild.channels.cache.get(config.verification_channel_id) as TextChannel;
      if (channel) {
        await channel.send({
          content: `${member}, please enable DMs to complete verification.`,
        });
      }
    }
    throw new Error('Could not send DM to user');
  }
}

/**
 * Handle verification answer button click
 */
export async function handleVerificationAnswer(
  interaction: ButtonInteraction,
  sessionId: string,
  client: BotClient
): Promise<void> {
  const session = getVerificationSession(client.db, sessionId);

  if (!session) {
    await interaction.reply({
      content: '❌ Verification session not found or expired.',
      ephemeral: true,
    });
    return;
  }

  if (session.status !== 'pending') {
    await interaction.reply({
      content: '❌ This verification session is no longer active.',
      ephemeral: true,
    });
    return;
  }

  // Check if expired
  if (new Date(session.expires_at).getTime() < Date.now()) {
    updateVerificationSession(client.db, sessionId, { status: 'expired' });
    await interaction.reply({
      content: '❌ Verification session expired. Please request a new one.',
      ephemeral: true,
    });
    return;
  }

  // Show modal for answer input
  const modal = new ModalBuilder()
    .setCustomId(`verify_modal:${sessionId}`)
    .setTitle('Verification');

  const answerInput = new TextInputBuilder()
    .setCustomId('answer')
    .setLabel('Enter your answer')
    .setStyle(TextInputStyle.Short)
    .setRequired(true)
    .setMaxLength(20);

  const row = new ActionRowBuilder<TextInputBuilder>().addComponents(answerInput);
  modal.addComponents(row);

  await interaction.showModal(modal);
}

/**
 * Handle verification modal submission
 */
export async function handleVerificationSubmit(
  interaction: ModalSubmitInteraction,
  sessionId: string,
  client: BotClient
): Promise<void> {
  const session = getVerificationSession(client.db, sessionId);

  if (!session || session.status !== 'pending') {
    await interaction.reply({
      content: '❌ Verification session not found or expired.',
      ephemeral: true,
    });
    return;
  }

  const answer = interaction.fields.getTextInputValue('answer').trim();

  // Verify answer
  const isCorrect = verifyCaptcha(answer, session.captcha_answer_hash, session.captcha_salt);

  if (isCorrect) {
    // Mark session as completed
    updateVerificationSession(client.db, sessionId, { status: 'completed' });

    // Grant verified role
    const guild = interaction.guild || client.guilds.cache.get(session.guild_id);
    if (guild) {
      const member = await guild.members.fetch(session.user_id).catch(() => null);
      if (member) {
        await grantVerifiedRole(member, client);
      }
    }

    await interaction.reply({
      content: '✅ Verification successful! You now have access to the server.',
      ephemeral: true,
    });

    logger.info(
      { guildId: session.guild_id, userId: session.user_id, sessionId },
      'Verification completed successfully'
    );
  } else {
    // Decrement attempts
    const remainingAttempts = session.attempts_remaining - 1;

    if (remainingAttempts <= 0) {
      // Out of attempts
      const config = getGuildConfig(client.db, session.guild_id);
      const cooldownUntil = new Date(Date.now() + (config?.captcha_cooldown || 600000)).toISOString();

      updateVerificationSession(client.db, sessionId, {
        status: 'failed',
        attempts_remaining: 0,
        cooldown_until: cooldownUntil,
      });

      const cooldownMin = Math.ceil((config?.captcha_cooldown || 600000) / 60000);

      await interaction.reply({
        content: `❌ Verification failed. You have no attempts remaining.\n\nYou can try again in ${cooldownMin} minutes.`,
        ephemeral: true,
      });

      // Kick user if configured
      if (config?.kick_on_fail) {
        const guild = interaction.guild || client.guilds.cache.get(session.guild_id);
        if (guild) {
          const member = await guild.members.fetch(session.user_id).catch(() => null);
          if (member) {
            await member.kick('Failed verification').catch(() => {});
          }
        }
      }

      logger.warn(
        { guildId: session.guild_id, userId: session.user_id, sessionId },
        'Verification failed - no attempts remaining'
      );
    } else {
      // Update attempts
      updateVerificationSession(client.db, sessionId, {
        attempts_remaining: remainingAttempts,
      });

      await interaction.reply({
        content: `❌ Incorrect answer. You have ${remainingAttempts} attempt(s) remaining.`,
        ephemeral: true,
      });

      logger.info(
        { guildId: session.guild_id, userId: session.user_id, sessionId, remainingAttempts },
        'Incorrect verification attempt'
      );
    }
  }
}

/**
 * Handle refresh captcha button
 */
export async function handleVerificationRefresh(
  interaction: ButtonInteraction,
  sessionId: string,
  client: BotClient
): Promise<void> {
  const session = getVerificationSession(client.db, sessionId);

  if (!session || session.status !== 'pending') {
    await interaction.reply({
      content: '❌ Verification session not found or expired.',
      ephemeral: true,
    });
    return;
  }

  const config = getGuildConfig(client.db, session.guild_id);
  if (!config) {
    await interaction.reply({
      content: '❌ Guild configuration not found.',
      ephemeral: true,
    });
    return;
  }

  // Generate new captcha
  const captcha = config.captcha_type === 'math'
    ? generateMathCaptcha()
    : generateCaptcha(config.captcha_length);

  // Update session with new captcha
  updateVerificationSession(client.db, sessionId, {
    captcha_answer_hash: captcha.hash,
    captcha_salt: captcha.salt,
  });

  // Send new captcha
  const attachment = new AttachmentBuilder(captcha.buffer, { name: 'captcha.png' });

  const embed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('🔒 New Captcha Generated')
    .setDescription(
      config.captcha_type === 'math'
        ? 'Solve the math problem shown in the image below.'
        : 'Enter the code shown in the image below.'
    )
    .setImage('attachment://captcha.png')
    .setTimestamp();

  await interaction.reply({
    embeds: [embed],
    files: [attachment],
    ephemeral: true,
  });

  logger.info({ sessionId }, 'Captcha refreshed');
}

/**
 * Grant verified role to member
 */
async function grantVerifiedRole(member: GuildMember, client: BotClient): Promise<void> {
  const config = getGuildConfig(client.db, member.guild.id);
  if (!config) return;

  try {
    // Add verified role
    if (config.verified_role_id) {
      if (canManageRole(member.guild, config.verified_role_id)) {
        await member.roles.add(config.verified_role_id);
      }
    }

    // Remove unverified role
    if (config.unverified_role_id) {
      if (canManageRole(member.guild, config.unverified_role_id)) {
        await member.roles.remove(config.unverified_role_id);
      }
    }

    // Log to verification channel
    if (config.log_channel_id && config.log_verification) {
      const logChannel = member.guild.channels.cache.get(config.log_channel_id) as TextChannel;
      if (logChannel) {
        const logEmbed = new EmbedBuilder()
          .setColor(0x57F287)
          .setTitle('✅ Member Verified')
          .setDescription(`${member} has completed verification.`)
          .addFields(
            { name: 'User', value: `${member.user.tag} (${member.id})`, inline: true },
            { name: 'Account Created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true }
          )
          .setThumbnail(member.user.displayAvatarURL())
          .setTimestamp();

        await logChannel.send({ embeds: [logEmbed] });
      }
    }
  } catch (error) {
    logger.error({ error, guildId: member.guild.id, userId: member.id }, 'Failed to grant verified role');
  }
}
