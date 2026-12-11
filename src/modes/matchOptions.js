// Shared Đấu Bot setup values. P05's setup sheet writes here; the match reads it at start.
import { MATCH, BOT } from '../config.js';
import { S } from '../strings.js';

export const matchOptions = { points: MATCH.winPoints, level: S.bot.medium, skills: true };

export function setMatchOptions(o = {}) {
  if (o.points === 11 || o.points === 21) matchOptions.points = o.points;
  if (BOT.levels[o.level]) matchOptions.level = o.level;
  if (typeof o.skills === 'boolean') matchOptions.skills = o.skills;
  return matchOptions;
}
