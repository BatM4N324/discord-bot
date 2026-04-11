import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  CategoryChannel,
  TextChannel,
  ChannelType,
} from 'discord.js';
import type { Command } from '../types.js';
import { getGuildConfig, updateGuildConfig } from '../utils/config.js';

const modmail: Command = {
  data: new SlashCommandBuilder()
    .setName('modmail')
    .setDescription('Manage the modmail system')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand(sub =>
      sub
        .setName('setup')
        .setDescription('Set up the modmail category')
        .addChannelOption(o =>
          o.setName('category').setDescription('Category for modmail channels').setRequired(true),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('close')
        .setDescription('Close this modmail thread')
        .addStringOption(o =>
          o.setName('reason').setDescription('Reason for closing').setRequired(false),
        ),
    )
    .addSubcommand(sub => sub.setName('status').setDescription('Show current modmail configuration')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild!;
    const config = getGuildConfig(guild.id);

    if (sub === 'setup') {
      const category = interaction.options.getChannel('category', true);
      if (category.type !== ChannelType.GuildCategory) {
        await interaction.reply({ content: 'Please select a **category** channel.', ephemeral: true });
        return;
      }

      updateGuildConfig(guild.id, { modmail_category: category.id });

      const embed = new EmbedBuilder()
        .setColor(0x6366f1)
        .setTitle('Modmail Configured')
        .setDescription(
          `Modmail channels will be created in **${category.name}**.\n\nUsers can DM the bot to create a modmail thread. Moderators can reply by typing in the thread channel. Use \`/modmail close\` to close a thread.`,
        )
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });
    }

    if (sub === 'close') {
      const reason = interaction.options.getString('reason') ?? 'No reason provided';
      const channel = interaction.channel as TextChannel;
      const threads = config.modmail_threads;
      const userId = Object.entries(threads).find(([, chId]) => chId === channel.id)?.[0];

      if (!userId) {
        await interaction.reply({ content: 'This is not a modmail channel.', ephemeral: true });
        return;
      }

      // Try to DM the user
      try {
        const user = await interaction.client.users.fetch(userId);
        const closeEmbed = new EmbedBuilder()
          .setColor(0xef4444)
          .setTitle(`Modmail Closed — ${guild.name}`)
          .setDescription(`Your modmail thread has been closed.\n**Reason:** ${reason}`)
          .setTimestamp();
        await user.send({ embeds: [closeEmbed] });
      } catch {
        // User has DMs closed
      }

      const newThreads = { ...threads };
      delete newThreads[userId];
      updateGuildConfig(guild.id, { modmail_threads: newThreads });

      await interaction.reply({ content: `Closing modmail thread. Reason: ${reason}` });
      setTimeout(() => channel.delete().catch(() => null), 3000);
    }

    if (sub === 'status') {
      const embed = new EmbedBuilder()
        .setColor(0x6366f1)
        .setTitle('Modmail Status')
        .addFields(
          {
            name: 'Category',
            value: config.modmail_category ? `<#${config.modmail_category}>` : 'Not configured',
            inline: true,
          },
          {
            name: 'Open Threads',
            value: String(Object.keys(config.modmail_threads).length),
            inline: true,
          },
        )
        .setTimestamp();
      await interaction.reply({ embeds: [embed], ephemeral: true });
    }
  },
};

export default modmail;
