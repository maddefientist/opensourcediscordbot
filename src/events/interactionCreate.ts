import { Events, Interaction, GuildMember } from 'discord.js';
import { BotClient } from '../types/index.js';
import { logger } from '../utils/logger.js';
import {
  handleVerificationAnswer,
  handleVerificationSubmit,
  handleVerificationRefresh,
  startVerification,
} from '../modules/verification/manager.js';
import {
  createUserTicket,
  closeTicket,
  claimTicket,
  unclaimTicket,
} from '../modules/tickets/index.js';

export const name = Events.InteractionCreate;

export async function execute(interaction: Interaction) {
  const client = interaction.client as BotClient;

  // Handle slash commands
  if (interaction.isChatInputCommand()) {
    const command = client.commands.get(interaction.commandName);

    if (!command) {
      logger.warn({ command: interaction.commandName }, 'Unknown command executed');
      return;
    }

    try {
      await command.execute(interaction);
      logger.info(
        {
          command: interaction.commandName,
          user: interaction.user.tag,
          guild: interaction.guild?.name,
        },
        'Command executed'
      );
    } catch (error) {
      logger.error(
        {
          error,
          command: interaction.commandName,
          user: interaction.user.tag,
        },
        'Command execution failed'
      );

      const errorMessage = {
        content: '❌ An error occurred while executing this command.',
        ephemeral: true,
      };

      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(errorMessage);
      } else {
        await interaction.reply(errorMessage);
      }
    }
  }

  // Handle button interactions
  if (interaction.isButton()) {
    try {
      const [action, data] = interaction.customId.split(':');

      switch (action) {
        case 'verify_answer':
          await handleVerificationAnswer(interaction, data, client);
          break;
        case 'verify_refresh':
          await handleVerificationRefresh(interaction, data, client);
          break;
        case 'verify_button':
          if (interaction.guild && interaction.member) {
            await interaction.reply({
              content: '📨 Check your DMs to complete verification!',
              ephemeral: true,
            });
            try {
              const member = await interaction.guild.members.fetch(interaction.user.id);
              await startVerification(member, client);
            } catch (error) {
              await interaction.followUp({
                content: '❌ Failed to start verification. Make sure your DMs are open.',
                ephemeral: true,
              });
            }
          }
          break;
        case 'ticket_create':
          if (interaction.guild && interaction.member) {
            await createUserTicket(
              interaction,
              interaction.guild,
              interaction.member as GuildMember,
              client
            );
          }
          break;
        case 'ticket_close':
          await closeTicket(interaction, client, data ? parseInt(data) : undefined);
          break;
        case 'ticket_claim':
          await claimTicket(interaction, parseInt(data), client);
          break;
        case 'ticket_unclaim':
          await unclaimTicket(interaction, parseInt(data), client);
          break;
        default:
          logger.debug({ customId: interaction.customId }, 'Unknown button interaction');
      }
    } catch (error) {
      logger.error({ error, customId: interaction.customId }, 'Button interaction failed');
      const errorMsg = { content: '❌ An error occurred.', ephemeral: true };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(errorMsg).catch(() => {});
      } else {
        await interaction.reply(errorMsg).catch(() => {});
      }
    }
  }

  // Handle modal submissions
  if (interaction.isModalSubmit()) {
    try {
      const [action, data] = interaction.customId.split(':');

      switch (action) {
        case 'verify_modal':
          await handleVerificationSubmit(interaction, data, client);
          break;
        // More modal handlers will be added in future phases
        default:
          logger.debug({ customId: interaction.customId }, 'Unknown modal submission');
      }
    } catch (error) {
      logger.error({ error, customId: interaction.customId }, 'Modal submission failed');
      const errorMsg = { content: '❌ An error occurred.', ephemeral: true };
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp(errorMsg).catch(() => {});
      } else {
        await interaction.reply(errorMsg).catch(() => {});
      }
    }
  }

  // Handle select menus
  if (interaction.isStringSelectMenu()) {
    // Select menu handlers will be implemented in Phase 2+
    logger.debug({ customId: interaction.customId }, 'Select menu interaction received');
  }
}
