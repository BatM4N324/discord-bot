import { GuildMember } from 'discord.js';
import { getGuildConfig } from '../utils/config.js';
import { sendWelcomeMessage } from '../commands/welcome.js';

export async function handleGuildMemberAdd(member: GuildMember): Promise<void> {
  const config = getGuildConfig(member.guild.id);
  await sendWelcomeMessage(member.guild, member, config);
}
