import type { Boss, LogLine, Player } from './types';
import {
  POISON_DAMAGE_START, BLEEDING_DAMAGE, RESURRECTION_VALUE, REGENERATION_VALUE,
  MITYA_HEALTH_DOWN_SKILL, MITYA_DAMAGE_UP_SKILL, TOSHIK_HEALTH_UP_SKILL_PROCENT,
  TOSHIK_PASSIVE_SKILL_PROCENT, KOLYA_SKILL_PROCENT, TEMICH_SKILL_CHANCE,
  SANYA_SASHA_HEALTH_UP, SANYA_SASHA_DAMAGE_UP, SANYA_SASHA_CRITICAL_UP,
} from './constants';
import {
  healthDown, healthUp, healthUpProcent, damageUp, damageDown, damageUpProcent,
  criticalChanceUp, chance, randInt,
} from './effects';
import { BOSS_NAMES, BOSS_STRINGS } from './bosses';

export interface FightState {
  player: Player;
  boss: Boss;
  poisonDamage: number;
  winRate: number;
  playerAttackDamage: number;
  bossAttackDamage: number;
  lifestealHeal: number;
  returnalDamage: number;
  sanyaSkillDamage: number;
  kolyaHackDamageValue: number;
  lastRegenPlayer: number;
  lastRegenBoss: number;
  lastPoisonPlayer: number;
  lastPoisonBoss: number;
  lastBleedPlayer: number;
  lastBleedBoss: number;
}

export function createFightState(player: Player, boss: Boss, winRate: number): FightState {
  return {
    player, boss, winRate,
    poisonDamage: POISON_DAMAGE_START,
    playerAttackDamage: 0, bossAttackDamage: 0,
    lifestealHeal: 0, returnalDamage: 0,
    sanyaSkillDamage: 0, kolyaHackDamageValue: 0,
    lastRegenPlayer: 0, lastRegenBoss: 0,
    lastPoisonPlayer: 0, lastPoisonBoss: 0,
    lastBleedPlayer: 0, lastBleedBoss: 0,
  };
}

const push = (lines: LogLine[], text: string, kind: LogLine['kind'] = 'system') => {
  lines.push({ id: Math.random(), text, kind });
};

export function playerStrike(fs: FightState, lines: LogLine[]): void {
  const { player, boss } = fs;

  player.cooldown -= 1;

  if (chance(boss.missChance)) {
    if (boss.name === BOSS_NAMES.BlackStas) {
      healthDown(player, player.damage);
      push(lines, `Черный Стас отражает атаку: герой получает ${player.damage} урона.`, 'bad');
    }
    const missIntro = boss.name === BOSS_NAMES.Mel
      ? BOSS_STRINGS.melMiss
      : boss.name === BOSS_NAMES.BlackStas
        ? BOSS_STRINGS.blackStasMiss
        : 'Босс пропустил твой урон';
    push(lines, `${missIntro} (Уворотка ${boss.missChance}%)`, 'bad');
    return;
  }

  if (player.stanTimer > 0) {
    player.stanTimer -= 1;
    push(lines, `${player.name} в полном отрубе (оглушение)`, 'bad');
    return;
  }

  playerAttack(fs, lines);
  lifesteal(fs, lines);
  bossReturnal(fs, lines);
}

export function bossStrike(fs: FightState, lines: LogLine[]): void {
  const { boss } = fs;
  if (boss.stanTimer > 0) {
    boss.stanTimer -= 1;
    push(lines, `${boss.name} в полном отрубе (оглушение)`, 'good');
    return;
  }
  bossAttack(fs, lines);
}

export function regenStep(fs: FightState, lines: LogLine[]): void {
  fs.lastRegenPlayer = 0;
  fs.lastRegenBoss = 0;
  regeneration(fs, lines);
}

export function poisonStep(fs: FightState, lines: LogLine[]): void {
  fs.lastPoisonPlayer = 0;
  fs.lastPoisonBoss = 0;
  poison(fs, lines);
}

export function bleedStep(fs: FightState, lines: LogLine[]): void {
  fs.lastBleedPlayer = 0;
  fs.lastBleedBoss = 0;
  bleeding(fs, lines);
}

export function bossEndSkillStep(fs: FightState, lines: LogLine[]): void {
  bossEndSkillActivation(fs, lines);
}

export function bossChargeStep(fs: FightState): void {
  bossChargeSkillUp(fs);
}

