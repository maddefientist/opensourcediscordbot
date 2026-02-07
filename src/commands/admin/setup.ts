import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  PermissionFlagsBits,
  EmbedBuilder,
  ChannelType,
} from 'discord.js';
import { Command, BotClient } from '../../types/index.js';
import { ensureGuildConfig, updateGuildConfig } from '../../database/repositories/guild.js';
import { logger } from '../../utils/logger.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Configure bot settings for your server')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator)
    .addSubcommand(subcommand =>
      subcommand
        .setName('verification')
        .setDescription('Configure verification system')
        .addBooleanOption(option =>
          option
            .setName('enabled')
            .setDescription('Enable or disable verification')
            .setRequired(true)
        )
        .addChannelOption(option =>
          option
            .setName('channel')
            .setDescription('Verification channel where users can verify')
            .addChannelTypes(ChannelType.GuildText)
        )
        .addRoleOption(option =>
          option
            .setName('verified_role')
            .setDescription('Role to give after verification')
        )
        .addRoleOption(option =>
          option
            .setName('unverified_role')
            .setDescription('Role to give before verification')
        )
        .addStringOption(option =>
          option
            .setName('captcha_type')
            .setDescription('Type of captcha to use')
            .addChoices(
              { name: 'Image (Alphanumeric)', value: 'image' },
              { name: 'Math Problem', value: 'math' }
            )
        )
        .addIntegerOption(option =>
          option
            .setName('attempts')
            .setDescription('Number of attempts allowed (1-10)')
            .setMinValue(1)
            .setMaxValue(10)
        )
        .addBooleanOption(option =>
          option
            .setName('kick_on_fail')
            .setDescription('Kick user if they fail verification')
        )
        .addBooleanOption(option =>
          option
            .setName('dm_on_join')
            .setDescription('Send verification DM automatically when users join')
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('welcome')
        .setDescription('Configure welcome and goodbye messages')
        .addBooleanOption(option =>
          option
            .setName('enabled')
            .setDescription('Enable or disable welcome messages')
            .setRequired(true)
        )
        .addChannelOption(option =>
          option
            .setName('channel')
            .setDescription('Channel for welcome messages')
            .addChannelTypes(ChannelType.GuildText)
        )
        .addStringOption(option =>
          option
            .setName('message')
            .setDescription('Welcome message (use {user}, {username}, {server}, {membercount})')
        )
        .addBooleanOption(option =>
          option
            .setName('image')
            .setDescription('Generate welcome image with user avatar')
        )
        .addBooleanOption(option =>
          option
            .setName('dm_enabled')
            .setDescription('Send welcome message via DM')
        )
        .addStringOption(option =>
          option
            .setName('dm_message')
            .setDescription('DM welcome message (use template variables)')
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('goodbye')
        .setDescription('Configure goodbye messages')
        .addBooleanOption(option =>
          option
            .setName('enabled')
            .setDescription('Enable or disable goodbye messages')
            .setRequired(true)
        )
        .addChannelOption(option =>
          option
            .setName('channel')
            .setDescription('Channel for goodbye messages')
            .addChannelTypes(ChannelType.GuildText)
        )
        .addStringOption(option =>
          option
            .setName('message')
            .setDescription('Goodbye message (use {user}, {username}, {server}, {membercount})')
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('autorole')
        .setDescription('Configure automatic role assignment')
        .addBooleanOption(option =>
          option
            .setName('enabled')
            .setDescription('Enable or disable auto-role')
            .setRequired(true)
        )
        .addRoleOption(option =>
          option
            .setName('role1')
            .setDescription('Role to assign automatically')
        )
        .addRoleOption(option =>
          option
            .setName('role2')
            .setDescription('Additional role (optional)')
        )
        .addRoleOption(option =>
          option
            .setName('role3')
            .setDescription('Additional role (optional)')
        )
        .addIntegerOption(option =>
          option
            .setName('delay')
            .setDescription('Delay before assigning roles (seconds)')
            .setMinValue(0)
            .setMaxValue(3600)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('tickets')
        .setDescription('Configure support ticket system')
        .addBooleanOption(option =>
          option
            .setName('enabled')
            .setDescription('Enable or disable tickets')
            .setRequired(true)
        )
        .addChannelOption(option =>
          option
            .setName('category')
            .setDescription('Category for ticket channels')
            .addChannelTypes(ChannelType.GuildCategory)
        )
        .addChannelOption(option =>
          option
            .setName('log_channel')
            .setDescription('Channel for ticket logs')
            .addChannelTypes(ChannelType.GuildText)
        )
        .addRoleOption(option =>
          option
            .setName('support_role1')
            .setDescription('Support role with access to tickets')
        )
        .addRoleOption(option =>
          option
            .setName('support_role2')
            .setDescription('Additional support role (optional)')
        )
        .addIntegerOption(option =>
          option
            .setName('max_open')
            .setDescription('Max open tickets per user (1-10)')
            .setMinValue(1)
            .setMaxValue(10)
        )
        .addBooleanOption(option =>
          option
            .setName('transcripts')
            .setDescription('Generate transcripts when tickets close')
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('logging')
        .setDescription('Configure audit logging')
        .addChannelOption(option =>
          option
            .setName('channel')
            .setDescription('Log channel')
            .addChannelTypes(ChannelType.GuildText)
            .setRequired(true)
        )
        .addBooleanOption(option =>
          option
            .setName('joins')
            .setDescription('Log member joins')
        )
        .addBooleanOption(option =>
          option
            .setName('leaves')
            .setDescription('Log member leaves')
        )
        .addBooleanOption(option =>
          option
            .setName('verification')
            .setDescription('Log verification events')
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('view')
        .setDescription('View current bot configuration')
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
    const subcommand = interaction.options.data[0].name;

    switch (subcommand) {
      case 'verification':
        await setupVerification(interaction, client);
        break;
      case 'welcome':
        await setupWelcome(interaction, client);
        break;
      case 'goodbye':
        await setupGoodbye(interaction, client);
        break;
      case 'autorole':
        await setupAutorole(interaction, client);
        break;
      case 'tickets':
        await setupTickets(interaction, client);
        break;
      case 'logging':
        await setupLogging(interaction, client);
        break;
      case 'view':
        await viewConfig(interaction, client);
        break;
      default:
        await interaction.reply({
          content: '❌ Unknown subcommand.',
          ephemeral: true,
        });
    }
  },
};

async function setupVerification(interaction: ChatInputCommandInteraction, client: BotClient) {
  await interaction.deferReply({ ephemeral: true });

  const guildId = interaction.guild!.id;
  ensureGuildConfig(client.db, guildId);

  const enabled = interaction.options.get('enabled')?.value as boolean;
  const channel = interaction.options.get('channel')?.channel;
  const verifiedRole = interaction.options.get('verified_role')?.role;
  const unverifiedRole = interaction.options.get('unverified_role')?.role;
  const captchaType = interaction.options.get('captcha_type')?.value as string | undefined;
  const attempts = interaction.options.get('attempts')?.value as number | undefined;
  const kickOnFail = interaction.options.get('kick_on_fail')?.value as boolean | undefined;
  const dmOnJoin = interaction.options.get('dm_on_join')?.value as boolean | undefined;

  const updates: any = {
    verification_enabled: enabled ? 1 : 0,
  };

  if (channel) updates.verification_channel_id = channel.id;
  if (verifiedRole) updates.verified_role_id = verifiedRole.id;
  if (unverifiedRole) updates.unverified_role_id = unverifiedRole.id;
  if (captchaType) updates.captcha_type = captchaType;
  if (attempts !== undefined) updates.captcha_attempts = attempts;
  if (kickOnFail !== undefined) updates.kick_on_fail = kickOnFail ? 1 : 0;
  if (dmOnJoin !== undefined) updates.dm_on_join = dmOnJoin ? 1 : 0;

  updateGuildConfig(client.db, guildId, updates);

  const embed = new EmbedBuilder()
    .setColor(0x57F287)
    .setTitle('✅ Verification Configured')
    .setDescription(`Verification has been ${enabled ? 'enabled' : 'disabled'}.`)
    .addFields(
      { name: 'Status', value: enabled ? '🟢 Enabled' : '🔴 Disabled', inline: true },
      {
        name: 'Channel',
        value: channel ? `<#${channel.id}>` : 'Not set',
        inline: true,
      },
      {
        name: 'Verified Role',
        value: verifiedRole ? `<@&${verifiedRole.id}>` : 'Not set',
        inline: true,
      },
      {
        name: 'Unverified Role',
        value: unverifiedRole ? `<@&${unverifiedRole.id}>` : 'Not set',
        inline: true,
      },
      {
        name: 'Captcha Type',
        value: captchaType || 'image',
        inline: true,
      },
      {
        name: 'Attempts',
        value: attempts?.toString() || '3',
        inline: true,
      }
    )
    .setFooter({ text: 'Use /setup view to see all settings' })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });

  logger.info(
    { guildId, updates },
    'Verification configuration updated'
  );
}

async function setupWelcome(interaction: ChatInputCommandInteraction, client: BotClient) {
  await interaction.deferReply({ ephemeral: true });

  const guildId = interaction.guild!.id;
  ensureGuildConfig(client.db, guildId);

  const enabled = interaction.options.get('enabled')?.value as boolean;
  const channel = interaction.options.get('channel')?.channel;
  const message = interaction.options.get('message')?.value as string | undefined;
  const image = interaction.options.get('image')?.value as boolean | undefined;
  const dmEnabled = interaction.options.get('dm_enabled')?.value as boolean | undefined;
  const dmMessage = interaction.options.get('dm_message')?.value as string | undefined;

  const updates: any = {
    welcome_enabled: enabled ? 1 : 0,
  };

  if (channel) updates.welcome_channel_id = channel.id;
  if (message) updates.welcome_message = message;
  if (image !== undefined) updates.welcome_image_enabled = image ? 1 : 0;
  if (dmEnabled !== undefined) updates.welcome_dm_enabled = dmEnabled ? 1 : 0;
  if (dmMessage) updates.welcome_dm_message = dmMessage;

  updateGuildConfig(client.db, guildId, updates);

  const embed = new EmbedBuilder()
    .setColor(0x57F287)
    .setTitle('✅ Welcome Configured')
    .setDescription(`Welcome messages have been ${enabled ? 'enabled' : 'disabled'}.`)
    .addFields(
      { name: 'Status', value: enabled ? '🟢 Enabled' : '🔴 Disabled', inline: true },
      {
        name: 'Channel',
        value: channel ? `<#${channel.id}>` : 'Not set',
        inline: true,
      },
      {
        name: 'Welcome Image',
        value: image ? '✅ Enabled' : '❌ Disabled',
        inline: true,
      },
      {
        name: 'DM Welcome',
        value: dmEnabled ? '✅ Enabled' : '❌ Disabled',
        inline: true,
      }
    )
    .setFooter({ text: 'Template variables: {user}, {username}, {server}, {membercount}' })
    .setTimestamp();

  if (message) {
    embed.addFields({ name: 'Message Preview', value: message, inline: false });
  }

  await interaction.editReply({ embeds: [embed] });

  logger.info({ guildId, updates }, 'Welcome configuration updated');
}

async function setupGoodbye(interaction: ChatInputCommandInteraction, client: BotClient) {
  await interaction.deferReply({ ephemeral: true });

  const guildId = interaction.guild!.id;
  ensureGuildConfig(client.db, guildId);

  const enabled = interaction.options.get('enabled')?.value as boolean;
  const channel = interaction.options.get('channel')?.channel;
  const message = interaction.options.get('message')?.value as string | undefined;

  const updates: any = {
    goodbye_enabled: enabled ? 1 : 0,
  };

  if (channel) updates.goodbye_channel_id = channel.id;
  if (message) updates.goodbye_message = message;

  updateGuildConfig(client.db, guildId, updates);

  const embed = new EmbedBuilder()
    .setColor(0x57F287)
    .setTitle('✅ Goodbye Configured')
    .setDescription(`Goodbye messages have been ${enabled ? 'enabled' : 'disabled'}.`)
    .addFields(
      { name: 'Status', value: enabled ? '🟢 Enabled' : '🔴 Disabled', inline: true },
      {
        name: 'Channel',
        value: channel ? `<#${channel.id}>` : 'Not set',
        inline: true,
      }
    )
    .setFooter({ text: 'Template variables: {user}, {username}, {server}, {membercount}' })
    .setTimestamp();

  if (message) {
    embed.addFields({ name: 'Message Preview', value: message, inline: false });
  }

  await interaction.editReply({ embeds: [embed] });

  logger.info({ guildId, updates }, 'Goodbye configuration updated');
}

async function setupAutorole(interaction: ChatInputCommandInteraction, client: BotClient) {
  await interaction.deferReply({ ephemeral: true });

  const guildId = interaction.guild!.id;
  ensureGuildConfig(client.db, guildId);

  const enabled = interaction.options.get('enabled')?.value as boolean;
  const role1 = interaction.options.get('role1')?.role;
  const role2 = interaction.options.get('role2')?.role;
  const role3 = interaction.options.get('role3')?.role;
  const delay = interaction.options.get('delay')?.value as number | undefined;

  const roles = [role1, role2, role3].filter(Boolean);
  const roleIds = roles.map(r => r!.id).join(',');

  const updates: any = {
    autorole_enabled: enabled ? 1 : 0,
  };

  if (roles.length > 0) updates.autorole_ids = roleIds;
  if (delay !== undefined) updates.autorole_delay = delay * 1000; // Convert to milliseconds

  updateGuildConfig(client.db, guildId, updates);

  const embed = new EmbedBuilder()
    .setColor(0x57F287)
    .setTitle('✅ Auto-Role Configured')
    .setDescription(`Auto-role has been ${enabled ? 'enabled' : 'disabled'}.`)
    .addFields(
      { name: 'Status', value: enabled ? '🟢 Enabled' : '🔴 Disabled', inline: true },
      {
        name: 'Roles',
        value: roles.length > 0 ? roles.map(r => `<@&${r!.id}>`).join('\n') : 'None set',
        inline: true,
      },
      {
        name: 'Delay',
        value: delay !== undefined ? `${delay} seconds` : '0 seconds (immediate)',
        inline: true,
      }
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });

  logger.info({ guildId, updates }, 'Auto-role configuration updated');
}

async function setupTickets(interaction: ChatInputCommandInteraction, client: BotClient) {
  await interaction.deferReply({ ephemeral: true });

  const guildId = interaction.guild!.id;
  ensureGuildConfig(client.db, guildId);

  const enabled = interaction.options.get('enabled')?.value as boolean;
  const category = interaction.options.get('category')?.channel;
  const logChannel = interaction.options.get('log_channel')?.channel;
  const supportRole1 = interaction.options.get('support_role1')?.role;
  const supportRole2 = interaction.options.get('support_role2')?.role;
  const maxOpen = interaction.options.get('max_open')?.value as number | undefined;
  const transcripts = interaction.options.get('transcripts')?.value as boolean | undefined;

  const supportRoles = [supportRole1, supportRole2].filter(Boolean);
  const supportRoleIds = supportRoles.map(r => r!.id).join(',');

  const updates: any = {
    ticket_enabled: enabled ? 1 : 0,
  };

  if (category) updates.ticket_category_id = category.id;
  if (logChannel) updates.ticket_log_channel_id = logChannel.id;
  if (supportRoles.length > 0) updates.ticket_support_role_ids = supportRoleIds;
  if (maxOpen !== undefined) updates.ticket_max_open = maxOpen;
  if (transcripts !== undefined) updates.ticket_transcript_enabled = transcripts ? 1 : 0;

  updateGuildConfig(client.db, guildId, updates);

  const embed = new EmbedBuilder()
    .setColor(0x57F287)
    .setTitle('✅ Tickets Configured')
    .setDescription(`Ticket system has been ${enabled ? 'enabled' : 'disabled'}.`)
    .addFields(
      { name: 'Status', value: enabled ? '🟢 Enabled' : '🔴 Disabled', inline: true },
      {
        name: 'Category',
        value: category ? (category.name || 'Unnamed') : 'Not set',
        inline: true,
      },
      {
        name: 'Log Channel',
        value: logChannel ? `<#${logChannel.id}>` : 'Not set',
        inline: true,
      },
      {
        name: 'Support Roles',
        value: supportRoles.length > 0 ? supportRoles.map(r => `<@&${r!.id}>`).join(', ') : 'None set',
        inline: false,
      },
      {
        name: 'Max Open per User',
        value: maxOpen?.toString() || '3',
        inline: true,
      },
      {
        name: 'Transcripts',
        value: transcripts !== undefined ? (transcripts ? '✅ Enabled' : '❌ Disabled') : '✅ Enabled',
        inline: true,
      }
    )
    .setFooter({ text: 'Use /ticketpanel send to create a ticket panel' })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });

  logger.info({ guildId, updates }, 'Ticket configuration updated');
}

