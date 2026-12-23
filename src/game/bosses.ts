import type { Boss, Player } from './types';
import {
  VIV_END_SKILL_DAMAGE_UP, KITTY_END_SKILL_DAMAGE, DRUNK_LEHA_END_SKILL_BOOST,
  DOC_LEHA_END_SKILL_DAMAGE, MEL_END_SKILL_DAMAGE, DRON_END_SKILL_DAMAGE,
  GLAD_END_SKILL_DAMAGE, GLAD_END_SKILL_HEALTH_UP, GLAD_END_SKILL_CRITICAL_UP,
  GLAD_END_SKILL_DAMAGE_DOWN, SHIVA_END_SKILL_CRITICAL_UP, SHIVA_END_SKILL_DAMAGE_UP,
} from './constants';
import { randInt } from './effects';

export const BOSS_NAMES = {
  Palich: 'Палыч',
  Chaikovskii: 'Чайковский',
  Viv: 'Вив',
  Sasha: 'Саша Шлякин',
  Tvar: 'Качаловская Тварь',
  Randomich: 'Рандом Рандомыч',
  Kitty: 'Котенок-тролль',
  Inkvisizia: 'Инквизиция',
  DocLeha: 'Доктор Леха',
  DrunkLeha: 'Пьяный Леха',
  Mel: 'Мел',
  Redhead: 'Рыжий',
  Sledovatel: 'Следователь',
  Doner: 'Донер Кебаб',
  BlackStas: 'Черный Стас',
  Dron: 'Дрон',
  Glad: 'Валера Гладиатор',
  Shiva: 'Великая Шива',
  Makar: 'Король Макар',
  Gomozeki: 'Гомогомозеки',
} as const;

export const BOSS_DESCRIPTIONS: Record<string, string> = {
  [BOSS_NAMES.Palich]: 'Раздает перманентные баны',
  [BOSS_NAMES.Chaikovskii]: 'Одна святая песня воскрешает его перед порогом смерти',
  [BOSS_NAMES.Viv]: 'В конце хода наваливает бассов повышая свой урон',
  [BOSS_NAMES.Sasha]: 'Убей его и возвысь себя',
  [BOSS_NAMES.Tvar]: 'Бить ее больно и крайне неприятно, себе хуже только сделаешь',
  [BOSS_NAMES.Randomich]: 'Может быть лох, а может и бог',
  [BOSS_NAMES.Kitty]: 'Вислоухий и пузатый, мурчанием вызывает бессилие, еще может закогтить тебя',
  [BOSS_NAMES.Inkvisizia]: 'Неопытных юзеров может моментально умертвить, тут уж как повезет',
  [BOSS_NAMES.DocLeha]: 'Может провести вихревой удар джаггернаута своей сумкой',
  [BOSS_NAMES.DrunkLeha]: 'В конце хода накидывает еще коктейльчик, становясь опаснее',
  [BOSS_NAMES.Mel]: 'Отсутвие гордости делает его почти не восприимчивым к урону',
  [BOSS_NAMES.Redhead]: 'Крайне неприятная и живучая падла',
  [BOSS_NAMES.Sledovatel]: 'Если успеет заполнить на тебя доки - будешь упакован в тюрьму',
  [BOSS_NAMES.Doner]: 'При нем лучше не бухать, травля эту мразь делает сильнее',
  [BOSS_NAMES.BlackStas]: 'Правильно выбирай слова для его осадки - закинет за всю хуйню обратно',
  [BOSS_NAMES.Dron]: 'Доведешь Андрея до обиды - умрешь в его глазах',
  [BOSS_NAMES.Glad]: 'Владеет арсеналом фирменных гадз',
  [BOSS_NAMES.Shiva]: 'Божественность дает ей шанс на уворот, с каждым ходом становится критичнее',
  [BOSS_NAMES.Makar]: 'Это финиш! Твои статы - его статы',
  [BOSS_NAMES.Gomozeki]: 'Голые, рельефные и агрессивно-активно настроенные',
};

