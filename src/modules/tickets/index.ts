import {
  Guild,
  GuildMember,
  TextChannel,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  PermissionFlagsBits,
  ChannelType,
  ButtonInteraction,
  ChatInputCommandInteraction,
} from 'discord.js';
import { BotClient } from '../../types/index.js';
import { getGuildConfig } from '../../database/repositories/guild.js';
import {
  createTicket,
  getTicketByChannel,
  getUserOpenTickets,
  updateTicket,
  closeTicket as closeTicketDb,
} from '../../database/repositories/tickets.js';
import { getAndIncrementCounter } from '../../database/repositories/guild.js';
import { isSupport } from '../../utils/permissions.js';
import { logger } from '../../utils/logger.js';

/**
 * Create a new ticket for a user
 */
export async function createUserTicket(
  interaction: ButtonInteraction | ChatInputCommandInteraction,
  guild: Guild,
  member: GuildMember,
  client: BotClient,
  subject?: string
): Promise<void> {
  const config = getGuildConfig(client.db, guild.id);

  if (!config || !config.ticket_enabled) {
    await interaction.reply({
      content: '❌ Tickets are not enabled on this server.',
      ephemeral: true,
    });
    return;
  }

  // Check max open tickets
  const openTickets = getUserOpenTickets(client.db, guild.id, member.id);
  if (openTickets.length >= config.ticket_max_open) {
    await interaction.reply({
      content: `❌ You already have ${openTickets.length} open ticket(s). Please close existing tickets before creating new ones.`,
      ephemeral: true,
    });
    return;
  }

  await interaction.deferReply({ ephemeral: true });

  try {
    // Get ticket number
    const ticketNumber = getAndIncrementCounter(client.db, guild.id, 'tickets');

    // Get category
    const category = config.ticket_category_id
      ? guild.channels.cache.get(config.ticket_category_id)
      : null;

    // Create channel
    const channelName = `ticket-${ticketNumber.toString().padStart(4, '0')}`;
    const channel = await guild.channels.create({
      name: channelName,
      type: ChannelType.GuildText,
      parent: category?.id,
      topic: subject || `Ticket by ${member.user.tag}`,
      permissionOverwrites: [
        {
          id: guild.id,
          deny: [PermissionFlagsBits.ViewChannel],
        },
        {
          id: member.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.AttachFiles,
            PermissionFlagsBits.EmbedLinks,
            PermissionFlagsBits.ReadMessageHistory,
          ],
        },
        {
          id: client.user!.id,
          allow: [
            PermissionFlagsBits.ViewChannel,
            PermissionFlagsBits.SendMessages,
            PermissionFlagsBits.ManageChannels,
            PermissionFlagsBits.ManageMessages,
          ],
        },
      ],
    });

    // Add support role permissions
    if (config.ticket_support_role_ids) {
      const supportRoles = config.ticket_support_role_ids.split(',').filter(Boolean);
      for (const roleId of supportRoles) {
        await channel.permissionOverwrites.create(roleId, {
          ViewChannel: true,
          SendMessages: true,
          AttachFiles: true,
          EmbedLinks: true,
          ReadMessageHistory: true,
        });
      }
    }

    // Create ticket in database
    const ticket = createTicket(
      client.db,
      guild.id,
      channel.id,
      member.id,
      ticketNumber,
      subject
    );

    // Send initial message
    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle(`🎫 Ticket #${ticketNumber}`)
      .setDescription(
        config.ticket_message ||
        `${member}, thank you for creating a ticket.\n\nSupport will be with you shortly. Please describe your issue in detail.`
      )
      .addFields(
        { name: 'Created By', value: `${member.user.tag}`, inline: true },
        { name: 'Status', value: '🟢 Open', inline: true }
      )
      .setFooter({ text: `Ticket ID: ${ticket.id}` })
      .setTimestamp();

    if (subject) {
      embed.addFields({ name: 'Subject', value: subject, inline: false });
    }

    const closeButton = new ButtonBuilder()
      .setCustomId(`ticket_close:${ticket.id}`)
      .setLabel('Close Ticket')
      .setStyle(ButtonStyle.Danger)
      .setEmoji('🔒');

    const claimButton = new ButtonBuilder()
      .setCustomId(`ticket_claim:${ticket.id}`)
      .setLabel('Claim')
      .setStyle(ButtonStyle.Primary)
      .setEmoji('✋');

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(claimButton, closeButton);

    await channel.send({
      content: `${member} | Support: ${config.ticket_support_role_ids ? config.ticket_support_role_ids.split(',').map(id => `<@&${id}>`).join(' ') : 'No support role set'}`,
      embeds: [embed],
      components: [row],
    });

    await interaction.editReply({
      content: `✅ Ticket created! ${channel}`,
    });

    // Log ticket creation
    await logTicketEvent(guild, client, {
      title: '🎫 Ticket Created',
      color: 0x57F287,
      ticket,
      member,
      description: `Ticket #${ticketNumber} created by ${member.user.tag}`,
    });

    logger.info(
      { guildId: guild.id, userId: member.id, ticketId: ticket.id, ticketNumber },
      'Ticket created'
    );
  } catch (error) {
    logger.error({ error, guildId: guild.id, userId: member.id }, 'Failed to create ticket');
    await interaction.editReply({
      content: '❌ Failed to create ticket. Please contact an administrator.',
    });
  }
}

