import type { BotClient } from './types.js';
import { getAllActiveGiveaways } from './utils/giveaways.js';
import { endGiveaway } from './commands/giveaway.js';
import { getGuildConfig, updateGuildConfig } from './utils/config.js';
import { postQotd, pickQuestion } from './commands/qotd.js';
import { TextChannel } from 'discord.js';

export function startScheduler(client: BotClient): void {
  setInterval(async () => {
    const now = Date.now();

    // Check for ended giveaways
    const activeGiveaways = getAllActiveGiveaways();
    for (const giveaway of activeGiveaways) {
      if (new Date(giveaway.endTime).getTime() <= now) {
        try {
          await endGiveaway(giveaway, client);
        } catch (err) {
          console.error('Scheduler: failed to end giveaway', giveaway.messageId, err);
        }
      }
    }

    // Check for QOTD
    const currentHour = new Date().getUTCHours();
    const today = new Date().toDateString();

    for (const guild of client.guilds.cache.values()) {
      const config = getGuildConfig(guild.id);
      if (!config.qotd_channel) continue;
      if (config.qotd_last_date === today) continue;
      if (config.qotd_hour !== currentHour) continue;

      const channel = guild.channels.cache.get(config.qotd_channel) as TextChannel | undefined;
      if (!channel) continue;

      try {
        const question = pickQuestion();
        await postQotd(channel, question);
        updateGuildConfig(guild.id, { qotd_last_date: today });
      } catch (err) {
        console.error('Scheduler: failed to post QOTD for guild', guild.id, err);
      }
    }
  }, 30_000); // Check every 30 seconds
}