function makeBoss(name: string, health: number, damage: number, criticalChance: number,
                   missChance: number, lifesteal: number, regeneration: number): Boss {
  return {
    name,
    icon: '👿',
    description: BOSS_DESCRIPTIONS[name] ?? '',
    health,
    maxHealth: health,
    damage, criticalChance, missChance, lifesteal, regeneration,
    endSkillChance: 0,
    returnalValue: 0,
    stanTimer: 0,
    skillMeterLevel: 0,
    skillMeterLevelUp: 0,
    resurrection: false,
    bleeding: false,
    poison: false,
    preludeSkillMessage: null,
    vivEndSkillDamageUp: VIV_END_SKILL_DAMAGE_UP,
    kittyEndSkillDamage: KITTY_END_SKILL_DAMAGE,
    drunkLehaEndSkillBoost: DRUNK_LEHA_END_SKILL_BOOST,
    docLehaEndSkillDamage: DOC_LEHA_END_SKILL_DAMAGE,
    melEndSkillDamage: MEL_END_SKILL_DAMAGE,
    dronEndSkillDamage: DRON_END_SKILL_DAMAGE,
    gladEndSkillDamage: GLAD_END_SKILL_DAMAGE,
    gladEndSkillHealthUp: GLAD_END_SKILL_HEALTH_UP,
    gladEndSkillCriticalUp: GLAD_END_SKILL_CRITICAL_UP,
    gladEndSkillDamageDown: GLAD_END_SKILL_DAMAGE_DOWN,
    shivaEndSkillCriticalUp: SHIVA_END_SKILL_CRITICAL_UP,
    shivaEndSkillDamageUp: SHIVA_END_SKILL_DAMAGE_UP,
  };
}

// CharactersGenerator.boss_get_stats — точные стартовые значения из Python
export function createBoss(name: string, player?: Player): Boss {
  switch (name) {
    case BOSS_NAMES.Palich: return makeBoss(name, 800, 200, 0, 0, 0, 0);
    case BOSS_NAMES.Chaikovskii: {
      const b = makeBoss(name, 600, 250, 0, 0, 0, 0);
      b.resurrection = true;
      return b;
    }
    case BOSS_NAMES.Viv: return makeBoss(name, 900, 100, 0, 0, 0, 0);
    case BOSS_NAMES.Sasha: return makeBoss(name, 1000, 200, 20, 0, 0, 0);
    case BOSS_NAMES.Tvar: {
      const b = makeBoss(name, 800, 50, 0, 0, 0, 0);
      b.returnalValue = 50;
      return b;
    }
    case BOSS_NAMES.Randomich: {
      const b = makeBoss(
        name,
        randInt(100, 1001), randInt(10, 301),
        randInt(0, 51), randInt(0, 51),
        0, randInt(0, 301),
      );
      b.returnalValue = randInt(0, 51);
      return b;
    }
    case BOSS_NAMES.Kitty: {
      const b = makeBoss(name, 1000, 200, 0, 0, 0, 0);
      b.endSkillChance = 50;
      return b;
    }
    case BOSS_NAMES.Inkvisizia: return makeBoss(name, 500, 500, 50, 0, 0, 0);
    case BOSS_NAMES.DocLeha: {
      const b = makeBoss(name, 1500, 300, 0, 0, 0, 0);
      b.endSkillChance = 36;
      return b;
    }
    case BOSS_NAMES.DrunkLeha: return makeBoss(name, 1200, 100, 0, 0, 0, 0);
    case BOSS_NAMES.Mel: {
      const b = makeBoss(name, 50, 0, 0, 90, 0, 0);
      b.skillMeterLevelUp = 1;
      b.skillMeterLevel += b.skillMeterLevelUp;
      return b;
    }
    case BOSS_NAMES.Redhead: return makeBoss(name, 2000, 100, 0, 0, 0, 300);
    case BOSS_NAMES.Sledovatel: return makeBoss(name, 1500, 100, 0, 50, 0, 0);
    case BOSS_NAMES.Doner: return makeBoss(name, 1800, 350, 0, 0, 0, 0);
    case BOSS_NAMES.BlackStas: return makeBoss(name, 1500, 300, 0, 30, 0, 0);
    case BOSS_NAMES.Dron: {
      const b = makeBoss(name, 2000, 100, 0, 0, 0, 0);
      b.skillMeterLevelUp = 10;
      b.skillMeterLevel += b.skillMeterLevelUp;
      return b;
    }
    case BOSS_NAMES.Glad: return makeBoss(name, 3000, 200, 0, 0, 0, 0);
    case BOSS_NAMES.Shiva: return makeBoss(name, 2000, 500, 0, 30, 0, 0);
    case BOSS_NAMES.Gomozeki: return makeBoss(name, 2000, 300, 20, 0, 0, 200);
    case BOSS_NAMES.Makar: {
      if (!player) throw new Error('Makar requires player');
      return makeBoss(name, player.health, player.damage,
        player.criticalChance, player.missChance,
        player.lifesteal, player.regeneration);
    }
    default: throw new Error(`Unknown boss: ${name}`);
  }
}

