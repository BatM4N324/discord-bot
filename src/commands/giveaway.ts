import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  TextChannel,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from 'discord.js';
import type { Command } from '../types.js';
import { createGiveaway, getGiveaway, updateGiveaway, pickWinners, parseDuration } from '../utils/giveaways.js';

const giveaway: Command = {
  data: new SlashCommandBuilder()
    .setName('giveaway')
    .setDescription('Manage giveaways')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand(sub =>
      sub
        .setName('start')
        .setDescription('Start a new giveaway')
        .addStringOption(o => o.setName('prize').setDescription('What are you giving away?').setRequired(true))
        .addStringOption(o =>
          o
            .setName('duration')
            .setDescription('Duration (e.g. 1h, 30m, 2d, 1w)')
            .setRequired(true),
        )
        .addIntegerOption(o =>
          o
            .setName('winners')
            .setDescription('Number of winners (default: 1)')
            .setRequired(false)
            .setMinValue(1)
            .setMaxValue(20),
        )
        .addChannelOption(o =>
          o.setName('channel').setDescription('Channel to post in (defaults to current)').setRequired(false),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('end')
        .setDescription('End a giveaway early and pick winners')
        .addStringOption(o =>
          o.setName('message_id').setDescription('Message ID of the giveaway').setRequired(true),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('reroll')
        .setDescription('Reroll winners for an ended giveaway')
        .addStringOption(o =>
          o.setName('message_id').setDescription('Message ID of the giveaway').setRequired(true),
        ),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();

    if (sub === 'start') {
      const prize = interaction.options.getString('prize', true);
      const durationStr = interaction.options.getString('duration', true);
      const winnerCount = interaction.options.getInteger('winners') ?? 1;
      const targetChannel = (interaction.options.getChannel('channel') ?? interaction.channel) as TextChannel;

      const durationMs = parseDuration(durationStr);
      if (!durationMs || durationMs < 10_000) {
        await interaction.reply({ content: 'Invalid duration. Examples: `30m`, `2h`, `1d`, `1w`', ephemeral: true });
        return;
      }

      const endTime = new Date(Date.now() + durationMs);
      const winnersText = winnerCount === 1 ? '1 winner' : `${winnerCount} winners`;

      const embed = new EmbedBuilder()
        .setColor(0xf59e0b)
        .setTitle('🎉 GIVEAWAY 🎉')
        .setDescription(`**${prize}**\n\nClick the button below to enter!`)
        .addFields(
          { name: 'Hosted by', value: interaction.user.toString(), inline: true },
          { name: 'Winners', value: winnersText, inline: true },
          { name: 'Ends', value: `<t:${Math.floor(endTime.getTime() / 1000)}:R>`, inline: true },
          { name: 'Entries', value: '0', inline: true },
        )
        .setFooter({ text: `Ends at` })
        .setTimestamp(endTime);

      const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
        new ButtonBuilder()
          .setCustomId('giveaway_enter')
          .setLabel('Enter Giveaway')
          .setStyle(ButtonStyle.Primary)
          .setEmoji('🎉'),
      );

      const msg = await targetChannel.send({ embeds: [embed], components: [row] });

      createGiveaway({
        guildId: interaction.guildId!,
        channelId: targetChannel.id,
        messageId: msg.id,
        prize,
        winnerCount,
        endTime: endTime.toISOString(),
        ended: false,
        entries: [],
        hostId: interaction.user.id,
      });

      await interaction.reply({ content: `Giveaway started in ${targetChannel}!`, ephemeral: true });
    }

    if (sub === 'end') {
      const messageId = interaction.options.getString('message_id', true);
      const giveawayData = getGiveaway(messageId);

      if (!giveawayData) {
        await interaction.reply({ content: 'Giveaway not found.', ephemeral: true });
        return;
      }

      if (giveawayData.ended) {
        await interaction.reply({ content: 'This giveaway has already ended.', ephemeral: true });
        return;
      }

      await endGiveaway(giveawayData, interaction.client as import('../types.js').BotClient);
      await interaction.reply({ content: 'Giveaway ended!', ephemeral: true });
    }

    if (sub === 'reroll') {
      const messageId = interaction.options.getString('message_id', true);
      const giveawayData = getGiveaway(messageId);

      if (!giveawayData || !giveawayData.ended) {
        await interaction.reply({ content: 'Ended giveaway not found.', ephemeral: true });
        return;
      }

      const winners = pickWinners(giveawayData);
      const channel = interaction.channel as TextChannel;

      if (winners.length === 0) {
        await interaction.reply({ content: 'No entries to reroll from.', ephemeral: true });
        return;
      }

      const mentions = winners.map(id => `<@${id}>`).join(', ');
      await channel.send({
        content: `🎉 **Reroll!** New winner(s) for **${giveawayData.prize}**: ${mentions}! Congratulations!`,
      });

      await interaction.reply({ content: 'Rerolled winners!', ephemeral: true });
    }
  },
};

export async function endGiveaway(
  giveawayData: import('../utils/giveaways.js').Giveaway,
  client: import('../types.js').BotClient,
): Promise<void> {
  const { guildId, channelId, messageId, prize, entries, winnerCount } = giveawayData;
  updateGiveaway(messageId, { ended: true });

  const guild = client.guilds.cache.get(guildId);
  if (!guild) return;
  const channel = guild.channels.cache.get(channelId) as TextChannel | undefined;
  if (!channel) return;

  const winners = pickWinners(giveawayData);
  const winnerMentions = winners.length > 0 ? winners.map(id => `<@${id}>`).join(', ') : 'No valid entrants';

  const embed = new EmbedBuilder()
    .setColor(0x6b7280)
    .setTitle('🎉 GIVEAWAY ENDED')
    .setDescription(`**${prize}**`)
    .addFields(
      { name: 'Winners', value: winnerMentions, inline: true },
      { name: 'Total Entries', value: String(entries.length), inline: true },
    )
    .setTimestamp();

  try {
    const msg = await channel.messages.fetch(messageId);
    const disabledRow = new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId('giveaway_enter')
        .setLabel('Giveaway Ended')
        .setStyle(ButtonStyle.Secondary)
        .setEmoji('🎉')
        .setDisabled(true),
    );
    await msg.edit({ embeds: [embed], components: [disabledRow] });
  } catch {
    // message deleted or not found
  }

  if (winners.length > 0) {
    await channel.send({
      content: `🎉 Congratulations ${winnerMentions}! You won **${prize}**!\n<@${giveawayData.hostId}> please deliver the prize.`,
    });
  } else {
    await channel.send({ content: `😔 No valid entries for **${prize}**.` });
  }
}

export default giveaway;
