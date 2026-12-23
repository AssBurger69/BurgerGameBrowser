export type HeroId = 'mitya' | 'sanya' | 'toshik' | 'kolya' | 'temich';

export interface Pers {
  name: string;
  health: number;
  maxHealth: number;   // только для UI-полоски, в логике не участвует
  damage: number;
  criticalChance: number;
  missChance: number;
  lifesteal: number;
  regeneration: number;
}

export interface Player extends Pers {
  heroId: HeroId;
  icon: string;
  skillName: string;
  description: string;
  item: string;               // 'Пусто' или имя предмета
  allItems: string[];         // все полученные предметы/баффы за игру
  cooldown: number;
  stanTimer: number;
  mityaElixirCount: number;
  poison: boolean;
  bleeding: boolean;
  silence: boolean;
  immunity: boolean;
  policeWanted: number;       // было bool, чиним — число
}

export interface Boss extends Pers {
  icon: string;
  description: string;
  endSkillChance: number;
  returnalValue: number;
  stanTimer: number;
  skillMeterLevel: number;
  skillMeterLevelUp: number;
  resurrection: boolean;
  bleeding: boolean;
  poison: boolean;
  preludeSkillMessage: string | null;
  // параметры end-скиллов
  vivEndSkillDamageUp: number;
  kittyEndSkillDamage: number;
  drunkLehaEndSkillBoost: number;
  docLehaEndSkillDamage: number;
  melEndSkillDamage: number;
  dronEndSkillDamage: number;
  gladEndSkillDamage: number;
  gladEndSkillHealthUp: number;
  gladEndSkillCriticalUp: number;
  gladEndSkillDamageDown: number;
  shivaEndSkillCriticalUp: number;
  shivaEndSkillDamageUp: number;
}

export interface LogLine {
  id: number;
  text: string;
  kind: 'good' | 'bad' | 'system';
}

export type Phase = 'select' | 'battle' | 'won' | 'lost' | 'shops';