function playerAttack(fs: FightState, lines: LogLine[]): void {
  const { player, boss } = fs;
  let dmg = player.damage;
  if (chance(player.criticalChance)) {
    dmg *= 2;
    fs.playerAttackDamage = dmg;
    healthDown(boss, dmg);
    push(lines, `💥 Критический урон! ${boss.icon} −${dmg}`, 'good');
  } else {
    fs.playerAttackDamage = dmg;
    healthDown(boss, dmg);
    push(lines, `${player.icon} наносит ${dmg} урона`, 'good');
  }
}

function bossAttack(fs: FightState, lines: LogLine[]): void {
  const { player, boss } = fs;
  if (player.heroId === 'mitya' && boss.name === BOSS_NAMES.Inkvisizia) {
    healthUp(player, boss.damage);
    push(lines, `Каждая конвульсия делает Митю крепче! +${boss.damage} HP`, 'good');
    return;
  }
  if (chance(player.missChance)) {
    push(lines, `${player.name} — скользкий тип (уклонение)`, 'good');
    return;
  }
  let dmg = boss.damage;
  if (chance(boss.criticalChance)) {
    dmg *= 2;
    fs.bossAttackDamage = dmg;
    healthDown(player, dmg);
    push(lines, `💥 Критический урон босса! ${player.icon} −${dmg}`, 'bad');
  } else {
    fs.bossAttackDamage = dmg;
    healthDown(player, dmg);
    push(lines, `${boss.name} наносит ${dmg} урона`, 'bad');
  }

  if (player.returnalValue > 0) {
    const back = Math.floor(dmg * player.returnalValue / 100);
    healthDown(boss, back);
    push(lines, `🤕 Обратка героя ${boss.icon} −${back}`, 'good');
  }
}

function bossEndSkillActivation(fs: FightState, lines: LogLine[]): void {
  const { player, boss } = fs;

  if (boss.resurrection && boss.health <= 200) {
    boss.resurrection = false;
    healthUp(boss, RESURRECTION_VALUE);
    const msg = boss.name === BOSS_NAMES.Chaikovskii
      ? BOSS_STRINGS.chaikovskiiResurrection
      : 'Произошла воскресуха!';
    push(lines, `${msg} ${boss.icon} +${RESURRECTION_VALUE}`, 'bad');
    return;
  }

  if (boss.name === BOSS_NAMES.Viv) {
    damageUp(boss, boss.vivEndSkillDamageUp);
    push(lines, `${BOSS_STRINGS.vivEndSkill} ${boss.icon} +${boss.vivEndSkillDamageUp} урона`, 'bad');
    return;
  }

  if (boss.name === BOSS_NAMES.Kitty && chance(boss.endSkillChance)) {
    const choice = randInt(0, 11);
    if (choice > 5) {
      player.stanTimer = 1;
      push(lines, `${BOSS_STRINGS.kittyStan} ${player.icon} оглушён`, 'bad');
    } else {
      healthDown(player, boss.kittyEndSkillDamage);
      player.bleeding = true;
      push(lines, `${BOSS_STRINGS.kittyBleeding} ${player.icon} −${boss.kittyEndSkillDamage}, кровотечение`, 'bad');
    }
    return;
  }

  if (boss.name === BOSS_NAMES.DrunkLeha) {
    healthUpProcent(boss, boss.drunkLehaEndSkillBoost);
    damageUpProcent(boss, boss.drunkLehaEndSkillBoost);
    push(lines, `${BOSS_STRINGS.drunkLehaEndSkill} ${boss.icon} +${boss.drunkLehaEndSkillBoost}% HP и урона`, 'bad');
    return;
  }

  if (boss.name === BOSS_NAMES.DocLeha && chance(boss.endSkillChance)) {
    healthDown(player, boss.docLehaEndSkillDamage);
    player.bleeding = true;
    push(lines, `${BOSS_STRINGS.docLehaEndSkill} ${player.icon} −${boss.docLehaEndSkillDamage}, кровотечение`, 'bad');
    return;
  }

  if (boss.name === BOSS_NAMES.Mel && boss.skillMeterLevel >= 3) {
    boss.skillMeterLevel = 0;
    healthDown(player, boss.melEndSkillDamage);
    push(lines, `${BOSS_STRINGS.melEndSkill} ${player.icon} −${boss.melEndSkillDamage}`, 'bad');
    return;
  }

  if (boss.name === BOSS_NAMES.Dron && chance(boss.skillMeterLevel)) {
    healthDown(player, boss.dronEndSkillDamage);
    push(lines, `${BOSS_STRINGS.dronEndSkill} ${player.icon} −${boss.dronEndSkillDamage}`, 'bad');
    return;
  }

  if (boss.name === BOSS_NAMES.Glad) {
    const choice = randInt(1, 6);
    if (choice === 1) {
      healthDown(player, boss.gladEndSkillDamage);
      push(lines, `${BOSS_STRINGS.gladDamageSkill} ${player.icon} −${boss.gladEndSkillDamage}`, 'bad');
    } else if (choice === 2) {
      healthUp(boss, boss.gladEndSkillHealthUp);
      push(lines, `${BOSS_STRINGS.gladHealthUpSkill} ${boss.icon} +${boss.gladEndSkillHealthUp}`, 'bad');
    } else if (choice === 3) {
      criticalChanceUp(boss, boss.gladEndSkillCriticalUp);
      push(lines, `${BOSS_STRINGS.gladCriticalUpSkill} ${boss.icon} +${boss.gladEndSkillCriticalUp}% крита`, 'bad');
    } else if (choice === 4) {
      damageDown(player, boss.gladEndSkillDamageDown);
      push(lines, `${BOSS_STRINGS.gladDamageDownSkill} ${player.icon} −${boss.gladEndSkillDamageDown} урона`, 'bad');
    } else if (choice === 5) {
      player.poison = true;
      push(lines, `${BOSS_STRINGS.gladPoisonSkill} ${player.icon} отравлен`, 'bad');
    }
    return;
  }

  if (boss.name === BOSS_NAMES.Shiva) {
    if (boss.criticalChance < 100) {
      criticalChanceUp(boss, boss.shivaEndSkillCriticalUp);
      push(lines, `${BOSS_STRINGS.shivaCriticalUpSkill} ${boss.icon} +${boss.shivaEndSkillCriticalUp}% крита`, 'bad');
    } else {
      damageUpProcent(boss, boss.shivaEndSkillDamageUp);
      push(lines, `${BOSS_STRINGS.shivaDamageUpSkill} ${boss.icon} +${boss.shivaEndSkillDamageUp}% урона`, 'bad');
    }
  }
}

