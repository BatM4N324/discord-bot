import {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  GuildMember,
} from 'discord.js';
import type { Command } from '../types.js';
import {
  getUserLevel,
  getUserRank,
  getLeaderboard,
  setUserXp,
  setUserLevel,
  resetUserLevel,
  xpProgress,
  makeProgressBar,
  totalXpForLevel,
} from '../utils/levels.js';
import { getGuildConfig, updateGuildConfig } from '../utils/config.js';

const level: Command = {
  data: new SlashCommandBuilder()
    .setName('level')
    .setDescription('Leveling system commands')
    .setDMPermission(false)
    .addSubcommand(sub =>
      sub
        .setName('rank')
        .setDescription('View your rank card or another member')
        .addUserOption(o =>
          o.setName('user').setDescription('Member to check (defaults to yourself)').setRequired(false),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('leaderboard')
        .setDescription('View the server leaderboard'),
    )
    .addSubcommand(sub =>
      sub
        .setName('setxp')
        .setDescription('Set a member XP (Admin only)')
        .addUserOption(o => o.setName('user').setDescription('Target user').setRequired(true))
        .addIntegerOption(o => o.setName('amount').setDescription('XP amount').setRequired(true).setMinValue(0)),
    )
    .addSubcommand(sub =>
      sub
        .setName('setlevel')
        .setDescription('Set a member level (Admin only)')
        .addUserOption(o => o.setName('user').setDescription('Target user').setRequired(true))
        .addIntegerOption(o =>
          o.setName('amount').setDescription('Level').setRequired(true).setMinValue(0),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('reset')
        .setDescription('Reset a member level (Admin only)')
        .addUserOption(o => o.setName('user').setDescription('Target user').setRequired(true)),
    )
    .addSubcommand(sub =>
      sub
        .setName('setup')
        .setDescription('Configure leveling settings (Admin only)')
        .addChannelOption(o =>
          o.setName('channel').setDescription('Channel to announce level-ups (leave empty to disable)').setRequired(false),
        )
        .addBooleanOption(o =>
          o.setName('announce').setDescription('Announce level-ups? (default: true)').setRequired(false),
        )
        .addNumberOption(o =>
          o.setName('multiplier').setDescription('XP multiplier (default: 1)').setRequired(false).setMinValue(0.1).setMaxValue(5),
        ),
    )
    .addSubcommand(sub =>
      sub
        .setName('addrole')
        .setDescription('Add a role reward for reaching a level (Admin only)')
        .addIntegerOption(o => o.setName('level').setDescription('Level to reward').setRequired(true).setMinValue(1))
        .addRoleOption(o => o.setName('role').setDescription('Role to assign').setRequired(true)),
    )
    .addSubcommand(sub =>
      sub
        .setName('removerole')
        .setDescription('Remove a level role reward (Admin only)')
        .addIntegerOption(o => o.setName('level').setDescription('Level to remove reward from').setRequired(true)),
    ),

  async execute(interaction) {
    const sub = interaction.options.getSubcommand();
    const guild = interaction.guild!;
    const config = getGuildConfig(guild.id);
    const member = interaction.member as GuildMember;

    if (sub === 'rank') {
      const target = interaction.options.getUser('user') ?? interaction.user;
      const data = getUserLevel(guild.id, target.id);
      const rank = getUserRank(guild.id, target.id);
      const { current, needed } = xpProgress(data.xp, data.level);
      const bar = makeProgressBar(current, needed);

      const embed = new EmbedBuilder()
        .setColor(0x6366f1)
        .setAuthor({ name: target.tag, iconURL: target.displayAvatarURL() })
        .setTitle('Rank Card')
        .setDescription(
          [
            `**Level:** ${data.level}`,
            `**Rank:** #${rank === -1 ? 'N/A' : rank}`,
            `**XP:** ${data.xp.toLocaleString()} total`,
            `**Messages:** ${data.messages.toLocaleString()}`,
            ``,
            `**Progress to Level ${data.level + 1}**`,
            `\`${bar}\` ${current.toLocaleString()} / ${needed.toLocaleString()} XP`,
          ].join('\n'),
        )
        .setThumbnail(target.displayAvatarURL({ size: 256 }))
        .setTimestamp();

      await interaction.reply({ embeds: [embed] });
    }

    if (sub === 'leaderboard') {
      const lb = getLeaderboard(guild.id).slice(0, 100);
      if (lb.length === 0) {
        await interaction.reply({ content: 'No one has earned XP yet.', ephemeral: true });
        return;
      }

      const PAGE_SIZE = 10;
      const pages = Math.ceil(lb.length / PAGE_SIZE);

      const buildPage = async (page: number): Promise<EmbedBuilder> => {
        const start = page * PAGE_SIZE;
        const entries = lb.slice(start, start + PAGE_SIZE);
        const lines = await Promise.all(
          entries.map(async (u, i) => {
            let name = `<@${u.userId}>`;
            try {
              const gMember = await guild.members.fetch(u.userId).catch(() => null);
              if (gMember) name = gMember.displayName;
            } catch { /* ignore */ }
            return `**#${start + i + 1}** ${name} — Level ${u.level} · ${u.xp.toLocaleString()} XP`;
          }),
        );
        return new EmbedBuilder()
          .setColor(0x6366f1)
          .setTitle(`${guild.name} Leaderboard`)
          .setDescription(lines.join('\n'))
          .setFooter({ text: `Page ${page + 1} of ${pages} · ${lb.length} members ranked` })
          .setTimestamp();
      };

      const embed = await buildPage(0);
      const row =
        pages > 1
          ? new ActionRowBuilder<ButtonBuilder>().addComponents(
              new ButtonBuilder()
                .setCustomId('lb_prev_0')
                .setLabel('◀ Previous')
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(true),
              new ButtonBuilder()
                .setCustomId('lb_next_0')
                .setLabel('Next ▶')
                .setStyle(ButtonStyle.Primary)
                .setDisabled(pages <= 1),
            )
          : null;

      await interaction.reply({
        embeds: [embed],
        components: row ? [row] : [],
      });
    }

    if (sub === 'setxp') {
      if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
        return;
      }
      const target = interaction.options.getUser('user', true);
      const amount = interaction.options.getInteger('amount', true);
      const updated = setUserXp(guild.id, target.id, amount);
      await interaction.reply({
        content: `Set ${target.tag}'s XP to **${amount}** (Level ${updated.level}).`,
        ephemeral: true,
      });
    }

    if (sub === 'setlevel') {
      if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
        return;
      }
      const target = interaction.options.getUser('user', true);
      const amount = interaction.options.getInteger('amount', true);
      const updated = setUserLevel(guild.id, target.id, amount);
      await interaction.reply({
        content: `Set ${target.tag}'s level to **${amount}** (${updated.xp.toLocaleString()} XP).`,
        ephemeral: true,
      });
    }

    if (sub === 'reset') {
      if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
        return;
      }
      const target = interaction.options.getUser('user', true);
      resetUserLevel(guild.id, target.id);
      await interaction.reply({ content: `Reset ${target.tag}'s level and XP.`, ephemeral: true });
    }

    if (sub === 'setup') {
      if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
        return;
      }
      const channel = interaction.options.getChannel('channel');
      const announce = interaction.options.getBoolean('announce');
      const multiplier = interaction.options.getNumber('multiplier');
      const updates: Partial<import('../utils/config.js').GuildConfig> = {};
      if (channel !== null) updates.level_channel = channel?.id;
      if (announce !== null) updates.level_announce = announce;
      if (multiplier !== null) updates.xp_multiplier = multiplier;
      updateGuildConfig(guild.id, updates);
      await interaction.reply({ content: 'Leveling settings updated.', ephemeral: true });
    }

    if (sub === 'addrole') {
      if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
        return;
      }
      const lvl = interaction.options.getInteger('level', true);
      const role = interaction.options.getRole('role', true);
      const roles = { ...config.level_roles, [String(lvl)]: role.id };
      updateGuildConfig(guild.id, { level_roles: roles });
      await interaction.reply({
        content: `Members who reach Level ${lvl} will now receive the **${role.name}** role.`,
        ephemeral: true,
      });
    }

    if (sub === 'removerole') {
      if (!member.permissions.has(PermissionFlagsBits.Administrator)) {
        await interaction.reply({ content: 'Administrator permission required.', ephemeral: true });
        return;
      }
      const lvl = interaction.options.getInteger('level', true);
      const roles = { ...config.level_roles };
      delete roles[String(lvl)];
      updateGuildConfig(guild.id, { level_roles: roles });
      await interaction.reply({ content: `Removed role reward for Level ${lvl}.`, ephemeral: true });
    }
  },
};

export default level;
