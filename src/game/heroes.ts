import type { HeroId, Player } from './types';
import {
  MITYA_HEALTH_DOWN_SKILL, MITYA_DAMAGE_UP_SKILL, TOSHIK_HEALTH_UP_SKILL_PROCENT,
  TOSHIK_PASSIVE_SKILL_PROCENT, KOLYA_SKILL_PROCENT, TEMICH_SKILL_CHANCE,
} from './constants';

export interface HeroDef {
  id: HeroId;
  name: string;
  icon: string;
  health: number;
  damage: number;
  criticalChance: number;
  missChance: number;
  lifesteal: number;
  regeneration: number;
  skillName: string;
  description: string;
}

export const HEROES: HeroDef[] = [
  {
    id: 'mitya', name: 'Митя', icon: '👨‍🔬',
    health: 800, damage: 100, criticalChance: 0, missChance: 0, lifesteal: 20, regeneration: 0,
    skillName: 'Бахнуть эликсир',
    description: 'Мастер отсоса жизни. Любитель губительно-усиливающих эликсиров, будь с ними осторожен.',
  },
  {
    id: 'sanya', name: 'Саня', icon: '💇',
    health: 1000, damage: 200, criticalChance: 30, missChance: 0, lifesteal: 0, regeneration: 0,
    skillName: 'Кинуть ножницы',
    description: 'Эзотерический парикмахер. Мастер чистого белого неделимого броска ножницами.',
  },
  {
    id: 'toshik', name: 'Тошик', icon: '🦹‍♂️',
    health: 1500, damage: 100, criticalChance: 0, missChance: 0, lifesteal: 0, regeneration: 0,
    skillName: 'Сесть медитировать',
    description: 'Псайтанковый медитатор. Больше здоровья — больше силы.',
  },
  {
    id: 'kolya', name: 'Коля', icon: '👨‍💻',
    health: 1200, damage: 100, criticalChance: 0, missChance: 0, lifesteal: 0, regeneration: 0,
    skillName: 'Хакнуть урон',
    description: 'Хипстерский программист. Падок на разочарование.',
  },
  {
    id: 'temich', name: 'Темич', icon: '🤷‍♂️',
    health: 800, damage: 150, criticalChance: 0, missChance: 15, lifesteal: 0, regeneration: 0,
    skillName: 'Навести суету',
    description: 'Нетикающий суетолог. Если не поймет что понес урон — значит этого не было.',
  },
];

export const getHeroDef = (id: HeroId): HeroDef => {
  const h = HEROES.find(x => x.id === id);
  if (!h) throw new Error(`Unknown hero: ${id}`);
  return h;
};

export function createPlayer(id: HeroId): Player {
  const h = getHeroDef(id);
  return {
    heroId: h.id,
    name: h.name,
    icon: h.icon,
    skillName: h.skillName,
    description: h.description,
    health: h.health,
    maxHealth: h.health,
    damage: h.damage,
    criticalChance: h.criticalChance,
    missChance: h.missChance,
    lifesteal: h.lifesteal,
    regeneration: h.regeneration,
    item: 'Пусто',
    allItems: [],
    cooldown: 0,
    stanTimer: 0,
    mityaElixirCount: 0,
    poison: false,
    bleeding: false,
    silence: false,
    immunity: false,
    policeWanted: 0,
    returnalValue: 0,
  };
}

export const HERO_SKILL_INFO: Record<HeroId, string> = {
  mitya: `Тратит ${MITYA_HEALTH_DOWN_SKILL} HP, увеличивает урон на ${MITYA_DAMAGE_UP_SKILL}. Перезарядка — 1 ход.`,
  sanya: 'Наносит боссу случайный урон от 50 до 500. Перезарядка — 3 хода.',
  toshik: `Восстанавливает ${TOSHIK_HEALTH_UP_SKILL_PROCENT}% здоровья. Перезарядка — 2 хода. Пассивно получает +${TOSHIK_PASSIVE_SKILL_PROCENT}% текущего HP к урону после победы.`,
  kolya: `Переносит ${KOLYA_SKILL_PROCENT}% текущего урона босса в собственный урон. Перезарядка — 3 хода.`,
  temich: `С вероятностью ${TEMICH_SKILL_CHANCE}% меняется здоровьем с боссом; иначе оглушает себя на ход. Перезарядка при успехе — 1 ход.`,
};