import type { Pers } from './types';

export const healthDown = (p: Pers, v: number) => { p.health -= v; };
export const healthDownProcent = (p: Pers, v: number) => { p.health -= Math.floor(p.health * v / 100); };
export const healthUp = (p: Pers, v: number) => { p.health += v; };
export const healthUpProcent = (p: Pers, v: number) => { p.health += Math.floor(p.health * v / 100); };
export const damageDown = (p: Pers, v: number) => { p.damage -= v; };
export const damageDownProcent = (p: Pers, v: number) => { p.damage -= Math.floor(p.damage * v / 100); };
export const damageUp = (p: Pers, v: number) => { p.damage += v; };
export const damageUpProcent = (p: Pers, v: number) => { p.damage += Math.floor(p.damage * v / 100); };
export const criticalChanceDown = (p: Pers, v: number) => { p.criticalChance -= v; };
export const criticalChanceUp = (p: Pers, v: number) => { p.criticalChance += v; };
export const missChanceDown = (p: Pers, v: number) => { p.missChance -= v; };
export const missChanceDownProcent = (p: Pers, v: number) => { p.missChance -= Math.floor(p.missChance * v / 100); };
export const missChanceUp = (p: Pers, v: number) => { p.missChance += v; };
export const missChanceUpProcent = (p: Pers, v: number) => { p.missChance += Math.floor(p.missChance * v / 100); };
export const lifestealDown = (p: Pers, v: number) => { p.lifesteal -= v; };
export const lifestealDownProcent = (p: Pers, v: number) => { p.lifesteal -= Math.floor(p.lifesteal * v / 100); };
export const lifestealUp = (p: Pers, v: number) => { p.lifesteal += v; };
export const lifestealUpProcent = (p: Pers, v: number) => { p.lifesteal += Math.floor(p.lifesteal * v / 100); };
export const regenerationDown = (p: Pers, v: number) => { p.regeneration -= v; };
export const regenerationUp = (p: Pers, v: number) => { p.regeneration += v; };

// FightFunctions.chance: random.randint(1,100) in range(1, x) → true, если выпало < x
export const chance = (percent: number): boolean => {
  const roll = Math.floor(Math.random() * 100) + 1; // 1..100
  return roll >= 1 && roll < percent;
};

export const randInt = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min;