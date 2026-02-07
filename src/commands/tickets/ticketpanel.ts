import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  EmbedBuilder,
  ButtonBuilder,
  ButtonStyle,
  ActionRowBuilder,
  TextChannel,
} from 'discord.js';
import { Command, BotClient } from '../../types/index.js';
import { getGuildConfig } from '../../database/repositories/guild.js';
import { createTicketPanel } from '../../database/repositories/tickets.js';
import { logger } from '../../utils/logger.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('ticketpanel')
    .setDescription('Manage ticket creation panels')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(subcommand =>
      subcommand
        .setName('send')
        .setDescription('Send a ticket creation panel')
        .addChannelOption(option =>
          option
            .setName('channel')
            .setDescription('Channel to send the panel (defaults to current channel)')
        )
        .addStringOption(option =>
          option
            .setName('title')
            .setDescription('Panel title')
        )
        .addStringOption(option =>
          option
            .setName('description')
            .setDescription('Panel description')
        )
        .addStringOption(option =>
          option
            .setName('button_label')
            .setDescription('Button label')
        )
        .addStringOption(option =>
          option
            .setName('button_emoji')
            .setDescription('Button emoji (e.g., 🎫)')
        )
    ),

  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guild) {
      await interaction.reply({
        content: '❌ This command can only be used in a server.',
        ephemeral: true,
      });
      return;
    }

    const client = interaction.client as BotClient;
    const config = getGuildConfig(client.db, interaction.guild.id);

    if (!config || !config.ticket_enabled) {
      await interaction.reply({
        content: '❌ Tickets are not enabled on this server. Use `/setup tickets` first.',
        ephemeral: true,
      });
      return;
    }

    const subcommand = interaction.options.getSubcommand();

    if (subcommand === 'send') {
      await handleSend(interaction, client);
    }
  },
};

async function handleSend(
  interaction: ChatInputCommandInteraction,
  client: BotClient
) {
  const channelOption = interaction.options.getChannel('channel');
  const channel = (channelOption || interaction.channel) as TextChannel;

  const title = interaction.options.getString('title') || 'Support Tickets';
  const description = interaction.options.getString('description') ||
    'Need help? Click the button below to create a support ticket.\n\n' +
    'Our staff will assist you as soon as possible.';
  const buttonLabel = interaction.options.getString('button_label') || 'Create Ticket';
  const buttonEmoji = interaction.options.getString('button_emoji') || '🎫';

  try {
    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle(title)
      .setDescription(description)
      .addFields(
        { name: 'How it works', value: '1️⃣ Click the button below\n2️⃣ A private channel will be created\n3️⃣ Describe your issue\n4️⃣ Wait for support', inline: false }
      )
      .setFooter({ text: 'Support tickets are private and only visible to you and staff' })
      .setTimestamp();

    const button = new ButtonBuilder()
      .setCustomId('ticket_create')
      .setLabel(buttonLabel)
      .setStyle(ButtonStyle.Primary)
      .setEmoji(buttonEmoji);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(button);

    const message = await channel.send({
      embeds: [embed],
      components: [row],
    });

    // Save panel to database
    createTicketPanel(
      client.db,
      interaction.guild!.id,
      channel.id,
      message.id,
      title,
      description,
      buttonLabel,
      buttonEmoji
    );

    await interaction.reply({
      content: `✅ Ticket panel sent to ${channel}!`,
      ephemeral: true,
    });

    logger.info(
      { guildId: interaction.guild!.id, channelId: channel.id, messageId: message.id },
      'Ticket panel created'
    );
  } catch (error) {
    logger.error({ error, guildId: interaction.guild!.id }, 'Failed to send ticket panel');
    await interaction.reply({
      content: '❌ Failed to send ticket panel. Check bot permissions.',
      ephemeral: true,
    });
  }
}

export default command;