/**
 * Close a ticket
 */
export async function closeTicket(
  interaction: ButtonInteraction | ChatInputCommandInteraction,
  client: BotClient,
  ticketId?: number
): Promise<void> {
  const channel = interaction.channel as TextChannel;
  const guild = interaction.guild!;
  const member = interaction.member as GuildMember;

  // Get ticket from database
  const ticket = ticketId
    ? await import('../../database/repositories/tickets.js').then(m => m.getTicketById(client.db, ticketId))
    : getTicketByChannel(client.db, channel.id);

  if (!ticket || ticket.status === 'closed') {
    await interaction.reply({
      content: '❌ This is not a valid open ticket.',
      ephemeral: true,
    });
    return;
  }

  const config = getGuildConfig(client.db, guild.id);

  // Check permissions
  if (ticket.user_id !== member.id && !isSupport(member, config!)) {
    await interaction.reply({
      content: '❌ Only the ticket owner or support staff can close this ticket.',
      ephemeral: true,
    });
    return;
  }

  await interaction.deferReply();

  try {
    // Close ticket in database
    closeTicketDb(client.db, ticket.id, member.id);

    // Generate transcript if enabled
    let transcriptText = '';
    if (config?.ticket_transcript_enabled) {
      transcriptText = await generateTranscript(channel, ticket);
    }

    // Update ticket message
    const closeEmbed = new EmbedBuilder()
      .setColor(0xED4245)
      .setTitle(`🔒 Ticket #${ticket.ticket_number} - Closed`)
      .setDescription('This ticket has been closed.')
      .addFields(
        { name: 'Closed By', value: `${member.user.tag}`, inline: true },
        { name: 'Status', value: '🔴 Closed', inline: true }
      )
      .setFooter({ text: `Ticket ID: ${ticket.id}` })
      .setTimestamp();

    await interaction.editReply({
      embeds: [closeEmbed],
      content: '✅ Ticket closed. This channel will be deleted in 5 seconds.',
    });

    // Log ticket close
    await logTicketEvent(guild, client, {
      title: '🔒 Ticket Closed',
      color: 0xED4245,
      ticket,
      member,
      description: `Ticket #${ticket.ticket_number} closed by ${member.user.tag}`,
      transcript: transcriptText,
    });

    // Delete channel after delay
    setTimeout(async () => {
      try {
        await channel.delete();
      } catch (error) {
        logger.error({ error, ticketId: ticket.id }, 'Failed to delete ticket channel');
      }
    }, 5000);

    logger.info(
      { guildId: guild.id, ticketId: ticket.id, closedBy: member.id },
      'Ticket closed'
    );
  } catch (error) {
    logger.error({ error, ticketId: ticket.id }, 'Failed to close ticket');
    await interaction.editReply({
      content: '❌ Failed to close ticket.',
    });
  }
}

