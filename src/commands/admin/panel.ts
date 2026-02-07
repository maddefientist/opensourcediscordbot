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
import { createVerificationPanel } from '../../database/repositories/panels.js';
import { logger } from '../../utils/logger.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('panel')
    .setDescription('Manage bot panels (rules, verification, welcome)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(subcommand =>
      subcommand
        .setName('rules')
        .setDescription('Post a rules panel')
        .addStringOption(option =>
          option
            .setName('description')
            .setDescription('Rules content (use \\n for new lines)')
            .setRequired(true)
        )
        .addChannelOption(option =>
          option
            .setName('channel')
            .setDescription('Channel to send the panel (defaults to current channel)')
        )
        .addStringOption(option =>
          option
            .setName('title')
            .setDescription('Panel title (default: "Server Rules")')
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('verify')
        .setDescription('Post a verification panel with button')
        .addChannelOption(option =>
          option
            .setName('channel')
            .setDescription('Channel to send the panel (defaults to current channel)')
        )
        .addStringOption(option =>
          option
            .setName('title')
            .setDescription('Panel title (default: "Verification Required")')
        )
        .addStringOption(option =>
          option
            .setName('description')
            .setDescription('Panel description')
        )
        .addStringOption(option =>
          option
            .setName('button_label')
            .setDescription('Button label (default: "Verify")')
        )
        .addStringOption(option =>
          option
            .setName('button_emoji')
            .setDescription('Button emoji (e.g., ✅)')
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('welcome')
        .setDescription('Post a welcome info panel')
        .addStringOption(option =>
          option
            .setName('description')
            .setDescription('Welcome message content (use \\n for new lines)')
            .setRequired(true)
        )
        .addChannelOption(option =>
          option
            .setName('channel')
            .setDescription('Channel to send the panel (defaults to current channel)')
        )
        .addStringOption(option =>
          option
            .setName('title')
            .setDescription('Panel title (default: "Welcome!")')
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
    const subcommand = interaction.options.getSubcommand();

    switch (subcommand) {
      case 'rules':
        await handleRules(interaction);
        break;
      case 'verify':
        await handleVerify(interaction, client);
        break;
      case 'welcome':
        await handleWelcome(interaction);
        break;
    }
  },
};

async function handleRules(
  interaction: ChatInputCommandInteraction
) {
  const channelOption = interaction.options.getChannel('channel');
  const channel = (channelOption || interaction.channel) as TextChannel;

  const title = interaction.options.getString('title') || 'Server Rules';
  const description = interaction.options.getString('description', true)
    .replace(/\\n/g, '\n');

  try {
    const embed = new EmbedBuilder()
      .setColor(0xED4245)
      .setTitle(title)
      .setDescription(description)
      .setFooter({ text: 'Please read and follow all server rules' })
      .setTimestamp();

    const message = await channel.send({ embeds: [embed] });

    await interaction.reply({
      content: `✅ Rules panel posted to ${channel}!`,
      ephemeral: true,
    });

    logger.info(
      { guildId: interaction.guild!.id, channelId: channel.id, messageId: message.id },
      'Rules panel created'
    );
  } catch (error) {
    logger.error({ error, guildId: interaction.guild!.id }, 'Failed to send rules panel');
    await interaction.reply({
      content: '❌ Failed to send rules panel. Check bot permissions.',
      ephemeral: true,
    });
  }
}

async function handleVerify(
  interaction: ChatInputCommandInteraction,
  client: BotClient
) {
  const config = getGuildConfig(client.db, interaction.guild!.id);

  if (!config || !config.verification_enabled) {
    await interaction.reply({
      content: '❌ Verification is not enabled on this server. Use `/setup verification` first.',
      ephemeral: true,
    });
    return;
  }

  const channelOption = interaction.options.getChannel('channel');
  const channel = (channelOption || interaction.channel) as TextChannel;

  const title = interaction.options.getString('title') || 'Verification Required';
  const description = interaction.options.getString('description') ||
    'To access the server, you must complete verification.\n\n' +
    'Click the button below to start the verification process. You will receive a DM with a captcha to solve.';
  const buttonLabel = interaction.options.getString('button_label') || 'Verify';
  const buttonEmoji = interaction.options.getString('button_emoji') || '✅';

  try {
    const embed = new EmbedBuilder()
      .setColor(0x57F287)
      .setTitle(title)
      .setDescription(description)
      .addFields(
        { name: 'How it works', value: '1️⃣ Click the button below\n2️⃣ Check your DMs\n3️⃣ Complete the captcha\n4️⃣ Get verified!', inline: false }
      )
      .setFooter({ text: 'Make sure your DMs are open to receive the verification' })
      .setTimestamp();

    const button = new ButtonBuilder()
      .setCustomId('verify_button')
      .setLabel(buttonLabel)
      .setStyle(ButtonStyle.Success)
      .setEmoji(buttonEmoji);

    const row = new ActionRowBuilder<ButtonBuilder>().addComponents(button);

    const message = await channel.send({
      embeds: [embed],
      components: [row],
    });

    // Save panel to database
    createVerificationPanel(
      client.db,
      interaction.guild!.id,
      channel.id,
      message.id
    );

    await interaction.reply({
      content: `✅ Verification panel posted to ${channel}!`,
      ephemeral: true,
    });

    logger.info(
      { guildId: interaction.guild!.id, channelId: channel.id, messageId: message.id },
      'Verification panel created'
    );
  } catch (error) {
    logger.error({ error, guildId: interaction.guild!.id }, 'Failed to send verification panel');
    await interaction.reply({
      content: '❌ Failed to send verification panel. Check bot permissions.',
      ephemeral: true,
    });
  }
}

async function handleWelcome(
  interaction: ChatInputCommandInteraction
) {
  const channelOption = interaction.options.getChannel('channel');
  const channel = (channelOption || interaction.channel) as TextChannel;

  const title = interaction.options.getString('title') || 'Welcome!';
  const description = interaction.options.getString('description', true)
    .replace(/\\n/g, '\n');

  try {
    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle(title)
      .setDescription(description)
      .setFooter({ text: 'We\'re glad to have you here!' })
      .setTimestamp();

    if (interaction.guild!.iconURL()) {
      embed.setThumbnail(interaction.guild!.iconURL()!);
    }

    const message = await channel.send({ embeds: [embed] });

    await interaction.reply({
      content: `✅ Welcome panel posted to ${channel}!`,
      ephemeral: true,
    });

    logger.info(
      { guildId: interaction.guild!.id, channelId: channel.id, messageId: message.id },
      'Welcome panel created'
    );
  } catch (error) {
    logger.error({ error, guildId: interaction.guild!.id }, 'Failed to send welcome panel');
    await interaction.reply({
      content: '❌ Failed to send welcome panel. Check bot permissions.',
      ephemeral: true,
    });
  }
}

export default command;
