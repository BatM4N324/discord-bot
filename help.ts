import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import type { Command } from '../types.js';

const PAGES = [
  {
    title: 'Moderation Commands',
    color: 0xef4444,
    fields: [
      { name: '/kick <user> [reason]', value: 'Kick a member from the server' },
      { name: '/ban <user> [reason] [days]', value: 'Ban a user' },
      { name: '/unban <user_id>', value: 'Unban a user by ID' },
      { name: '/timeout <user> <duration>', value: 'Timeout a member (1m–7d)' },
      { name: '/untimeout <user>', value: 'Remove a timeout' },
      { name: '/warn <user> <reason>', value: 'Issue a warning (auto-bans at threshold)' },
      { name: '/warnings <user>', value: 'View warning history' },
      { name: '/clearwarnings <user>', value: 'Clear all warnings' },
      { name: '/purge <amount> [user]', value: 'Bulk delete messages (up to 100)' },
      { name: '/slowmode <seconds>', value: 'Set channel slowmode (0 to disable)' },
      { name: '/lock [channel]', value: 'Prevent members from sending messages' },
      { name: '/unlock [channel]', value: 'Restore message permissions' },
      { name: '/nick <user> <name>', value: 'Change a member\'s nickname' },
      { name: '/role add/remove <user> <role>', value: 'Add or remove roles from a member' },
    ],
  },
  {
    title: 'Info & Utility',
    color: 0x6366f1,
    fields: [
      { name: '/userinfo [user]', value: 'View member details and warning count' },
      { name: '/serverinfo', value: 'View server statistics and details' },
      { name: '/avatar [user]', value: "Get a user's avatar in full size" },
      { name: '/botinfo', value: 'View bot statistics and version info' },
      { name: '/ping', value: 'Check bot latency and API response time' },
      { name: '/embed [channel]', value: 'Create a custom embed message' },
      { name: '/announce <channel> [message]', value: 'Post a formatted announcement' },
    ],
  },
  {
    title: 'Leveling System',
    color: 0x8b5cf6,
    fields: [
      { name: '/level rank [user]', value: 'View your rank card with XP progress bar' },
      { name: '/level leaderboard', value: 'Interactive paginated server leaderboard' },
      { name: '/level setxp <user> <amount>', value: 'Set a member\'s XP (Admin)' },
      { name: '/level setlevel <user> <level>', value: 'Set a member\'s level (Admin)' },
      { name: '/level reset <user>', value: 'Reset a member\'s progress (Admin)' },
      { name: '/level addrole <level> <role>', value: 'Add a role reward for a level (Admin)' },
      { name: '/level removerole <level>', value: 'Remove a level role reward (Admin)' },
      { name: '/level setup [channel] [announce] [multiplier]', value: 'Configure leveling (Admin)' },
    ],
  },
  {
    title: 'Community Features',
    color: 0x22c55e,
    fields: [
      { name: '/giveaway start <prize> <duration> [winners]', value: 'Start a timed giveaway' },
      { name: '/giveaway end <message_id>', value: 'End a giveaway early' },
      { name: '/giveaway reroll <message_id>', value: 'Reroll giveaway winners' },
      { name: '/qotd setup <channel> [hour]', value: 'Auto-post daily question (UTC hour)' },
      { name: '/qotd post', value: 'Post a question of the day immediately' },
      { name: '/starboard setup <channel> [threshold]', value: 'Configure ⭐ starboard' },
      { name: '/starboard threshold <amount>', value: 'Change the star threshold' },
    ],
  },
  {
    title: 'Modmail, Tickets & Applications',
    color: 0xf59e0b,
    fields: [
      { name: '/modmail setup <category>', value: 'Set category for modmail channels' },
      { name: '/modmail close [reason]', value: 'Close a modmail thread' },
      { name: '/ticket setup <category> <panel_channel>', value: 'Post a ticket panel with button' },
      { name: '/ticket close [reason]', value: 'Close a ticket channel' },
      { name: '/ticket add/remove <user>', value: 'Manage ticket access' },
      { name: '/application addposition <name> <questions>', value: 'Create an apply position' },
      { name: '/application apply <position>', value: 'Apply via modal form' },
      { name: '/application setchannel <channel>', value: 'Set where applications are posted' },
    ],
  },
  {
    title: 'Welcome & Verification',
    color: 0x06b6d4,
    fields: [
      { name: '/welcome setup <channel>', value: 'Enable welcome messages' },
      { name: '/welcome message <text>', value: 'Set message with {user} {mention} {server} {count}' },
      { name: '/welcome test', value: 'Preview welcome message' },
      { name: '/verification setup <role> [channel] [unverified_role]', value: 'Post verification button panel' },
      { name: '/verification disable', value: 'Remove verification configuration' },
      { name: '/roblox user <username>', value: 'Look up a Roblox player profile' },
    ],
  },
];

const help: Command = {
  data: new SlashCommandBuilder().setName('help').setDescription('Browse all bot commands by category'),

  async execute(interaction) {
    const page = 0;
    const embed = buildPage(page);
    const row = buildRow(page);
    await interaction.reply({ embeds: [embed], components: [row] });
  },
};

export function buildPage(page: number): EmbedBuilder {
  const p = PAGES[page];
  return new EmbedBuilder()
    .setColor(p.color)
    .setTitle(`📖 Help — ${p.title}`)
    .addFields(p.fields)
    .setFooter({ text: `Page ${page + 1} of ${PAGES.length}` })
    .setTimestamp();
}

export function buildRow(page: number): ActionRowBuilder<ButtonBuilder> {
  return new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setCustomId(`help_prev_${page}`)
      .setLabel('◀ Previous')
      .setStyle(ButtonStyle.Secondary)
      .setDisabled(page === 0),
    new ButtonBuilder()
      .setCustomId(`help_next_${page}`)
      .setLabel('Next ▶')
      .setStyle(ButtonStyle.Primary)
      .setDisabled(page >= PAGES.length - 1),
  );
}

export default help;