/**
 * Claim a ticket
 */
export async function claimTicket(
  interaction: ButtonInteraction,
  ticketId: number,
  client: BotClient
): Promise<void> {
  const guild = interaction.guild!;
  const member = interaction.member as GuildMember;
  const config = getGuildConfig(client.db, guild.id);

  // Check if user is support
  if (!isSupport(member, config!)) {
    await interaction.reply({
      content: '❌ Only support staff can claim tickets.',
      ephemeral: true,
    });
    return;
  }

  const { getTicketById } = await import('../../database/repositories/tickets.js');
  const ticket = getTicketById(client.db, ticketId);

  if (!ticket || ticket.status === 'closed') {
    await interaction.reply({
      content: '❌ This ticket is no longer available.',
      ephemeral: true,
    });
    return;
  }

  if (ticket.claimed_by) {
    await interaction.reply({
      content: '❌ This ticket has already been claimed.',
      ephemeral: true,
    });
    return;
  }

  // Claim ticket
  updateTicket(client.db, ticketId, { claimed_by: member.id });

  const embed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setDescription(`✅ ${member} has claimed this ticket.`)
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });

  // Update buttons
  const unclaimButton = new ButtonBuilder()
    .setCustomId(`ticket_unclaim:${ticketId}`)
    .setLabel('Unclaim')
    .setStyle(ButtonStyle.Secondary)
    .setEmoji('🔓');

  const closeButton = new ButtonBuilder()
    .setCustomId(`ticket_close:${ticketId}`)
    .setLabel('Close Ticket')
    .setStyle(ButtonStyle.Danger)
    .setEmoji('🔒');

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(unclaimButton, closeButton);

  if (interaction.message) {
    await interaction.message.edit({ components: [row] });
  }

  logger.info(
    { guildId: guild.id, ticketId, claimedBy: member.id },
    'Ticket claimed'
  );
}

/**
 * Unclaim a ticket
 */
export async function unclaimTicket(
  interaction: ButtonInteraction,
  ticketId: number,
  client: BotClient
): Promise<void> {
  const guild = interaction.guild!;
  const member = interaction.member as GuildMember;
  const config = getGuildConfig(client.db, guild.id);

  const { getTicketById } = await import('../../database/repositories/tickets.js');
  const ticket = getTicketById(client.db, ticketId);

  if (!ticket || ticket.status === 'closed') {
    await interaction.reply({
      content: '❌ This ticket is no longer available.',
      ephemeral: true,
    });
    return;
  }

  // Check if user claimed it or is admin
  if (ticket.claimed_by !== member.id && !isSupport(member, config!)) {
    await interaction.reply({
      content: '❌ You can only unclaim tickets you have claimed.',
      ephemeral: true,
    });
    return;
  }

  // Unclaim ticket
  updateTicket(client.db, ticketId, { claimed_by: null });

  const embed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setDescription(`🔓 ${member} has unclaimed this ticket.`)
    .setTimestamp();

  await interaction.reply({ embeds: [embed] });

  // Update buttons
  const claimButton = new ButtonBuilder()
    .setCustomId(`ticket_claim:${ticketId}`)
    .setLabel('Claim')
    .setStyle(ButtonStyle.Primary)
    .setEmoji('✋');

  const closeButton = new ButtonBuilder()
    .setCustomId(`ticket_close:${ticketId}`)
    .setLabel('Close Ticket')
    .setStyle(ButtonStyle.Danger)
    .setEmoji('🔒');

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(claimButton, closeButton);

  if (interaction.message) {
    await interaction.message.edit({ components: [row] });
  }

  logger.info(
    { guildId: guild.id, ticketId, unclaimedBy: member.id },
    'Ticket unclaimed'
  );
}

/**
 * Add user to ticket
 */
