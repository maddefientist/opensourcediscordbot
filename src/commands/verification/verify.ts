import { SlashCommandBuilder, ChatInputCommandInteraction } from 'discord.js';
import { Command, BotClient } from '../../types/index.js';
import { getGuildConfig } from '../../database/repositories/guild.js';
import { startVerification } from '../../modules/verification/manager.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('verify')
    .setDescription('Start the verification process'),

  async execute(interaction: ChatInputCommandInteraction) {
    if (!interaction.guild || !interaction.member) {
      await interaction.reply({
        content: '❌ This command can only be used in a server.',
        ephemeral: true,
      });
      return;
    }

    const client = interaction.client as BotClient;
    const config = getGuildConfig(client.db, interaction.guild.id);

    if (!config || !config.verification_enabled) {
      await interaction.reply({
        content: '❌ Verification is not enabled on this server.',
        ephemeral: true,
      });
      return;
    }

    // Check if user is already verified
    if (config.verified_role_id && interaction.member.roles instanceof Map) {
      // For GuildMember
      const member = interaction.member as any;
      if (member.roles.cache.has(config.verified_role_id)) {
        await interaction.reply({
          content: '✅ You are already verified!',
          ephemeral: true,
        });
        return;
      }
    }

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
  },
};

export default command;