function bossChargeSkillUp(fs: FightState): void {
  const { player, boss } = fs;
  if (boss.name === BOSS_NAMES.Dron) boss.skillMeterLevel += 10;
  else if (boss.name === BOSS_NAMES.Sledovatel) player.policeWanted += 20;
  else if (boss.name === BOSS_NAMES.Mel) boss.skillMeterLevel += 1;
}

function bleeding(fs: FightState, lines: LogLine[]): void {
  const { player, boss } = fs;
  if (player.bleeding && !player.immunity) {
    healthDown(player, BLEEDING_DAMAGE);
    fs.lastBleedPlayer = BLEEDING_DAMAGE;
    push(lines, `🩸 Кровотечка! ${player.icon} −${BLEEDING_DAMAGE}`, 'bad');
  }
  if (boss.bleeding) {
    healthDown(boss, BLEEDING_DAMAGE);
    fs.lastBleedBoss = BLEEDING_DAMAGE;
    push(lines, `🩸 Кровотечка! ${boss.icon} −${BLEEDING_DAMAGE}`, 'good');
  }
}

function poison(fs: FightState, lines: LogLine[]): void {
  const { player, boss } = fs;
  if (player.poison && !player.immunity) {
    const dmg = Math.floor(player.health * fs.poisonDamage / 100);
    healthDown(player, dmg);
    fs.lastPoisonPlayer = dmg;
    push(lines, `🦠 Отравление ${player.icon} −${fs.poisonDamage}%`, 'bad');
  }
  if (boss.poison) {
    const dmg = Math.floor(boss.health * fs.poisonDamage / 100);
    healthDown(boss, dmg);
    fs.lastPoisonBoss = dmg;
    push(lines, `🦠 Отравление ${boss.icon} −${fs.poisonDamage}%`, 'good');
  }
  fs.poisonDamage += 10;
}

function regeneration(fs: FightState, lines: LogLine[]): void {
  const { player, boss } = fs;
  if (player.regeneration > 0) {
    healthUp(player, REGENERATION_VALUE);
    fs.lastRegenPlayer = REGENERATION_VALUE;
    push(lines, `💕 Регенерация ${player.icon} +${REGENERATION_VALUE}`, 'good');
  }
  if (boss.regeneration > 0) {
    healthUp(boss, REGENERATION_VALUE);
    fs.lastRegenBoss = REGENERATION_VALUE;
    push(lines, `💕 Регенерация ${boss.icon} +${REGENERATION_VALUE}`, 'bad');
  }
}

function lifesteal(fs: FightState, lines: LogLine[]): void {
  const { player } = fs;
  if (player.lifesteal > 0) {
    fs.lifestealHeal = Math.floor(fs.playerAttackDamage * player.lifesteal / 100);
    healthUp(player, fs.lifestealHeal);
    push(lines, `🦇 Вампиризм ${player.icon} +${fs.lifestealHeal}`, 'good');
  }
}

