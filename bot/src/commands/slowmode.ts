import { SlashCommandBuilder, PermissionFlagsBits, TextChannel } from 'discord.js';
import type { Command } from '../types.js';

const slowmode: Command = {
  data: new SlashCommandBuilder()
    .setName('slowmode')
    .setDescription('Set the slowmode delay for a channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .setDMPermission(false)
    .addIntegerOption(o =>
      o
        .setName('seconds')
        .setDescription('Slowmode delay in seconds (0 to disable, max 21600)')
        .setRequired(true)
        .setMinValue(0)
        .setMaxValue(21600),
    )
    .addChannelOption(o =>
      o.setName('channel').setDescription('Channel to apply slowmode (defaults to current)').setRequired(false),
    ),

  async execute(interaction) {
    const seconds = interaction.options.getInteger('seconds', true);
    const channel = (interaction.options.getChannel('channel') ?? interaction.channel) as TextChannel;

    await channel.setRateLimitPerUser(seconds, `Slowmode set by ${interaction.user.tag}`);

    if (seconds === 0) {
      await interaction.reply({ content: `Slowmode disabled in ${channel}.` });
    } else {
      const label = seconds < 60 ? `${seconds}s` : seconds < 3600 ? `${Math.floor(seconds / 60)}m` : `${Math.floor(seconds / 3600)}h`;
      await interaction.reply({ content: `Slowmode set to **${label}** in ${channel}.` });
    }
  },
};

export default slowmode;
