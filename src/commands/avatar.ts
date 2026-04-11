import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import type { Command } from '../types.js';

const avatar: Command = {
  data: new SlashCommandBuilder()
    .setName('avatar')
    .setDescription("Get a user's avatar in full size")
    .addUserOption(o =>
      o.setName('user').setDescription('User to get avatar for (defaults to yourself)').setRequired(false),
    ),

  async execute(interaction) {
    const target = interaction.options.getUser('user') ?? interaction.user;
    const member = interaction.guild?.members.cache.get(target.id);

    const globalUrl = target.displayAvatarURL({ size: 4096, forceStatic: false });
    const serverUrl = member?.displayAvatarURL({ size: 4096, forceStatic: false });

    const embed = new EmbedBuilder()
      .setColor(0x6366f1)
      .setTitle(`${target.username}'s Avatar`)
      .setImage(serverUrl ?? globalUrl)
      .setTimestamp();

    const links: string[] = [`[Global](${globalUrl})`];
    if (serverUrl && serverUrl !== globalUrl) links.push(`[Server](${serverUrl})`);
    embed.setDescription(links.join(' · '));

    await interaction.reply({ embeds: [embed] });
  },
};

export default avatar;