async function setupLogging(interaction: ChatInputCommandInteraction, client: BotClient) {
  await interaction.deferReply({ ephemeral: true });

  const guildId = interaction.guild!.id;
  ensureGuildConfig(client.db, guildId);

  const channel = interaction.options.get('channel')!.channel;
  const joins = interaction.options.get('joins')?.value as boolean | undefined;
  const leaves = interaction.options.get('leaves')?.value as boolean | undefined;
  const verification = interaction.options.get('verification')?.value as boolean | undefined;

  const updates: any = {
    log_channel_id: channel!.id,
  };

  if (joins !== undefined) updates.log_joins = joins ? 1 : 0;
  if (leaves !== undefined) updates.log_leaves = leaves ? 1 : 0;
  if (verification !== undefined) updates.log_verification = verification ? 1 : 0;

  updateGuildConfig(client.db, guildId, updates);

  const embed = new EmbedBuilder()
    .setColor(0x57F287)
    .setTitle('✅ Logging Configured')
    .setDescription('Audit logging has been configured.')
    .addFields(
      { name: 'Log Channel', value: `<#${channel!.id}>`, inline: false },
      { name: 'Log Joins', value: joins !== undefined ? (joins ? '✅' : '❌') : '✅', inline: true },
      { name: 'Log Leaves', value: leaves !== undefined ? (leaves ? '✅' : '❌') : '✅', inline: true },
      { name: 'Log Verification', value: verification !== undefined ? (verification ? '✅' : '❌') : '✅', inline: true }
    )
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });

  logger.info({ guildId, updates }, 'Logging configuration updated');
}

