import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  TextChannel,
} from 'discord.js';
import type { Command } from '../types.js';

const announce: Command = {
  data: new SlashCommandBuilder()
    .setName('announce')
    .setDescription('Post a formatted announcement')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .setDMPermission(false)
    .addChannelOption(o =>
      o.setName('channel').setDescription('Channel to post in (defaults to current)').setRequired(false),
    )
    .addStringOption(o =>
      o.setName('mention').setDescription('Mention before the announcement (e.g. @everyone)').setRequired(false)
        .addChoices(
          { name: '@everyone', value: '@everyone' },
          { name: '@here', value: '@here' },
          { name: 'None', value: 'none' },
        ),
    ),

  async execute(interaction) {
    const targetChannel = (interaction.options.getChannel('channel') ?? interaction.channel) as TextChannel;
    const mention = interaction.options.getString('mention') ?? 'none';

    const modal = new ModalBuilder()
      .setCustomId(`announce_${targetChannel.id}_${mention}`)
      .setTitle('Create Announcement');

    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('announce_title')
          .setLabel('Title')
          .setStyle(TextInputStyle.Short)
          .setMaxLength(256)
          .setRequired(true),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('announce_body')
          .setLabel('Message')
          .setStyle(TextInputStyle.Paragraph)
          .setMaxLength(3000)
          .setRequired(true),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('announce_color')
          .setLabel('Color (hex, e.g. #f59e0b)')
          .setStyle(TextInputStyle.Short)
          .setMaxLength(7)
          .setRequired(false)
          .setPlaceholder('#f59e0b'),
      ),
    );

    await interaction.showModal(modal);
  },
};

export default announce;