// FightFunctions.BossList — порядок как в Python
export const EASY_BOSSES: string[] = [
  BOSS_NAMES.Palich, BOSS_NAMES.Chaikovskii, BOSS_NAMES.Viv,
  BOSS_NAMES.Sasha, BOSS_NAMES.Tvar, BOSS_NAMES.Randomich, BOSS_NAMES.Kitty,
];
export const MEDIUM_BOSSES: string[] = [
  BOSS_NAMES.Inkvisizia, BOSS_NAMES.DocLeha, BOSS_NAMES.DrunkLeha,
  BOSS_NAMES.Mel, BOSS_NAMES.Redhead, BOSS_NAMES.Sledovatel,
];
export const HARD_BOSSES: string[] = [
  BOSS_NAMES.Doner, BOSS_NAMES.BlackStas, BOSS_NAMES.Dron,
  BOSS_NAMES.Glad, BOSS_NAMES.Shiva,
];

// BossStrings — тексты способностей
export const BOSS_STRINGS = {
  palichPrelude: 'Палыч завалил твой ебалыч - скиллы и предметы не поюзать',
  chaikovskiiResurrection: 'Брат! Не засыпай!',
  vivEndSkill: 'Бассы подъехали!',
  sashaCancel: 'Саша Шлякин нападает только на самого себя, подберем тебе другого',
  sashaVictory: 'Опять ты себя покусал, Саня',
  kittyStan: 'Мурлы-сна!',
  kittyBleeding: 'Зацепка когтями!',
  docLehaEndSkill: 'Джагернаааааут!',
  drunkLehaEndSkill: 'Леха бухает! Остановите его!',
  melMiss: 'Мелу похуй на твой урон',
  melEndSkill: 'Мел залил тебе блазуху в ухо!',
  redheadPrelude: 'Рыжий потравил тебя в душу',
  sledovatelSkillMeter: 'Степень упаковки',
  dronEndSkill: 'Дрон затаил лютую обиду!',
  dronSkillMeter: 'Риск обиды',
  gladDamageSkill: 'Твин-турбо гадза на минус уши',
  gladHealthUpSkill: 'Церковная целебная гадза',
  gladCriticalUpSkill: 'Кошачья критическая гадза',
  gladDamageDownSkill: 'Эльфийская гадза с эффектом попускания',
  gladPoisonSkill: 'Ядовитая гадза по-киевски',
  shivaCriticalUpSkill: 'Криты завезли!',
  shivaDamageUpSkill: 'Урон завезли!',
  blackStasMiss: 'Стас отразил твою хуйню',
} as const;