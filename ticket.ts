import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  TextChannel,
  ChannelType,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  GuildMember,
  PermissionsBitField,
} from 'discord.js';
import type { Command } from '../types.js';
import { getGuildConfig, updateGuildConfig } from '../utils/config.js';
import { getTicket, deleteTicket } from '../utils/tickets.js';

const ticket: Command = {
  data: new SlashCommandBuilder()
    .setName('ticket')
    .setDescription('Manage the ticket system')
    .setDMPermission(false)
    .addSubcommand(sub =>
      sub
        .setName('setup')
        .setDescription('Set up the ticket panel (Admin only)')
        .addChannelOption(o =>
          o.setName('category').setDescription('Category for ticket channels').setRequired(true),
        )
        .addChannelOption(o =>
          o.setName('panel_channel').setDescription('Where to post the ticket panel').setRequired(true),
        )
        .addChannelOption(o =>
          o.setName('log_channel').setDescription('Where to log ticket events').setRequired(false),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('close')
        .setDescription('Close this ticket')
        .addStringOption(o =>
          o.setName('reason').setDescription('Reason for closing').setRequired(false),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('add')
        .setDescription('Add a user to this ticket')
        .addUserOption(o => o.setName('user').setDescription('User to add').setRequired(true)),
    )
    .addSubcommand(sub =>
      sub
        .setName('remove')
        .setDescription('Remove a user from this ticket')
        .addUserOption(o => o.setName('user').setDescription('User to remove').setRequired(true)),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild!;

    if (sub === 'setup') {
      if (!(interaction.member as GuildMember).permissions.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({ content: 'You need Administrator permission to set up tickets.', ephemeral: true });
        return;
      }

      const category = interaction.options.getChannel('category', true);
      const panelChannel = interaction.options.getChannel('panel_channel', true) as TextChannel;
      const logChannel = interaction.options.getChannel('log_channel');

      if (category.type !== ChannelType.GuildCategory) {
        await interaction.reply({ content: 'Please select a **category** for tickets.', ephemeral: true });
        return;
      }

      updateGuildConfig(guild.id, {
        ticket_category: category.id,
        ticket_panel_channel: panelChannel.id,
        ticket_log_channel: logChannel?.id,
      });

      const panelEmbed = new EmbedBuilder()
        .setColor(0x6366f1)
        .setTitle('Support Tickets')
        .setDescription(
          'Need help or have a question? Click the button below to open a private support ticket.\n\nA staff member will assist you shortly.',
        );

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('ticket_create')
          .setLabel('Open Ticket')
          .setStyle(ButtonStyle.Primary)
          .setEmoji('🎫'),
      );

      const panel = await panelChannel.send({ embeds: [panelEmbed], components: [row] });
      updateGuildConfig(guild.id, { ticket_panel_message: panel.id });

      await interaction.reply({ content: `Ticket panel posted in ${panelChannel}!`, ephemeral: true });
    }

    if (sub === 'close') {
      const reason = interaction.options.getString('reason') ?? 'No reason provided';
      const channel = interaction.channel as TextChannel;
      const ticketData = getTicket(channel.id);

      if (!ticketData) {
        await interaction.reply({ content: 'This is not a ticket channel.', ephemeral: true });
        return;
      }

      const config = getGuildConfig(guild.id);
      if (config.ticket_log_channel) {
        const logChannel = guild.channels.cache.get(config.ticket_log_channel) as TextChannel | undefined;
        if (logChannel) {
          await logChannel.send({
            embeds: [
              new EmbedBuilder()
                .setColor(0xef4444)
                .setTitle('Ticket Closed')
                .addFields(
                  { name: 'Channel', value: channel.name, inline: true },
                  { name: 'Opened by', value: `<@${ticketData.userId}>`, inline: true },
                  { name: 'Closed by', value: interaction.user.tag, inline: true },
                  { name: 'Reason', value: reason, inline: false },
                )
                .setTimestamp(),
            ],
          });
        }
      }

      deleteTicket(channel.id);
      await interaction.reply({ content: `Closing ticket. Reason: ${reason}` });
      setTimeout(() => channel.delete().catch(() => null), 3000);
    }

    if (sub === 'add') {
      const target = interaction.options.getUser('user', true);
      const channel = interaction.channel as TextChannel;
      if (!getTicket(channel.id)) {
        await interaction.reply({ content: 'This is not a ticket channel.', ephemeral: true });
        return;
      }
      await channel.permissionOverwrites.create(target.id, { ViewChannel: true, SendMessages: true });
      await interaction.reply({ content: `Added ${target} to the ticket.` });
    }

    if (sub === 'remove') {
      const target = interaction.options.getUser('user', true);
      const channel = interaction.channel as TextChannel;
      const ticketData = getTicket(channel.id);
      if (!ticketData) {
        await interaction.reply({ content: 'This is not a ticket channel.', ephemeral: true });
        return;
      }
      if (target.id === ticketData.userId) {
        await interaction.reply({ content: 'Cannot remove the ticket opener.', ephemeral: true });
        return;
      }
      await channel.permissionOverwrites.delete(target.id);
      await interaction.reply({ content: `Removed ${target} from the ticket.` });
    }
  },
};

export default ticket;