export async function addUserToTicket(
  channel: TextChannel,
  userToAdd: GuildMember
): Promise<boolean> {
  try {
    await channel.permissionOverwrites.create(userToAdd.id, {
      ViewChannel: true,
      SendMessages: true,
      AttachFiles: true,
      EmbedLinks: true,
      ReadMessageHistory: true,
    });

    const embed = new EmbedBuilder()
      .setColor(0x57F287)
      .setDescription(`✅ ${userToAdd} has been added to this ticket.`)
      .setTimestamp();

    await channel.send({ embeds: [embed] });
    return true;
  } catch (error) {
    logger.error({ error, channelId: channel.id, userId: userToAdd.id }, 'Failed to add user to ticket');
    return false;
  }
}

/**
 * Remove user from ticket
 */
export async function removeUserFromTicket(
  channel: TextChannel,
  userToRemove: GuildMember
): Promise<boolean> {
  try {
    await channel.permissionOverwrites.delete(userToRemove.id);

    const embed = new EmbedBuilder()
      .setColor(0xED4245)
      .setDescription(`❌ ${userToRemove} has been removed from this ticket.`)
      .setTimestamp();

    await channel.send({ embeds: [embed] });
    return true;
  } catch (error) {
    logger.error({ error, channelId: channel.id, userId: userToRemove.id }, 'Failed to remove user from ticket');
    return false;
  }
}

/**
 * Generate ticket transcript
 */
async function generateTranscript(
  channel: TextChannel,
  ticket: any
): Promise<string> {
  try {
    const messages = await channel.messages.fetch({ limit: 100 });
    const sortedMessages = Array.from(messages.values()).reverse();

    let transcript = `Ticket #${ticket.ticket_number} Transcript\n`;
    transcript += `Created: ${ticket.created_at}\n`;
    transcript += `Closed: ${ticket.closed_at || 'Now'}\n`;
    transcript += `User: ${ticket.user_id}\n`;
    transcript += `Subject: ${ticket.subject || 'None'}\n`;
    transcript += `\n${'='.repeat(50)}\n\n`;

    for (const message of sortedMessages) {
      const timestamp = message.createdAt.toISOString();
      transcript += `[${timestamp}] ${message.author.tag}: ${message.content}\n`;

      if (message.attachments.size > 0) {
        message.attachments.forEach(att => {
          transcript += `  📎 ${att.url}\n`;
        });
      }
    }

    return transcript;
  } catch (error) {
    logger.error({ error, ticketId: ticket.id }, 'Failed to generate transcript');
    return 'Failed to generate transcript';
  }
}

/**
 * Log ticket event to log channel
 */
async function logTicketEvent(
  guild: Guild,
  client: BotClient,
  options: {
    title: string;
    color: number;
    ticket: any;
    member: GuildMember;
    description: string;
    transcript?: string;
  }
): Promise<void> {
  const config = getGuildConfig(client.db, guild.id);

  if (!config || !config.ticket_log_channel_id || !config.log_tickets) {
    return;
  }

  try {
    const logChannel = guild.channels.cache.get(config.ticket_log_channel_id) as TextChannel;
    if (!logChannel) return;

    const embed = new EmbedBuilder()
      .setColor(options.color)
      .setTitle(options.title)
      .setDescription(options.description)
      .addFields(
        { name: 'Ticket', value: `#${options.ticket.ticket_number}`, inline: true },
        { name: 'User', value: `<@${options.ticket.user_id}>`, inline: true },
        { name: 'Channel', value: `<#${options.ticket.channel_id}>`, inline: true }
      )
      .setFooter({ text: `Ticket ID: ${options.ticket.id}` })
      .setTimestamp();

    if (options.ticket.subject) {
      embed.addFields({ name: 'Subject', value: options.ticket.subject, inline: false });
    }

    await logChannel.send({ embeds: [embed] });

    // Send transcript as file if provided
    if (options.transcript) {
      const buffer = Buffer.from(options.transcript, 'utf-8');
      await logChannel.send({
        content: `📄 Ticket #${options.ticket.ticket_number} Transcript`,
        files: [{
          attachment: buffer,
          name: `ticket-${options.ticket.ticket_number}-transcript.txt`,
        }],
      });
    }
  } catch (error) {
    logger.error({ error, guildId: guild.id }, 'Failed to log ticket event');
  }
}
