import { SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, TextChannel, GuildMember } from 'discord.js';
import type { Command } from '../types.js';
import { getGuildConfig, updateGuildConfig } from '../utils/config.js';

const welcome: Command = {
  data: new SlashCommandBuilder()
    .setName('welcome')
    .setDescription('Configure the welcome system')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild)
    .setDMPermission(false)
    .addSubcommand(sub =>
      sub
        .setName('setup')
        .setDescription('Set the welcome channel')
        .addChannelOption(o =>
          o.setName('channel').setDescription('Channel to send welcome messages').setRequired(true),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('message')
        .setDescription('Customize the welcome message')
        .addStringOption(o =>
          o
            .setName('text')
            .setDescription(
              'Message text. Use {user}, {server}, {count}, {mention}',
            )
            .setRequired(true),
        ),
    )
    .addSubcommand(sub =>
      sub.setName('test').setDescription('Preview the welcome message with your account'),
    )
    .addSubcommand(sub => sub.setName('disable').setDescription('Disable welcome messages'))
    .addSubcommand(sub => sub.setName('status').setDescription('Show current welcome configuration')),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild!;
    const config = getGuildConfig(guild.id);

    if (sub === 'setup') {
      const channel = interaction.options.getChannel('channel', true);
      updateGuildConfig(guild.id, { welcome_channel: channel.id, welcome_enabled: true });
      await interaction.reply({ content: `Welcome messages will be sent in <#${channel.id}>.` });
    }

    if (sub === 'message') {
      const text = interaction.options.getString('text', true);
      updateGuildConfig(guild.id, { welcome_message: text });
      await interaction.reply({
        content: `Welcome message updated!\nPreview: ${formatWelcomeMessage(text, interaction.user.username, guild.name, guild.memberCount)}`,
      });
    }

    if (sub === 'test') {
      const channelId = config.welcome_channel;
      if (!channelId || !config.welcome_enabled) {
        await interaction.reply({ content: 'Welcome system is not configured. Use `/welcome setup` first.', ephemeral: true });
        return;
      }

      const member = interaction.member as GuildMember;
      await interaction.reply({ content: 'Sending test welcome message...', ephemeral: true });
      await sendWelcomeMessage(guild, member, config);
    }

    if (sub === 'disable') {
      updateGuildConfig(guild.id, { welcome_enabled: false });
      await interaction.reply({ content: 'Welcome messages have been disabled.' });
    }

    if (sub === 'status') {
      await interaction.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x22c55e)
            .setTitle('Welcome System Status')
            .addFields(
              {
                name: 'Status',
                value: config.welcome_enabled ? 'Enabled' : 'Disabled',
                inline: true,
              },
              {
                name: 'Channel',
                value: config.welcome_channel ? `<#${config.welcome_channel}>` : 'Not configured',
                inline: true,
              },
              { name: 'Message Template', value: config.welcome_message, inline: false },
              {
                name: 'Variables',
                value: '`{user}` — username\n`{mention}` — mention\n`{server}` — server name\n`{count}` — member count',
                inline: false,
              },
            )
            .setTimestamp(),
        ],
        ephemeral: true,
      });
    }
  },
};

export function formatWelcomeMessage(
  template: string,
  username: string,
  serverName: string,
  count: number,
  mention?: string,
): string {
  return template
    .replace(/\{user\}/g, username)
    .replace(/\{mention\}/g, mention ?? `@${username}`)
    .replace(/\{server\}/g, serverName)
    .replace(/\{count\}/g, String(count));
}

export async function sendWelcomeMessage(
  guild: import('discord.js').Guild,
  member: GuildMember,
  config: import('../utils/config.js').GuildConfig,
): Promise<void> {
  if (!config.welcome_channel || !config.welcome_enabled) return;

  const channel = guild.channels.cache.get(config.welcome_channel) as TextChannel | undefined;
  if (!channel) return;

  const message = formatWelcomeMessage(
    config.welcome_message,
    member.user.username,
    guild.name,
    guild.memberCount,
    member.toString(),
  );

  const embed = new EmbedBuilder()
    .setColor(0x22c55e)
    .setTitle(`Welcome to ${guild.name}!`)
    .setDescription(message)
    .setThumbnail(member.user.displayAvatarURL({ size: 256 }))
    .addFields(
      { name: 'Account Created', value: `<t:${Math.floor(member.user.createdTimestamp / 1000)}:R>`, inline: true },
      { name: 'Member Count', value: `#${guild.memberCount}`, inline: true },
    )
    .setTimestamp();

  await channel.send({ content: member.toString(), embeds: [embed] });
}

export default welcome;
