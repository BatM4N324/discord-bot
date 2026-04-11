import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  TextChannel,
  EmbedBuilder,
} from 'discord.js';
import type { Command } from '../types.js';

const lock: Command = {
  data: new SlashCommandBuilder()
    .setName('lock')
    .setDescription('Lock or unlock a channel')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels)
    .setDMPermission(false)
    .addSubcommand(sub =>
      sub
        .setName('channel')
        .setDescription('Lock a channel so members cannot send messages')
        .addChannelOption(o =>
          o.setName('channel').setDescription('Channel to lock (defaults to current)').setRequired(false),
        )
        .addStringOption(o =>
          o.setName('reason').setDescription('Reason for locking').setRequired(false),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('unlock')
        .setDescription('Unlock a channel and restore sending permissions')
        .addChannelOption(o =>
          o.setName('channel').setDescription('Channel to unlock (defaults to current)').setRequired(false),
        ),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const channel = (interaction.options.getChannel('channel') ?? interaction.channel) as TextChannel;
    const guild = interaction.guild!;

    if (sub === 'channel') {
      const reason = interaction.options.getString('reason') ?? 'No reason provided';
      await channel.permissionOverwrites.edit(guild.id, { SendMessages: false });

      const embed = new EmbedBuilder()
        .setColor(0xef4444)
        .setTitle('🔒 Channel Locked')
        .setDescription(`${channel} has been locked.\n**Reason:** ${reason}`)
        .setFooter({ text: `Locked by ${interaction.user.tag}` })
        .setTimestamp();

      await channel.send({ embeds: [embed] });
      if (channel.id !== interaction.channelId) {
        await interaction.reply({ content: `Locked ${channel}.`, ephemeral: true });
      } else {
        await interaction.reply({ embeds: [embed] });
      }
    }

    if (sub === 'unlock') {
      await channel.permissionOverwrites.edit(guild.id, { SendMessages: null });

      const embed = new EmbedBuilder()
        .setColor(0x22c55e)
        .setTitle('🔓 Channel Unlocked')
        .setDescription(`${channel} has been unlocked.`)
        .setFooter({ text: `Unlocked by ${interaction.user.tag}` })
        .setTimestamp();

      await channel.send({ embeds: [embed] });
      if (channel.id !== interaction.channelId) {
        await interaction.reply({ content: `Unlocked ${channel}.`, ephemeral: true });
      } else {
        await interaction.reply({ embeds: [embed] });
      }
    }
  },
};

export default lock;
