import { SlashCommandBuilder, ChatInputCommandInteraction, EmbedBuilder } from 'discord.js';
import { Command } from '../../types/index.js';

const command: Command = {
  data: new SlashCommandBuilder()
    .setName('help')
    .setDescription('Show help information about bot commands'),

  async execute(interaction: ChatInputCommandInteraction) {
    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('📚 SlopeGuardian Help')
      .setDescription('Here are all available commands:')
      .addFields(
        {
          name: '👤 General Commands',
          value:
            '`/ping` - Check bot latency\n' +
            '`/verify` - Start verification process\n' +
            '`/help` - Show this help message',
          inline: false,
        },
        {
          name: '⚙️ Admin Commands',
          value:
            '`/setup verification` - Configure verification system\n' +
            '`/setup logging` - Configure audit logging\n' +
            '`/setup view` - View current configuration',
          inline: false,
        }
      )
      .setFooter({ text: 'SlopeGuardian - Discord Verification & Management Bot' })
      .setTimestamp();

    await interaction.reply({ embeds: [embed], ephemeral: true });
  },
};

export default command;
