import type { BotClient } from './types.js';
import { getAllGiveaways } from './utils/giveaways.js';
import { getGuildConfig, updateGuildConfig } from './utils/config.js';
import { pickQuestion, postQotd } from './commands/qotd.js';
import { endGiveaway } from './commands/giveaway.js';
import { TextChannel } from 'discord.js';

export function startScheduler(client: BotClient): void {
  setInterval(async () => {
    await checkGiveaways(client);
    await checkQotd(client);
  }, 30_000);
}

async function checkGiveaways(client: BotClient): Promise<void> {
  const now = new Date();
  const giveaways = getAllGiveaways();

  for (const giveaway of giveaways) {
    if (giveaway.ended) continue;
    if (new Date(giveaway.endTime) <= now) {
      try {
        await endGiveaway(giveaway, client);
      } catch (err) {
        console.error('Scheduler: failed to end giveaway', giveaway.messageId, err);
      }
    }
  }
}

async function checkQotd(client: BotClient): Promise<void> {
  const now = new Date();
  const currentHour = now.getUTCHours();
  const today = now.toDateString();

  for (const guild of client.guilds.cache.values()) {
    const config = getGuildConfig(guild.id);
    if (!config.qotd_channel) continue;
    if (config.qotd_hour === undefined) continue;
    if (config.qotd_last_date === today) continue;
    if (currentHour !== config.qotd_hour) continue;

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
}
