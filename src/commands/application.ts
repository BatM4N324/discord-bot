import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  TextChannel,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  GuildMember,
} from 'discord.js';
import type { Command } from '../types.js';
import { getGuildConfig, updateGuildConfig } from '../utils/config.js';

const application: Command = {
  data: new SlashCommandBuilder()
    .setName('application')
    .setDescription('Manage the application system')
    .setDMPermission(false)
    .addSubcommand(sub =>
      sub
        .setName('addposition')
        .setDescription('Add an application position (Admin only)')
        .addStringOption(o => o.setName('name').setDescription('Position name').setRequired(true))
        .addStringOption(o => o.setName('q1').setDescription('Question 1').setRequired(true))
        .addStringOption(o => o.setName('q2').setDescription('Question 2').setRequired(false))
        .addStringOption(o => o.setName('q3').setDescription('Question 3').setRequired(false))
        .addStringOption(o => o.setName('q4').setDescription('Question 4').setRequired(false))
        .addStringOption(o => o.setName('q5').setDescription('Question 5').setRequired(false)),
    )
    .addSubcommand(sub =>
      sub
        .setName('removeposition')
        .setDescription('Remove an application position (Admin only)')
        .addStringOption(o => o.setName('name').setDescription('Position name to remove').setRequired(true)),
    )
    .addSubcommand(sub =>
      sub
        .setName('setchannel')
        .setDescription('Set the channel where applications are posted (Admin only)')
        .addChannelOption(o =>
          o.setName('channel').setDescription('Applications channel').setRequired(true),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('apply')
        .setDescription('Apply for a position')
        .addStringOption(o =>
          o.setName('position').setDescription('Position to apply for').setRequired(true),
        ),
    )
    .addSubcommand(sub => sub.setName('list').setDescription('List all available positions')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild!;
    const config = getGuildConfig(guild.id);
    const member = interaction.member as GuildMember;

    if (sub === 'addposition') {
      if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
        return;
      }

      const name = interaction.options.getString('name', true);
      const questions = [1, 2, 3, 4, 5]
        .map(i => interaction.options.getString(`q${i}`))
        .filter((q): q is string => q !== null);

      const existing = config.application_positions.findIndex(
        p => p.name.toLowerCase() === name.toLowerCase(),
      );

      const positions = [...config.application_positions];
      if (existing !== -1) {
        positions[existing] = { name, questions };
      } else {
        positions.push({ name, questions });
      }

      updateGuildConfig(guild.id, { application_positions: positions });
      await interaction.reply({ content: `Position **${name}** saved with ${questions.length} question(s).`, ephemeral: true });
    }

    if (sub === 'removeposition') {
      if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
        return;
      }

      const name = interaction.options.getString('name', true);
      const positions = config.application_positions.filter(
        p => p.name.toLowerCase() !== name.toLowerCase(),
      );
      updateGuildConfig(guild.id, { application_positions: positions });
      await interaction.reply({ content: `Position **${name}** removed.`, ephemeral: true });
    }

    if (sub === 'setchannel') {
      if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
        return;
      }

      const channel = interaction.options.getChannel('channel', true);
      updateGuildConfig(guild.id, { application_channel: channel.id });
      await interaction.reply({ content: `Applications will be posted in <#${channel.id}>.`, ephemeral: true });
    }

    if (sub === 'list') {
      const positions = config.application_positions;
      if (positions.length === 0) {
        await interaction.reply({ content: 'No positions are currently available.', ephemeral: true });
        return;
      }

      const embed = new EmbedBuilder()
        .setColor(0x6366f1)
        .setTitle('Open Positions')
        .setDescription(
          positions.map((p, i) => `**${i + 1}.** ${p.name} (${p.questions.length} questions)`).join('\n'),
        )
        .setFooter({ text: 'Use /application apply <position> to apply' })
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });
    }

    if (sub === 'apply') {
      const positionName = interaction.options.getString('position', true);
      const position = config.application_positions.find(
        p => p.name.toLowerCase() === positionName.toLowerCase(),
      );

      if (!position) {
        await interaction.reply({
          content: `Position **${positionName}** not found. Use \`/application list\` to see available positions.`,
          ephemeral: true,
        });
        return;
      }

      const modal = new ModalBuilder()
        .setCustomId(`apply_${position.name}`)
        .setTitle(`Apply for ${position.name}`);

      const inputs = position.questions.slice(0, 5).map((q, i) =>
        new ActionRowBuilder<TextInputBuilder>().addComponents(
          new TextInputBuilder()
            .setCustomId(`answer_${i}`)
            .setLabel(q.length > 45 ? q.substring(0, 42) + '...' : q)
            .setStyle(TextInputStyle.Paragraph)
            .setMaxLength(500)
            .setRequired(true),
        ),
      );

      modal.addComponents(...inputs);
      await interaction.showModal(modal);
    }
  },
};

export default application;
