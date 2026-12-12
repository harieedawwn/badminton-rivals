// One line per skill. ids match src/meta/catalog.js.
import wind from './wind.js';
import robot from './robot.js';
import flash from './flash.js';
import giant from './giant.js';
import endless from './endless.js';
import fire from './fire.js';
import mirage from './mirage.js';
import chant from './chant.js';
import voidSkill from './void.js';

export const SKILL_LIST = [wind, robot, flash, giant, endless, fire, mirage, chant, voidSkill];
export const REGISTRY = Object.fromEntries(SKILL_LIST.map((s) => [s.id, s]));
