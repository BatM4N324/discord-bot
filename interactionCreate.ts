import {
  Interaction,
  EmbedBuilder,
  TextChannel,
  ChannelType,
  PermissionFlagsBits,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  GuildMember,
} from 'discord.js';
import type { BotClient } from '../types.js';
import { getGuildConfig, updateGuildConfig } from '../utils/config.js';
import { toggleEntry, getGiveaway, updateGiveaway } from '../utils/giveaways.js';
import { getTicket, createTicket } from '../utils/tickets.js';
import { getLeaderboard, xpProgress, makeProgressBar } from '../utils/levels.js';

export async function handleInteraction(client: BotClient, interaction: Interaction): Promise<void> {
  // Slash commands
  if (interaction.isChatInputCommand()) {
    const command = client.commands.get(interaction.commandName);
    if (!command) {
      await interaction.reply({ content: 'Unknown command.', ephemeral: true });
      return;
    }
    try {
      await command.execute(interaction);
    } catch (err) {
      console.error(`Error executing /${interaction.commandName}:`, err);
      const errorEmbed = new EmbedBuilder()
        .setColor(0xef4444)
        .setTitle('Command Error')
        .setDescription('An error occurred. Please try again.')
        .setTimestamp();
      if (interaction.replied || interaction.deferred) {
        await interaction.followUp({ embeds: [errorEmbed], ephemeral: true });
      } else {
        await interaction.reply({ embeds: [errorEmbed], ephemeral: true });
      }
    }
    return;
  }

  // Button interactions
  if (interaction.isButton()) {
    const { customId, guild, user } = interaction;

    // Giveaway entry
    if (customId === 'giveaway_enter') {
      const messageId = interaction.message.id;
      const result = toggleEntry(messageId, user.id);
      if (result === 'ended') {
        await interaction.reply({ content: 'This giveaway has already ended.', ephemeral: true });
        return;
      }

      // Update entry count in the embed
      const giveaway = getGiveaway(messageId);
      if (giveaway) {
        try {
          const existingEmbed = interaction.message.embeds[0];
          if (existingEmbed) {
            const updated = EmbedBuilder.from(existingEmbed);
            const fields = updated.data.fields ?? [];
            const entriesField = fields.find(f => f.name === 'Entries');
            if (entriesField) entriesField.value = String(giveaway.entries.length);
            await interaction.message.edit({ embeds: [updated] });
          }
        } catch { /* ignore */ }
      }

      if (result === 'added') {
        await interaction.reply({ content: '🎉 You have entered the giveaway! Click again to leave.', ephemeral: true });
      } else {
        await interaction.reply({ content: '👋 You have left the giveaway.', ephemeral: true });
      }
      return;
    }

    // Ticket create
    if (customId === 'ticket_create' && guild) {
      const config = getGuildConfig(guild.id);
      if (!config.ticket_category) {
        await interaction.reply({ content: 'Ticket system is not configured.', ephemeral: true });
        return;
      }

      // Check if user already has a ticket
      const existing = getTicket(
        Object.values(guild.channels.cache)
          .filter(ch => ch.type === ChannelType.GuildText)
          .find(ch => {
            const t = getTicket(ch.id);
            return t?.userId === user.id && t?.guildId === guild.id;
          })?.id ?? '',
      );

      if (existing) {
        await interaction.reply({
          content: `You already have an open ticket: <#${existing.channelId}>`,
          ephemeral: true,
        });
        return;
      }

      await interaction.deferReply({ ephemeral: true });

      try {
        const bot = guild.members.me;
        const safeName = `ticket-${user.username.toLowerCase().replace(/[^a-z0-9]/g, '')}`.slice(0, 50);

        const channel = await guild.channels.create({
          name: safeName,
          parent: config.ticket_category,
          permissionOverwrites: [
            {
              id: guild.id,
              deny: [PermissionFlagsBits.ViewChannel],
            },
            {
              id: user.id,
              allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages],
            },
            ...(bot ? [{ id: bot.id, allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ManageChannels] }] : []),
          ],
        }) as TextChannel;

        createTicket({ guildId: guild.id, channelId: channel.id, userId: user.id, createdAt: new Date().toISOString() });

        const embed = new EmbedBuilder()
          .setColor(0x6366f1)
          .setTitle('Support Ticket')
          .setDescription(
            `Hello ${user}, a staff member will be with you shortly.\n\nDescribe your issue and we will help you as soon as possible.\n\nUse \`/ticket close\` to close this ticket.`,
          )
          .setTimestamp();

        const closeRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId('ticket_close_btn')
            .setLabel('Close Ticket')
            .setStyle(ButtonStyle.Danger)
            .setEmoji('🔒'),
        );

        await channel.send({ content: `${user}`, embeds: [embed], components: [closeRow] });
        await interaction.editReply({ content: `Ticket created: ${channel}` });
      } catch (err) {
        console.error('Ticket creation failed:', err);
        await interaction.editReply({ content: 'Failed to create ticket. Check my permissions.' });
      }
      return;
    }

    // Ticket close button
    if (customId === 'ticket_close_btn' && guild) {
      const channel = interaction.channel as TextChannel;
      const ticketData = getTicket(channel.id);
      if (!ticketData) {
        await interaction.reply({ content: 'This is not a ticket channel.', ephemeral: true });
        return;
      }

      const { deleteTicket } = await import('../utils/tickets.js');
      deleteTicket(channel.id);
      await interaction.reply({ content: 'Closing ticket...' });
      setTimeout(() => channel.delete().catch(() => null), 3000);
      return;
    }

    // Leaderboard pagination
    if ((customId.startsWith('lb_prev_') || customId.startsWith('lb_next_')) && guild) {
      const currentPage = parseInt(customId.split('_')[2], 10);
      const newPage = customId.startsWith('lb_prev_') ? currentPage - 1 : currentPage + 1;

      const lb = getLeaderboard(guild.id).slice(0, 100);
      const PAGE_SIZE = 10;
      const pages = Math.ceil(lb.length / PAGE_SIZE);
      const start = newPage * PAGE_SIZE;
      const entries = lb.slice(start, start + PAGE_SIZE);
      const safeGuild = guild;

      const lines = await Promise.all(
        entries.map(async (u, i) => {
          let name = `<@${u.userId}>`;
          try {
            const gMember = await safeGuild.members.fetch(u.userId).catch(() => null);
            if (gMember) name = gMember.displayName;
          } catch { /* ignore */ }
          return `**#${start + i + 1}** ${name} — Level ${u.level} · ${u.xp.toLocaleString()} XP`;
        }),
      );

      const embed = new EmbedBuilder()
        .setColor(0x6366f1)
        .setTitle(`${safeGuild.name} Leaderboard`)
        .setDescription(lines.join('\n'))
        .setFooter({ text: `Page ${newPage + 1} of ${pages}` })
        .setTimestamp();

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`lb_prev_${newPage}`)
          .setLabel('◀ Previous')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(newPage === 0),
        new ButtonBuilder()
          .setCustomId(`lb_next_${newPage}`)
          .setLabel('Next ▶')
          .setStyle(ButtonStyle.Primary)
          .setDisabled(newPage >= pages - 1),
      );

      await interaction.update({ embeds: [embed], components: [row] });
      return;
    }

    // Verification button
    if (customId === 'verify_click' && guild) {
      const config = getGuildConfig(guild.id);
      if (!config.verification_role) {
        await interaction.reply({ content: 'Verification is not configured.', ephemeral: true });
        return;
      }
      const member = interaction.member as GuildMember;
      if (member.roles.cache.has(config.verification_role)) {
        await interaction.reply({ content: 'You are already verified!', ephemeral: true });
        return;
      }
      try {
        await member.roles.add(config.verification_role, 'Verified via button');
        if (config.unverified_role && member.roles.cache.has(config.unverified_role)) {
          await member.roles.remove(config.unverified_role, 'Verification complete');
        }
        await interaction.reply({ content: '✅ You have been verified! Welcome!', ephemeral: true });
      } catch {
        await interaction.reply({ content: 'Failed to assign role. Please contact a moderator.', ephemeral: true });
      }
      return;
    }

    // Help pagination
    if (customId.startsWith('help_prev_') || customId.startsWith('help_next_')) {
      const currentPage = parseInt(customId.split('_')[2], 10);
      const newPage = customId.startsWith('help_prev_') ? currentPage - 1 : currentPage + 1;
      const { buildPage, buildRow } = await import('../commands/help.js');
      await interaction.update({ embeds: [buildPage(newPage)], components: [buildRow(newPage)] });
      return;
    }

    // Application accept / deny
    if (customId.startsWith('app_accept_') || customId.startsWith('app_deny_')) {
      const member = interaction.member as GuildMember;
      if (!member?.permissions.has(PermissionFlagsBits.ManageGuild)) {
        await interaction.reply({ content: 'You do not have permission to review applications.', ephemeral: true });
        return;
      }

      const parts = customId.split('_');
      const action = parts[1]; // accept or deny
      const applicantId = parts[2];
      const positionName = parts.slice(3).join('_');

      const isAccept = action === 'accept';
      const color = isAccept ? 0x22c55e : 0xef4444;
      const statusText = isAccept ? 'Accepted' : 'Denied';

      // DM the applicant
      try {
        const applicant = await client.users.fetch(applicantId);
        await applicant.send({
          embeds: [
            new EmbedBuilder()
              .setColor(color)
              .setTitle(`Application ${statusText}`)
              .setDescription(
                isAccept
                  ? `Congratulations! Your application for **${positionName}** has been **accepted**!`
                  : `Thank you for applying. Unfortunately, your application for **${positionName}** has been **denied** at this time.`,
              )
              .setTimestamp(),
          ],
        });
      } catch { /* DMs closed */ }

      // Update the embed
      const existing = interaction.message.embeds[0];
      if (existing) {
        const updated = EmbedBuilder.from(existing)
          .setColor(color)
          .setFooter({ text: `${statusText} by ${user.tag}` });
        const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
          new ButtonBuilder()
            .setCustomId('app_accepted')
            .setLabel(statusText)
            .setStyle(isAccept ? ButtonStyle.Success : ButtonStyle.Danger)
            .setDisabled(true),
        );
        await interaction.update({ embeds: [updated], components: [disabledRow] });
      } else {
        await interaction.reply({ content: `Application ${statusText.toLowerCase()}.`, ephemeral: true });
      }
      return;
    }
  }

  // Modal submissions
  if (interaction.isModalSubmit()) {
    const { customId, guild } = interaction;

    // Embed creation
    if (customId.startsWith('embed_create_')) {
      const channelId = customId.replace('embed_create_', '');
      const targetChannel = guild?.channels.cache.get(channelId) as TextChannel | undefined;
      if (!targetChannel) {
        await interaction.reply({ content: 'Target channel not found.', ephemeral: true });
        return;
      }

      const title = interaction.fields.getTextInputValue('embed_title');
      const description = interaction.fields.getTextInputValue('embed_description');
      const colorInput = interaction.fields.getTextInputValue('embed_color').trim();
      const imageUrl = interaction.fields.getTextInputValue('embed_image').trim();
      const footer = interaction.fields.getTextInputValue('embed_footer').trim();

      let color = 0x6366f1;
      if (colorInput) {
        const parsed = parseInt(colorInput.replace('#', ''), 16);
        if (!isNaN(parsed)) color = parsed;
      }

      const embed = new EmbedBuilder()
        .setColor(color)
        .setDescription(description || null);

      if (title) embed.setTitle(title);
      if (imageUrl) embed.setImage(imageUrl);
      if (footer) embed.setFooter({ text: footer });

      try {
        await targetChannel.send({ embeds: [embed] });
        await interaction.reply({ content: `Embed posted in ${targetChannel}!`, ephemeral: true });
      } catch {
        await interaction.reply({ content: 'Failed to send embed. Check channel permissions.', ephemeral: true });
      }
      return;
    }

    // Application submission
    if (customId.startsWith('apply_') && guild) {
      const positionName = customId.replace('apply_', '');
      const config = getGuildConfig(guild.id);

      const position = config.application_positions.find(
        p => p.name === positionName,
      );

      if (!position) {
        await interaction.reply({ content: 'Position no longer exists.', ephemeral: true });
        return;
      }

      const answers = position.questions.slice(0, 5).map((q, i) => ({
        question: q,
        answer: interaction.fields.getTextInputValue(`answer_${i}`),
      }));

      const appChannel = config.application_channel
        ? (guild.channels.cache.get(config.application_channel) as TextChannel | undefined)
        : null;

      if (!appChannel) {
        await interaction.reply({
          content: 'The application channel is not configured. Please contact an admin.',
          ephemeral: true,
        });
        return;
      }

      const embed = new EmbedBuilder()
        .setColor(0x6366f1)
        .setTitle(`Application — ${positionName}`)
        .setAuthor({ name: interaction.user.tag, iconURL: interaction.user.displayAvatarURL() })
        .setDescription(`**Applicant:** ${interaction.user} (\`${interaction.user.id}\`)`)
        .setTimestamp();

      for (const { question, answer } of answers) {
        embed.addFields({ name: question, value: answer || 'No answer', inline: false });
      }

      const reviewRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId(`app_accept_${interaction.user.id}_${positionName}`)
          .setLabel('Accept')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`app_deny_${interaction.user.id}_${positionName}`)
          .setLabel('Deny')
          .setStyle(ButtonStyle.Danger),
      );

      await appChannel.send({ embeds: [embed], components: [reviewRow] });
      await interaction.reply({
        content: `Your application for **${positionName}** has been submitted! You will be notified of the result.`,
        ephemeral: true,
      });
      return;
    }

    // Announcement modal
    if (customId.startsWith('announce_') && guild) {
      const parts = customId.split('_');
      const channelId = parts[1];
      const mention = parts[2] === 'none' ? '' : parts[2];

      const targetChannel = guild.channels.cache.get(channelId) as TextChannel | undefined;
      if (!targetChannel) {
        await interaction.reply({ content: 'Target channel not found.', ephemeral: true });
        return;
      }

      const title = interaction.fields.getTextInputValue('announce_title');
      const body = interaction.fields.getTextInputValue('announce_body');
      const colorInput = interaction.fields.getTextInputValue('announce_color').trim();

      let color = 0xf59e0b;
      if (colorInput) {
        const parsed = parseInt(colorInput.replace('#', ''), 16);
        if (!isNaN(parsed)) color = parsed;
      }

      const embed = new EmbedBuilder()
        .setColor(color)
        .setTitle(title)
        .setDescription(body)
        .setAuthor({ name: interaction.user.tag, iconURL: interaction.user.displayAvatarURL() })
        .setTimestamp();

      await targetChannel.send({ content: mention || undefined, embeds: [embed] });
      await interaction.reply({ content: `Announcement posted in ${targetChannel}!`, ephemeral: true });
      return;
    }
  }
}
