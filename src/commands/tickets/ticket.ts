import {
  SlashCommandBuilder,
  ChatInputCommandInteraction,
  GuildMember,
  TextChannel,
} from 'discord.js';
import { Command, BotClient } from '../../types/index.js';
import { getGuildConfig } from '../../database/repositories/guild.js';
import { isSupport } from '../../utils/permissions.js';
import {
  createUserTicket,
  closeTicket,
  addUserToTicket,
  removeUserFromTicket,
} from '../../modules/tickets/index.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Manage support tickets')
    .addSubcommand(subcommand =>
      subcommand
        .setName('create')
        .setDescription('Create a new support ticket')
        .addStringOption(option =>
          option
            .setName('subject')
            .setDescription('Brief description of your issue')
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('close')
        .setDescription('Close the current ticket')
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('add')
        .setDescription('Add a user to the current ticket')
        .addUserOption(option =>
          option
            .setName('user')
            .setDescription('User to add to the ticket')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('remove')
        .setDescription('Remove a user from the current ticket')
        .addUserOption(option =>
          option
            .setName('user')
            .setDescription('User to remove from the ticket')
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
    const config = getGuildConfig(client.db, interaction.guild.id);

    if (!config || !config.ticket_enabled) {
      await interaction.reply({
        content: '❌ Tickets are not enabled on this server.',
        ephemeral: true,
      });
      return;
    }

    const subcommand = interaction.options.getSubcommand();
    const member = interaction.member as GuildMember;

    switch (subcommand) {
      case 'create':
        await handleCreate(interaction, client);
        break;
      case 'close':
        await handleClose(interaction, client);
        break;
      case 'add':
        await handleAdd(interaction, member, config);
        break;
      case 'remove':
        await handleRemove(interaction, member, config);
        break;
      default:
        await interaction.reply({
          content: '❌ Unknown subcommand.',
          ephemeral: true,
        });
    }
  },
};

async function handleCreate(
  interaction: ChatInputCommandInteraction,
  client: BotClient
) {
  const subject = interaction.options.getString('subject');
  const member = interaction.member as GuildMember;

  await createUserTicket(
    interaction,
    interaction.guild!,
    member,
    client,
    subject || undefined
  );
}

async function handleClose(
  interaction: ChatInputCommandInteraction,
  client: BotClient
) {
  await closeTicket(interaction, client);
}

async function handleAdd(
  interaction: ChatInputCommandInteraction,
  member: GuildMember,
  config: any
) {
  // Check permissions
  if (!isSupport(member, config)) {
    await interaction.reply({
      content: '❌ Only support staff can add users to tickets.',
      ephemeral: true,
    });
    return;
  }

  const userToAdd = interaction.options.getUser('user', true);
  const guildMember = await interaction.guild!.members.fetch(userToAdd.id);
  const channel = interaction.channel as TextChannel;

  const success = await addUserToTicket(channel, guildMember);

  if (success) {
    await interaction.reply({
      content: `✅ Added ${userToAdd} to this ticket.`,
      ephemeral: true,
    });
  } else {
    await interaction.reply({
      content: '❌ Failed to add user to ticket.',
      ephemeral: true,
    });
  }
}

async function handleRemove(
  interaction: ChatInputCommandInteraction,
  member: GuildMember,
  config: any
) {
  // Check permissions
  if (!isSupport(member, config)) {
    await interaction.reply({
      content: '❌ Only support staff can remove users from tickets.',
      ephemeral: true,
    });
    return;
  }

  const userToRemove = interaction.options.getUser('user', true);
  const guildMember = await interaction.guild!.members.fetch(userToRemove.id);
  const channel = interaction.channel as TextChannel;

  const success = await removeUserFromTicket(channel, guildMember);

  if (success) {
    await interaction.reply({
      content: `✅ Removed ${userToRemove} from this ticket.`,
      ephemeral: true,
    });
  } else {
    await interaction.reply({
      content: '❌ Failed to remove user from ticket.',
      ephemeral: true,
    });
  }
}

export default command;
