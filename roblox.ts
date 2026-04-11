import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import type { Command } from '../types.js';

interface RobloxUser {
  id: number;
  name: string;
  displayName: string;
  description: string;
  created: string;
  isBanned: boolean;
  hasVerifiedBadge: boolean;
}

interface SearchResult {
  data: Array<{ id: number; name: string; displayName: string }>;
}

interface CountResult {
  count: number;
}

interface ThumbnailResult {
  data: Array<{ imageUrl: string; state: string }>;
}

interface PresenceResult {
  userPresences: Array<{
    userPresenceType: number;
    lastLocation: string;
    placeId?: number;
    lastOnline: string;
  }>;
}

const PRESENCE_LABELS: Record<number, string> = {
  0: '⚫ Offline',
  1: '🟡 On Website',
  2: '🟢 In Game',
  3: '🔵 In Studio',
};

async function fetchJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

const roblox: Command = {
  data: new SlashCommandBuilder()
    .setName('roblox')
    .setDescription('Look up a Roblox player profile')
    .addSubcommand(sub =>
      sub
        .setName('user')
        .setDescription('Search a Roblox user by username')
        .addStringOption(o =>
          o.setName('username').setDescription('Roblox username').setRequired(true),
        ),
    ),

  async execute(interaction) {
    await interaction.deferReply();

    const username = interaction.options.getString('username', true).trim();

    try {
      // Search for user
      const search = await fetchJson<SearchResult>(
        `https://users.roblox.com/v1/users/search?keyword=${encodeURIComponent(username)}&limit=6`,
      );

      if (!search.data || search.data.length === 0) {
        await interaction.editReply({ content: `No Roblox user found for **${username}**.` });
        return;
      }

      // Find exact match first, then fall back to first result
      const match =
        search.data.find(u => u.name.toLowerCase() === username.toLowerCase()) ?? search.data[0];
      const userId = match.id;

      // Fetch full user info, counts, and avatar in parallel
      const [user, friendCount, followerCount, followingCount, presence, thumbnail] =
        await Promise.allSettled([
          fetchJson<RobloxUser>(`https://users.roblox.com/v1/users/${userId}`),
          fetchJson<CountResult>(`https://friends.roblox.com/v1/users/${userId}/friends/count`),
          fetchJson<CountResult>(`https://friends.roblox.com/v1/users/${userId}/followers/count`),
          fetchJson<CountResult>(`https://friends.roblox.com/v1/users/${userId}/followings/count`),
          fetchJson<PresenceResult>('https://presence.roblox.com/v1/presence/users', {
            method: 'POST',
            body: JSON.stringify({ userIds: [userId] }),
          }),
          fetchJson<ThumbnailResult>(
            `https://thumbnails.roblox.com/v1/users/avatar-headshot?userIds=${userId}&size=420x420&format=Png&isCircular=false`,
          ),
        ]);

      const userData = user.status === 'fulfilled' ? user.value : null;
      if (!userData) {
        await interaction.editReply({ content: `Failed to load user data for **${username}**.` });
        return;
      }

      const friends = friendCount.status === 'fulfilled' ? friendCount.value.count : 0;
      const followers = followerCount.status === 'fulfilled' ? followerCount.value.count : 0;
      const following = followingCount.status === 'fulfilled' ? followingCount.value.count : 0;
      const presenceData =
        presence.status === 'fulfilled' ? presence.value.userPresences[0] : null;
      const avatarUrl =
        thumbnail.status === 'fulfilled' && thumbnail.value.data[0]?.imageUrl
          ? thumbnail.value.data[0].imageUrl
          : null;

      const presenceText = presenceData
        ? (PRESENCE_LABELS[presenceData.userPresenceType] ?? '⚫ Offline')
        : '⚫ Offline';
      const lastOnline = presenceData?.lastOnline
        ? `<t:${Math.floor(new Date(presenceData.lastOnline).getTime() / 1000)}:R>`
        : 'Unknown';

      const joinDate = `<t:${Math.floor(new Date(userData.created).getTime() / 1000)}:D>`;

      const embed = new EmbedBuilder()
        .setColor(0xe74c3c)
        .setTitle(
          `${userData.displayName}${userData.hasVerifiedBadge ? ' ✔' : ''} (@${userData.name})`,
        )
        .setURL(`https://www.roblox.com/users/${userId}/profile`)
        .setThumbnail(avatarUrl)
        .addFields(
          { name: 'User ID', value: String(userId), inline: true },
          { name: 'Status', value: presenceText, inline: true },
          { name: 'Last Online', value: lastOnline, inline: true },
          { name: 'Joined Roblox', value: joinDate, inline: true },
          { name: 'Friends', value: friends.toLocaleString(), inline: true },
          { name: 'Followers', value: followers.toLocaleString(), inline: true },
          { name: 'Following', value: following.toLocaleString(), inline: true },
          { name: 'Banned', value: userData.isBanned ? '🔴 Yes' : '🟢 No', inline: true },
          { name: 'Verified Badge', value: userData.hasVerifiedBadge ? '✔ Yes' : 'No', inline: true },
        )
        .setTimestamp();

      if (userData.description?.trim()) {
        const desc = userData.description.length > 200
          ? userData.description.substring(0, 200) + '...'
          : userData.description;
        embed.setDescription(desc);
      }

      embed.setFooter({ text: 'Data from Roblox API • roblox.com' });

      await interaction.editReply({ embeds: [embed] });
    } catch (err) {
      console.error('Roblox API error:', err);
      await interaction.editReply({
        content: `Failed to fetch Roblox data for **${username}**. The user may not exist or the API is unavailable.`,
      });
    }
  },
};

export default roblox;