async function viewConfig(interaction: ChatInputCommandInteraction, client: BotClient) {
  await interaction.deferReply({ ephemeral: true });

  const guildId = interaction.guild!.id;
  const config = ensureGuildConfig(client.db, guildId);

  const embed = new EmbedBuilder()
    .setColor(0x5865F2)
    .setTitle('⚙️ Server Configuration')
    .setDescription(`Configuration for **${interaction.guild!.name}**`)
    .addFields(
      {
        name: '🔒 Verification',
        value: config.verification_enabled
          ? `✅ Enabled\n` +
            `Channel: ${config.verification_channel_id ? `<#${config.verification_channel_id}>` : 'Not set'}\n` +
            `Verified Role: ${config.verified_role_id ? `<@&${config.verified_role_id}>` : 'Not set'}\n` +
            `Unverified Role: ${config.unverified_role_id ? `<@&${config.unverified_role_id}>` : 'Not set'}\n` +
            `Type: ${config.captcha_type}\n` +
            `Attempts: ${config.captcha_attempts}\n` +
            `Kick on Fail: ${config.kick_on_fail ? 'Yes' : 'No'}\n` +
            `DM on Join: ${config.dm_on_join ? 'Yes' : 'No'}`
          : '❌ Disabled',
        inline: false,
      },
      {
        name: '👋 Welcome',
        value: config.welcome_enabled
          ? `✅ Enabled\n` +
            `Channel: ${config.welcome_channel_id ? `<#${config.welcome_channel_id}>` : 'Not set'}\n` +
            `Image: ${config.welcome_image_enabled ? '✅' : '❌'}\n` +
            `DM: ${config.welcome_dm_enabled ? '✅' : '❌'}`
          : '❌ Disabled',
        inline: false,
      },
      {
        name: '👋 Goodbye',
        value: config.goodbye_enabled
          ? `✅ Enabled\n` +
            `Channel: ${config.goodbye_channel_id ? `<#${config.goodbye_channel_id}>` : 'Not set'}`
          : '❌ Disabled',
        inline: false,
      },
      {
        name: '🎭 Auto-Role',
        value: config.autorole_enabled
          ? `✅ Enabled\n` +
            `Roles: ${config.autorole_ids ? config.autorole_ids.split(',').map(id => `<@&${id}>`).join(', ') : 'None'}\n` +
            `Delay: ${config.autorole_delay / 1000}s`
          : '❌ Disabled',
        inline: false,
      },
      {
        name: '🎫 Tickets',
        value: config.ticket_enabled
          ? `✅ Enabled\n` +
            `Category: ${config.ticket_category_id ? `<#${config.ticket_category_id}>` : 'Not set'}\n` +
            `Support Roles: ${config.ticket_support_role_ids ? config.ticket_support_role_ids.split(',').map(id => `<@&${id}>`).join(', ') : 'None'}\n` +
            `Max Open: ${config.ticket_max_open}\n` +
            `Transcripts: ${config.ticket_transcript_enabled ? '✅' : '❌'}`
          : '❌ Disabled',
        inline: false,
      },
      {
        name: '📝 Logging',
        value: config.log_channel_id
          ? `Channel: <#${config.log_channel_id}>\n` +
            `Joins: ${config.log_joins ? '✅' : '❌'}\n` +
            `Leaves: ${config.log_leaves ? '✅' : '❌'}\n` +
            `Verification: ${config.log_verification ? '✅' : '❌'}`
          : 'Not configured',
        inline: false,
      }
    )
    .setFooter({ text: 'Use /setup <module> to configure settings' })
    .setTimestamp();

  await interaction.editReply({ embeds: [embed] });
}

export default command;
