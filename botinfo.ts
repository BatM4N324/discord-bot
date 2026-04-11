import { SlashCommandBuilder, EmbedBuilder, version as djsVersion } from 'discord.js';
import { execSync } from 'child_process';
import type { Command } from '../types.js';

const botinfo: Command = {
  data: new SlashCommandBuilder().setName('botinfo').setDescription('View information about this bot'),

  async execute(interaction) {
    const client = interaction.client;
    const uptime = process.uptime();
    const hours = Math.floor(uptime / 3600);
    const minutes = Math.floor((uptime % 3600) / 60);
    const seconds = Math.floor(uptime % 60);
    const uptimeStr = `${hours}h ${minutes}m ${seconds}s`;

    const memUsage = process.memoryUsage();
    const memMB = (memUsage.heapUsed / 1024 / 1024).toFixed(1);

    let nodeVersion = process.version;

    const embed = new EmbedBuilder()
      .setColor(0x6366f1)
      .setTitle(client.user?.username ?? 'Bot Info')
      .setThumbnail(client.user?.displayAvatarURL({ size: 256 }) ?? null)
      .addFields(
        { name: 'Servers', value: client.guilds.cache.size.toLocaleString(), inline: true },
        { name: 'Users', value: client.users.cache.size.toLocaleString(), inline: true },
        { name: 'Uptime', value: uptimeStr, inline: true },
        { name: 'Ping', value: `${client.ws.ping}ms`, inline: true },
        { name: 'Memory', value: `${memMB} MB`, inline: true },
        { name: 'Channels', value: client.channels.cache.size.toLocaleString(), inline: true },
        { name: 'Discord.js', value: `v${djsVersion}`, inline: true },
        { name: 'Node.js', value: nodeVersion, inline: true },
      )
      .setFooter({ text: `Bot ID: ${client.user?.id}` })
      .setTimestamp();

    await interaction.reply({ embeds: [embed] });
  },
};

export default botinfo;
