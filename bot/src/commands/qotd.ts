import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, TextChannel } from 'discord.js';
import type { Command } from '../types.js';
import { getGuildConfig, updateGuildConfig } from '../utils/config.js';

export const QUESTIONS = [
  'What is one skill you wish you had learned earlier in life?',
  'If you could have dinner with anyone, living or dead, who would it be?',
  'What is the most beautiful place you have ever visited?',
  'If you could live in any time period, which would you choose?',
  'What is something small that makes your day better?',
  'What book has had the greatest impact on your life?',
  'If you could master one instrument, which would it be?',
  'What is your favorite thing about the internet?',
  'Would you rather explore the ocean or outer space?',
  'What is a hobby you have always wanted to pick up?',
  'What is the best advice you have ever received?',
  'If you could speak any language fluently, which would it be?',
  'What fictional world would you most want to live in?',
  'What is something you are proud of that you rarely talk about?',
  'If you could change one thing about the world, what would it be?',
  'What is your favorite meal and why?',
  'What is a movie you can watch over and over again?',
  'Would you prefer to be famous or anonymous?',
  'What would your dream job look like?',
  'What is the most important quality in a friend?',
  'If you had one week with no responsibilities, what would you do?',
  'What technology do you think will define the next decade?',
  'What is one thing you wish more people knew about you?',
  'What was your favorite subject in school?',
  'If money were no object, where would you live?',
  'What is a challenge that made you stronger?',
  'What is the most interesting documentary you have watched?',
  'What makes you laugh the most?',
  'What is your biggest pet peeve?',
  'If you could have one superpower, what would it be?',
  'What is a tradition from your culture or family that you love?',
  'What does your ideal weekend look like?',
  'If you could only eat one cuisine for the rest of your life, which would it be?',
  'What is the bravest thing you have ever done?',
  'What game — video, board, or sport — could you play endlessly?',
  'What is something you recently learned that surprised you?',
  'Would you rather travel to the past or the future?',
  'What is your earliest happy memory?',
  'If you wrote a book, what genre would it be?',
  'What is one thing technology cannot replace?',
  'What habit has had the most positive impact on your life?',
  'If you could be an expert in any field overnight, which would you pick?',
  'What is something on your bucket list?',
  'What does success mean to you?',
  'What is the last thing that genuinely amazed you?',
  'If you could meet your past self, what would you say?',
  'What is a cause you care deeply about?',
  'Would you rather have more time or more money?',
  'What is the most creative thing you have ever made or done?',
  'What is a question you wish someone would ask you?',
];

const qotd: Command = {
  data: new SlashCommandBuilder()
    .setName('qotd')
    .setDescription('Configure or trigger the Question of the Day')
    .setDMPermission(false)
    .addSubcommand(sub =>
      sub
        .setName('setup')
        .setDescription('Set the QOTD channel and time (Admin only)')
        .addChannelOption(o =>
          o.setName('channel').setDescription('Channel to post the daily question').setRequired(true),
        )
        .addIntegerOption(o =>
          o
            .setName('hour')
            .setDescription('Hour to post (0–23, UTC, default: 9)')
            .setRequired(false)
            .setMinValue(0)
            .setMaxValue(23),
        ),
    )
    .addSubcommand(sub =>
      sub.setName('post').setDescription('Post a question of the day right now (Admin only)'),
    )
    .addSubcommand(sub => sub.setName('disable').setDescription('Disable QOTD (Admin only)')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild!;
    const config = getGuildConfig(guild.id);

    if (sub === 'setup') {
      if (
        !(interaction.member as import('discord.js').GuildMember).permissions.has(
          PermissionFlagsBits.ManageGuild,
        )
      ) {
        await interaction.reply({ content: 'Manage Server permission required.', ephemeral: true });
        return;
      }

      const channel = interaction.options.getChannel('channel', true);
      const hour = interaction.options.getInteger('hour') ?? 9;
      updateGuildConfig(guild.id, { qotd_channel: channel.id, qotd_hour: hour });

      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x8b5cf6)
            .setTitle('QOTD Configured')
            .setDescription(
              `A new question will be posted in <#${channel.id}> every day at **${hour}:00 UTC**.`,
            )
            .setTimestamp(),
        ],
      });
    }

    if (sub === 'post') {
      if (
        !(interaction.member as import('discord.js').GuildMember).permissions.has(
          PermissionFlagsBits.ManageGuild,
        )
      ) {
        await interaction.reply({ content: 'Manage Server permission required.', ephemeral: true });
        return;
      }

      const channelId = config.qotd_channel;
      if (!channelId) {
        await interaction.reply({ content: 'QOTD channel not configured. Use `/qotd setup` first.', ephemeral: true });
        return;
      }

      const channel = guild.channels.cache.get(channelId) as TextChannel | undefined;
      if (!channel) {
        await interaction.reply({ content: 'Configured QOTD channel not found.', ephemeral: true });
        return;
      }

      const question = pickQuestion();
      await postQotd(channel, question);
      updateGuildConfig(guild.id, { qotd_last_date: new Date().toDateString() });
      await interaction.reply({ content: 'Question of the Day posted!', ephemeral: true });
    }

    if (sub === 'disable') {
      updateGuildConfig(guild.id, { qotd_channel: undefined });
      await interaction.reply({ content: 'QOTD has been disabled.', ephemeral: true });
    }
  },
};

export function pickQuestion(): string {
  return QUESTIONS[Math.floor(Math.random() * QUESTIONS.length)];
}

export async function postQotd(channel: TextChannel, question: string): Promise<void> {
  const embed = new EmbedBuilder()
    .setColor(0x8b5cf6)
    .setTitle('Question of the Day')
    .setDescription(`**${question}**`)
    .setFooter({ text: 'Share your thoughts below!' })
    .setTimestamp();

  const msg = await channel.send({ embeds: [embed] });
  await msg.react('💬').catch(() => null);
}

export default qotd;
