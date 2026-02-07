import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  EmbedBuilder,
  TextChannel,
  Role,
} from 'discord.js';
import { Command, BotClient } from '../../types/index.js';
import {
  createReactionRole,
  getGuildReactionRoles,
  deleteReactionRoleById,
} from '../../database/repositories/reactionroles.js';
import { logger } from '../../utils/logger.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('reactionrole')
    .setDescription('Manage reaction roles - bot posts messages users react to for roles')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(subcommand =>
      subcommand
        .setName('post')
        .setDescription('Post a reaction role message')
        .addRoleOption(option =>
          option
            .setName('role')
            .setDescription('Role to give when users react')
            .setRequired(true)
        )
        .addStringOption(option =>
          option
            .setName('emoji')
            .setDescription('Emoji for users to react with (e.g., ✅ or custom emoji)')
            .setRequired(true)
        )
        .addStringOption(option =>
          option
            .setName('title')
            .setDescription('Message title')
            .setRequired(true)
        )
        .addStringOption(option =>
          option
            .setName('description')
            .setDescription('Message description (use \\n for new lines)')
            .setRequired(true)
        )
        .addChannelOption(option =>
          option
            .setName('channel')
            .setDescription('Channel to post in (defaults to current)')
        )
        .addStringOption(option =>
          option
            .setName('color')
            .setDescription('Embed color hex (e.g., #5865F2)')
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('list')
        .setDescription('List all reaction role messages in this server')
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('remove')
        .setDescription('Remove a reaction role by ID')
        .addIntegerOption(option =>
          option
            .setName('id')
            .setDescription('Reaction role ID (from /reactionrole list)')
            .setRequired(true)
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
      case 'post':
        await handlePost(interaction, client);
        break;
      case 'list':
        await handleList(interaction, client);
        break;
      case 'remove':
        await handleRemove(interaction, client);
        break;
    }
  },
};

async function handlePost(
  interaction: ChatInputCommandInteraction,
  client: BotClient
) {
  const role = interaction.options.getRole('role', true) as Role;
  const emoji = interaction.options.getString('emoji', true);
  const title = interaction.options.getString('title', true);
  const description = interaction.options.getString('description', true).replace(/\\n/g, '\n');
  const channelOption = interaction.options.getChannel('channel');
  const channel = (channelOption || interaction.channel) as TextChannel;
  const colorHex = interaction.options.getString('color') || '#5865F2';

  // Parse color
  let color: number;
  try {
    color = parseInt(colorHex.replace('#', ''), 16);
  } catch {
    color = 0x5865F2;
  }

  // Check if bot can manage this role
  const botMember = interaction.guild!.members.me;
  if (!botMember) {
    await interaction.reply({
      content: '❌ Could not fetch bot member.',
      ephemeral: true,
    });
    return;
  }

  if (role.position >= botMember.roles.highest.position) {
    await interaction.reply({
      content: `❌ I cannot assign the role **${role.name}** because it's higher than or equal to my highest role.`,
      ephemeral: true,
    });
    return;
  }

  if (role.managed) {
    await interaction.reply({
      content: `❌ The role **${role.name}** is managed by an integration and cannot be assigned.`,
      ephemeral: true,
    });
    return;
  }

  try {
    // Build the embed
    const embed = new EmbedBuilder()
      .setColor(color)
      .setTitle(title)
      .setDescription(description)
      .addFields({
        name: 'How to get the role',
        value: `React with ${emoji} to receive the **${role.name}** role.\nRemove your reaction to lose the role.`,
      })
      .setFooter({ text: `Role: ${role.name}` })
      .setTimestamp();

    // Send the message
    const message = await channel.send({ embeds: [embed] });

    // Add the reaction to the message
    try {
      await message.react(emoji);
    } catch (emojiError) {
      // If emoji fails, delete the message and report error
      await message.delete().catch(() => {});
      await interaction.reply({
        content: `❌ Invalid emoji: ${emoji}. Use a standard emoji or a custom emoji from this server.`,
        ephemeral: true,
      });
      return;
    }

    // Save to database
    createReactionRole(
      client.db,
      interaction.guild!.id,
      channel.id,
      message.id,
      emoji,
      role.id,
      title,
      description
    );

    await interaction.reply({
      content: `✅ Reaction role posted in ${channel}!\n\nUsers can react with ${emoji} to get the **${role.name}** role.`,
      ephemeral: true,
    });

    logger.info(
      {
        guildId: interaction.guild!.id,
        channelId: channel.id,
        messageId: message.id,
        roleId: role.id,
        emoji,
      },
      'Reaction role message posted'
    );
  } catch (error) {
    logger.error({ error, guildId: interaction.guild!.id }, 'Failed to post reaction role');
    await interaction.reply({
      content: '❌ Failed to post reaction role message. Check bot permissions.',
      ephemeral: true,
    });
  }
}

async function handleList(
  interaction: ChatInputCommandInteraction,
  client: BotClient
) {
  const reactionRoles = getGuildReactionRoles(client.db, interaction.guild!.id);

  if (reactionRoles.length === 0) {
    await interaction.reply({
      content: '📋 No reaction roles configured for this server.\n\nUse `/reactionrole post` to create one.',
      ephemeral: true,
    });
    return;
  }

  const lines = reactionRoles.map(rr => {
    return `**ID ${rr.id}** - ${rr.emoji} → <@&${rr.role_id}>\n  Channel: <#${rr.channel_id}> | Title: ${rr.title || 'N/A'}`;
  });

  const embed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('Reaction Roles')
    .setDescription(lines.join('\n\n'))
    .setFooter({ text: `${reactionRoles.length} reaction role(s)` })
    .setTimestamp();

  await interaction.reply({
    embeds: [embed],
    ephemeral: true,
  });
}

async function handleRemove(
  interaction: ChatInputCommandInteraction,
  client: BotClient
) {
  const id = interaction.options.getInteger('id', true);

  const deleted = deleteReactionRoleById(client.db, id);

  if (deleted) {
    await interaction.reply({
      content: `✅ Reaction role #${id} removed.\n\nNote: The message is still in the channel. Delete it manually if needed.`,
      ephemeral: true,
    });
  } else {
    await interaction.reply({
      content: `❌ Reaction role #${id} not found.`,
      ephemeral: true,
    });
  }
}

export default command;