function bossReturnal(fs: FightState, lines: LogLine[]): void {
  const { player, boss } = fs;
  if (boss.returnalValue > 0) {
    fs.returnalDamage = Math.floor(fs.playerAttackDamage * boss.returnalValue / 100);
    healthDown(player, fs.returnalDamage);
    push(lines, `🤕 Обратка ${player.icon} −${fs.returnalDamage}`, 'bad');
  }
}

export function playerSkillUse(fs: FightState, lines: LogLine[]): void {
  const { player } = fs;
  if (player.cooldown <= 0 && !player.silence && player.stanTimer <= 0) {
    player.cooldown = 0;
    skillActivation(fs, lines);
  } else if (player.stanTimer > 0) {
    push(lines, 'Не прокатит бро, ты в стане', 'bad');
  } else if (player.silence) {
    push(lines, 'Сорян, но ты забанен', 'bad');
  } else if (player.cooldown > 0) {
    push(lines, 'Обломись, там перезарядка', 'bad');
  }
}

function skillActivation(fs: FightState, lines: LogLine[]): void {
  const { player, boss } = fs;
  switch (player.heroId) {
    case 'mitya': {
      healthDown(player, MITYA_HEALTH_DOWN_SKILL);
      damageUp(player, MITYA_DAMAGE_UP_SKILL);
      player.cooldown = 1;
      player.mityaElixirCount += 1;
      push(lines, `Митя: −${MITYA_HEALTH_DOWN_SKILL} HP, +${MITYA_DAMAGE_UP_SKILL} урона (КД 1)`, 'good');
      break;
    }
    case 'sanya': {
      fs.sanyaSkillDamage = randInt(50, 500);
      healthDown(boss, fs.sanyaSkillDamage);
      player.cooldown = 3;
      push(lines, `Саня кинул ножницы: ${boss.icon} −${fs.sanyaSkillDamage} (КД 3)`, 'good');
      break;
    }
    case 'toshik': {
      healthUpProcent(player, TOSHIK_HEALTH_UP_SKILL_PROCENT);
      player.cooldown = 2;
      push(lines, `Тошик медитирует: +${TOSHIK_HEALTH_UP_SKILL_PROCENT}% HP (КД 2)`, 'good');
      break;
    }
    case 'kolya': {
      fs.kolyaHackDamageValue = Math.floor(boss.damage * KOLYA_SKILL_PROCENT / 100);
      damageUp(player, fs.kolyaHackDamageValue);
      damageDown(boss, fs.kolyaHackDamageValue);
      player.cooldown = 3;
      push(lines, `Коля хакнул урон: себе +${fs.kolyaHackDamageValue}, боссу −${fs.kolyaHackDamageValue} (КД 3)`, 'good');
      break;
    }
    case 'temich': {
      if (!chance(TEMICH_SKILL_CHANCE)) {
        const tmp = player.health;
        player.health = boss.health;
        boss.health = tmp;
        player.cooldown = 1;
        push(lines, 'Суета удалась! Герой и босс поменялись здоровьем (КД 1)', 'good');
      } else {
        player.stanTimer = 1;
        push(lines, 'Ой ой, Темыч запутался в своей суете (оглушён)', 'bad');
      }
      break;
    }
  }
}

export function fightVictory(fs: FightState, lines: LogLine[]): void {
  const { player, boss } = fs;
  player.cooldown = 0;
  fs.winRate += 1;
  player.poison = false;
  player.bleeding = false;
  player.silence = false;
  fs.poisonDamage = 5;

  if (fs.winRate < 8 && boss.name === BOSS_NAMES.Sasha) {
    healthUpProcent(player, SANYA_SASHA_HEALTH_UP);
    damageUpProcent(player, SANYA_SASHA_DAMAGE_UP);
    criticalChanceUp(player, SANYA_SASHA_CRITICAL_UP);
    push(lines, `${BOSS_STRINGS.sashaVictory}: +${SANYA_SASHA_HEALTH_UP}% HP, +${SANYA_SASHA_DAMAGE_UP}% урона, +${SANYA_SASHA_CRITICAL_UP}% крита`, 'good');
  } else if (fs.winRate < 8 && player.heroId === 'toshik') {
    const bonus = Math.floor(player.health * TOSHIK_PASSIVE_SKILL_PROCENT / 100);
    damageUp(player, bonus);
    push(lines, `В здоровом теле — здоровый урон: +${bonus} урона`, 'good');
  }
}