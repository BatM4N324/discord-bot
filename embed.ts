import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  TextChannel,
  GuildMember,
} from 'discord.js';
import type { Command } from '../types.js';

const embed: Command = {
  data: new SlashCommandBuilder()
    .setName('embed')
    .setDescription('Create a custom embed message')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
    .setDMPermission(false)
    .addChannelOption(o =>
      o.setName('channel').setDescription('Channel to send the embed in (defaults to current)').setRequired(false),
    ),

  async execute(interaction) {
    const targetChannel = (interaction.options.getChannel('channel') ?? interaction.channel) as TextChannel;

    const modal = new ModalBuilder()
      .setCustomId(`embed_create_${targetChannel.id}`)
      .setTitle('Create Embed');

    modal.addComponents(
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('embed_title')
          .setLabel('Title')
          .setStyle(TextInputStyle.Short)
          .setMaxLength(256)
          .setRequired(false),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('embed_description')
          .setLabel('Description')
          .setStyle(TextInputStyle.Paragraph)
          .setMaxLength(4000)
          .setRequired(true),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('embed_color')
          .setLabel('Color (hex, e.g. #6366f1)')
          .setStyle(TextInputStyle.Short)
          .setMaxLength(7)
          .setRequired(false)
          .setPlaceholder('#6366f1'),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('embed_image')
          .setLabel('Image URL (optional)')
          .setStyle(TextInputStyle.Short)
          .setRequired(false),
      ),
      new ActionRowBuilder<TextInputBuilder>().addComponents(
        new TextInputBuilder()
          .setCustomId('embed_footer')
          .setLabel('Footer text (optional)')
          .setStyle(TextInputStyle.Short)
          .setMaxLength(256)
          .setRequired(false),
      ),
    );

    await interaction.showModal(modal);
  },
};

export default embed;
