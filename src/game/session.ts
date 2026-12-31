import type { Boss, HeroId, LogLine, Player } from './types';
import { createPlayer, HERO_SKILL_INFO, HEROES, type HeroDef } from './heroes';
import {
  BOSS_NAMES, BOSS_STRINGS, createBoss, EASY_BOSSES, MEDIUM_BOSSES, HARD_BOSSES,
} from './bosses';
import {
  playerStrike, bossStrike, regenStep as fightRegenStep, poisonStep as fightPoisonStep,
  bleedStep as fightBleedStep, bossEndSkillStep as fightBossEndSkillStep,
  bossChargeStep as fightBossChargeStep, createFightState, fightVictory, playerSkillUse,
  type FightState,
} from './fight';
import {
  damageUp, damageUpProcent, damageDownProcent,
  healthUp, healthUpProcent, healthDown, healthDownProcent,
  criticalChanceUp, lifestealUp, regenerationUp,
} from './effects';
import {
  BRATISHKI_HEALTH_UP, STAS_DAMAGE_UP,
  VIV_TRAVMAT, DONER_EVERLAST, DONER_SOCK, DONER_HARCHOK, DONER_KOLBAS,
  SLEDOVATEL_DRUGS, SLEDOVATEL_DAMAGE_DOWN,
} from './constants';

export interface BuffDef {
  name: string;
  description: string;
  health: number; damage: number; criticalChance: number; missChance: number; lifesteal: number;
}

const BUFFS: BuffDef[] = [
  { name: 'Сочник со сгухой', description: 'Сгущено-варёное блаженство', health: 20, damage: 0, criticalChance: 0, missChance: 0, lifesteal: 0 },
  { name: 'Дубайский шаурмец', description: 'Неизменная классика', health: 30, damage: 0, criticalChance: 0, missChance: 0, lifesteal: 0 },
  { name: 'Мясо Андрея', description: 'Держи его по-дальше от Дрона', health: 40, damage: 0, criticalChance: 0, missChance: 0, lifesteal: 0 },
  { name: '5 пицц', description: 'Промкод на 5 пицц со скидкой 50%', health: 50, damage: 0, criticalChance: 0, missChance: 0, lifesteal: 0 },
  { name: 'Гитара', description: 'Теперь ты — Рокер', health: 0, damage: 15, criticalChance: 0, missChance: 0, lifesteal: 0 },
  { name: 'Башкерме взрывай', description: 'Баааашкермееее!', health: 0, damage: 25, criticalChance: 0, missChance: 0, lifesteal: 0 },
  { name: 'Пика точеная', description: 'Ну хоть не хуй дроченый', health: 0, damage: 30, criticalChance: 0, missChance: 0, lifesteal: 0 },
  { name: 'Огромный дилдак', description: 'В умелых руках дает', health: 0, damage: 50, criticalChance: 0, missChance: 0, lifesteal: 0 },
  { name: 'Костюм Эверласт', description: 'Костюм Дани Эверласта, легенды миксфайта!', health: 10, damage: 10, criticalChance: 0, missChance: 0, lifesteal: 0 },
  { name: 'Почтовые марки', description: 'Ты смог уломать ребят на почтовые отправления!', health: 20, damage: 20, criticalChance: 0, missChance: 0, lifesteal: 0 },
  { name: 'Лимонная голодовочка', description: '24-часовая голодовка с братишками!', health: -30, damage: 50, criticalChance: 5, missChance: 0, lifesteal: 0 },
  { name: 'Сыграть в шахматы', description: 'Не важно проиграл ты или да', health: 0, damage: 0, criticalChance: 5, missChance: 0, lifesteal: 0 },
  { name: 'Поиграть на варгане', description: 'Хорошая работа ртом и языком, дружище', health: 0, damage: 0, criticalChance: 10, missChance: 0, lifesteal: 0 },
  { name: 'Черный чупа чупс', description: 'Навык отсоса повышен!', health: 0, damage: 0, criticalChance: 0, missChance: 0, lifesteal: 10 },
  { name: 'Благословение Шивы', description: 'Великая Шива благоволит тебе воин!', health: 0, damage: 50, criticalChance: 15, missChance: 0, lifesteal: 0 },
  { name: 'Благословение Макара', description: 'Святейший Король Макар снизошел на тебя!', health: 30, damage: 30, criticalChance: 10, missChance: 0, lifesteal: 0 },
];

export interface ItemDef { name: string; description: string; }

const ITEMS: ItemDef[] = [
  { name: 'Жигули', description: 'Для истинных ценителей' },
  { name: 'Сидр', description: 'Питерская эстетика' },
  { name: 'Балабаха Багбира', description: 'Со вкусом молодости' },
  { name: 'Святая минералочка', description: 'Освежающий глоток придал тебе сил' },
  { name: 'Лезвия бритвы', description: 'Бросок в глаз! Враг травмирован' },
  { name: 'Травмат Володи', description: 'Документы должны быть всегда с собой' },
  { name: '2.5-литровка Колы', description: 'Грозное оружие судного нового года' },
  { name: 'Потный носок', description: 'Противник поймал твой носок лицом' },
  { name: 'Блевотный харчок', description: 'Такого и врагу не пожелаешь' },
  { name: 'Рампаг', description: 'Удар Рампагом! Враг в отрубе' },
  { name: 'Золотые Ролексы', description: 'Дороговаты, зато кулдаун скилла сбросили' },
  { name: 'Вакцина', description: 'Лечит от всех твоих недугов' },
  { name: 'Шига', description: 'Душисто залетела, но теперь ты голоден' },
  { name: 'Мадам', description: 'Мадам умиротворяет всех вокруг тебя' },
];

interface LocationDef {
  name: string;
  icon: string;
  description: string;
  health: number; damage: number; criticalChance: number;
}
const LOCATIONS: LocationDef[] = [
  { name: 'Хата Колбаса', icon: '📚', description: 'Нахождение здесь насыщает тебя благовонием помойки!', health: -10, damage: 0, criticalChance: 0 },
  { name: 'Полазна', icon: '⛺️', description: 'Ебанув текилы ты стал крепче, но закусив шигой — немощнее', health: 20, damage: -10, criticalChance: 0 },
  { name: 'Город Богов', icon: '⚓️', description: 'Прогулка по нему разносторонне возвышает тебя', health: 10, damage: 10, criticalChance: 10 },
  { name: 'Бэд Трип', icon: '😵', description: 'Тебя занесло в Бэд Трип! Вот незадача!', health: -20, damage: -20, criticalChance: 0 },
  { name: 'Молебка', icon: '🎇', description: 'Медитативный псайденс измотал тебя, но в итоге ты стал сильнее', health: -20, damage: 10, criticalChance: 0 },
  { name: 'Армия', icon: '🧨', description: 'Армия забрала год твоей жизни, но ты неплохо так подкачался', health: -50, damage: 30, criticalChance: 0 },
  { name: 'Дрочильня', icon: '💦', description: 'Тренировка в тесном мужском кругу лишней не бывает, да?', health: 0, damage: 10, criticalChance: 10 },
  { name: '25й этаж', icon: '💀', description: 'Святое место, где настоящие убийцы смотрят в пол', health: 0, damage: -50, criticalChance: -10 },
];

export class GameSession {
  player: Player;
  boss: Boss | null = null;
  fs: FightState | null = null;
  winRate = 0;
  usedBosses: string[] = [];
  usedBuffs: string[] = [];
  usedItems: string[] = [];
  buffOffers: BuffDef[] = [];
  itemOffers: ItemDef[] = [];
  location: LocationDef | null = null;
  locationEffects: string[] = [];
  shopChoice: 'items' | 'stats' | null = null;
  log: LogLine[] = [];
  phase: 'menu' | 'intro' | 'battle' | 'victory' | 'shop' | 'shopResult' | 'lost' | 'won' = 'menu';
  lastShopGain: { name: string; description: string; stats: string[] } | null = null;

  constructor(heroId: HeroId) {
    this.player = createPlayer(heroId);
    this.usedBuffs = BUFFS.map(b => b.name);
    this.usedItems = ITEMS.map(i => i.name);
  }

  private addLog(text: string, kind: LogLine['kind'] = 'system') {
    this.log.unshift({ id: Math.random(), text, kind });
    this.log = this.log.slice(0, 30);
  }

  prepareFight(): void {
    let bossName: string;
    if (this.winRate < 3) {
      const pool = EASY_BOSSES.filter(n => !this.usedBosses.includes(n));
      bossName = pool.length ? pool[Math.floor(Math.random() * pool.length)] : EASY_BOSSES[Math.floor(Math.random() * EASY_BOSSES.length)];
    } else if (this.winRate < 6) {
      const pool = MEDIUM_BOSSES.filter(n => !this.usedBosses.includes(n));
      bossName = pool.length ? pool[Math.floor(Math.random() * pool.length)] : MEDIUM_BOSSES[Math.floor(Math.random() * MEDIUM_BOSSES.length)];
    } else if (this.winRate < 9) {
      const pool = HARD_BOSSES.filter(n => !this.usedBosses.includes(n));
      bossName = pool.length ? pool[Math.floor(Math.random() * pool.length)] : HARD_BOSSES[Math.floor(Math.random() * HARD_BOSSES.length)];
    } else {
      bossName = BOSS_NAMES.Makar;
    }

    if (bossName === BOSS_NAMES.Sasha && this.player.heroId !== 'sanya') {
      return this.prepareFight();
    }

    this.boss = createBoss(bossName, this.player);
    this.usedBosses.push(bossName);

    if (this.player.policeWanted > 0) {
      this.boss.resurrection = true;
      this.addLog('Босс был усилен стражами порядка', 'bad');
    }

    this.applyPreludeSkill(bossName);
    this.applyRandomLocation();

    this.log = [];
    this.phase = 'intro';
  }

  startFight(): void {
    if (!this.boss) return;
    this.fs = createFightState(this.player, this.boss, this.winRate);
    this.log = [];
    this.addLog(`На пути появился босс: ${this.boss.name}. ${this.boss.description}`, 'system');
    if (this.boss.preludeSkillMessage) this.addLog(this.boss.preludeSkillMessage, 'bad');
    this.phase = 'battle';
  }

  private applyPreludeSkill(bossName: string): void {
    const { player, boss } = this;
    if (!boss) return;

    if (bossName === BOSS_NAMES.Palich) {
      player.silence = true;
      boss.preludeSkillMessage = BOSS_STRINGS.palichPrelude;
    } else if (bossName === BOSS_NAMES.Redhead) {
      player.poison = true;
      boss.preludeSkillMessage = BOSS_STRINGS.redheadPrelude;
    } else if (bossName === BOSS_NAMES.Sledovatel) {
      const drugs = ['Почтовые марки', 'Мадам', 'Шига'];
      const crossCheck = drugs.filter(x => player.allItems.includes(x));
      if (player.damage > 500) {
        damageDownProcent(player, SLEDOVATEL_DAMAGE_DOWN);
        boss.preludeSkillMessage = `Злоупотребление дамагом карается по закону! −${SLEDOVATEL_DAMAGE_DOWN}% урона`;
      }
      if (player.mityaElixirCount > 0 || crossCheck.length > 0) {
        player.policeWanted += SLEDOVATEL_DRUGS;
        boss.preludeSkillMessage = (boss.preludeSkillMessage ?? '') + `\nУпотребляли? Тогда быстрее вас упакуем +${SLEDOVATEL_DRUGS}%`;
      }
    } else if (bossName === BOSS_NAMES.Dron) {
      boss.skillMeterLevel += player.allItems.length * 5;
      boss.preludeSkillMessage = `За каждый поход к братишкам ${boss.skillMeterLevel}%`;
      if (player.allItems.includes('Мясо Андрея')) {
        boss.skillMeterLevel += boss.skillMeterLevelUp;
        boss.preludeSkillMessage += `\nЗа то что ты ел мясо Андрея +${boss.skillMeterLevelUp}%`;
      }
    } else if (bossName === BOSS_NAMES.Doner && player.allItems.includes('Костюм Эверласт')) {
      healthUpProcent(boss, DONER_EVERLAST);
      damageUpProcent(boss, DONER_EVERLAST);
      boss.preludeSkillMessage = `Донер спиздил твой костюм! +${DONER_EVERLAST}% HP и урона`;
    } else if (bossName === BOSS_NAMES.BlackStas && player.heroId === 'mitya') {
      damageUp(boss, player.mityaElixirCount * 200);
      boss.preludeSkillMessage = 'Стас, по-справедливости, бахает столько же эликсиров, что и Митя';
    }
  }

  private applyRandomLocation(): void {
    const loc = LOCATIONS[Math.floor(Math.random() * LOCATIONS.length)];
    this.location = loc;
    this.locationEffects = [];
    const { player, boss } = this;
    this.addLog(`${loc.icon} Локация: ${loc.name}. ${loc.description}`, 'system');

    if (loc.health < 0) { healthDownProcent(player, -loc.health); this.locationEffects.push(`${loc.health}% HP`); }
    else if (loc.health > 0) { healthUpProcent(player, loc.health); this.locationEffects.push(`+${loc.health}% HP`); }
    if (loc.damage < 0) { damageDownProcent(player, -loc.damage); this.locationEffects.push(`${loc.damage}% урона`); }
    else if (loc.damage > 0) { damageUpProcent(player, loc.damage); this.locationEffects.push(`+${loc.damage}% урона`); }
    if (loc.criticalChance < 0) { player.criticalChance += loc.criticalChance; this.locationEffects.push(`${loc.criticalChance}% крита`); }
    else if (loc.criticalChance > 0) { criticalChanceUp(player, loc.criticalChance); this.locationEffects.push(`+${loc.criticalChance}% крита`); }

    if (loc.name === 'Город Богов' && boss?.name === BOSS_NAMES.Chaikovskii) {
      healthUpProcent(boss, 10); damageUpProcent(boss, 10); criticalChanceUp(boss, 10);
      this.locationEffects.push('Чайковский усилен');
      this.addLog('Чайковский здесь чувствует приток самопиздатости', 'bad');
    }
    if (loc.name === 'Хата Колбаса' && boss?.name === BOSS_NAMES.Doner) {
      healthUp(boss, DONER_KOLBAS);
      this.locationEffects.push('Донер усилен');
      this.addLog('Ой ой, Донер у Колбаса стал крепче', 'bad');
    }
    if (loc.name === 'Бэд Трип') {
      if (player.heroId === 'temich') {
        this.locationEffects.push('Темыч игнорирует эффект');
        this.addLog('Темыч так и не понял что был в бэде, а значит этого не было!', 'good');
      } else if (player.heroId === 'kolya') {
        healthUp(player, 300); damageUp(player, 100);
        this.locationEffects.push('Коля: +300 HP, +100 урона');
        this.addLog('Коля любит бэд трипы +300 HP, +100 урона', 'good');
      }
    }
    if (loc.name === 'Молебка' && player.heroId === 'toshik') {
      this.locationEffects.push('Тошик игнорирует штраф');
      this.addLog('Но Тошика так просто не измотаешь', 'good');
    }
    if (loc.name === 'Дрочильня' && player.heroId === 'sanya') {
      criticalChanceUp(player, 10);
      this.locationEffects.push('Саня: +10% крита');
      this.addLog('Да, Саша? +10% крита', 'good');
    }
    if (loc.name === '25й этаж') {
      if (player.heroId === 'kolya') { healthDownProcent(player, 20); this.locationEffects.push('Коля: −20% HP'); this.addLog('Коле здесь явно не место −20% HP', 'bad'); }
      else if (player.heroId === 'mitya') { healthUpProcent(player, 20); this.locationEffects.push('Митя: +20% HP'); this.addLog('Митя тут, как рыба в воде +20% HP', 'good'); }
    }
  }

  playerStrikeStep(): void {
    if (!this.fs || !this.boss || this.phase !== 'battle') return;
    const lines: LogLine[] = [];
    playerStrike(this.fs, lines);
    this.log = [...lines, ...this.log].slice(0, 30);

  }

  bossStrikeStep(): void {
    if (!this.fs || !this.boss || this.phase !== 'battle') return;
    const lines: LogLine[] = [];
    bossStrike(this.fs, lines);
    this.log = [...lines, ...this.log].slice(0, 30);

  }

  regenStep(): void {
    if (!this.fs || !this.boss || this.phase !== 'battle') return;
    const lines: LogLine[] = [];
    fightRegenStep(this.fs, lines);
    this.log = [...lines, ...this.log].slice(0, 30);
  }

  poisonStep(): void {
    if (!this.fs || !this.boss || this.phase !== 'battle') return;
    const lines: LogLine[] = [];
    fightPoisonStep(this.fs, lines);
    this.log = [...lines, ...this.log].slice(0, 30);
  }

  bleedStep(): void {
    if (!this.fs || !this.boss || this.phase !== 'battle') return;
    const lines: LogLine[] = [];
    fightBleedStep(this.fs, lines);
    this.log = [...lines, ...this.log].slice(0, 30);
  }

    bossEndSkillStep(): void {
    if (!this.fs || !this.boss || this.phase !== 'battle') return;
    const lines: LogLine[] = [];
    fightBossEndSkillStep(this.fs, lines);
    this.log = [...lines, ...this.log].slice(0, 30);
  }

  bossChargeStep(): void {
    if (!this.fs || !this.boss || this.phase !== 'battle') return;
    fightBossChargeStep(this.fs);
  }

  /** Resolve terminal battle state after the visual event queue has shown all events. */
  resolveBattleOutcome(): void {
    if (this.phase !== 'battle' || !this.boss) return;
    // Simultaneous knockout is a defeat, matching the original boss-strike priority.
    if (this.player.health <= 0) {
      this.player.health = 0;
      this.phase = 'lost';
      this.addLog('Герой пал в бою', 'bad');
    } else if (this.boss.health <= 0) {
      this.boss.health = 0;
      this.endFightVictory();
    }
  }

  playerSkill(): void {
    if (!this.fs || !this.boss || this.phase !== 'battle') return;
    const lines: LogLine[] = [];
    playerSkillUse(this.fs, lines);
    this.log = [...lines, ...this.log].slice(0, 30);

    this.resolveBattleOutcome();
  }

  private endFightVictory(): void {
    if (!this.fs || !this.boss) return;
    const lines: LogLine[] = [];
    fightVictory(this.fs, lines);
    this.log = [...lines, ...this.log].slice(0, 30);
    this.winRate = this.fs.winRate;

    if (this.boss.name === BOSS_NAMES.Makar) {
      this.phase = 'won';
      this.addLog('Король Макар повержен. Прохождение завершено!', 'good');
      return;
    }
    this.phase = 'victory';
    this.boss = null;
    this.fs = null;
  }

  chooseShop(kind: 'items' | 'stats'): void {
    this.shopChoice = kind;
    if (kind === 'stats') {
      healthUp(this.player, BRATISHKI_HEALTH_UP);
      this.buffOffers = this.pickThreeBuffs();
      this.addLog(`Братишкино логово: +${BRATISHKI_HEALTH_UP} HP. Выбери один из трёх баффов.`, 'good');
    } else {
      damageUp(this.player, STAS_DAMAGE_UP);
      this.itemOffers = this.pickThreeItems();
      this.addLog(`Лавка Серого Стаса: +${STAS_DAMAGE_UP} урона. Выбери один из трёх предметов.`, 'good');
    }
    this.phase = 'shop';
  }

  private pickThreeBuffs(): BuffDef[] {
    const res: BuffDef[] = [];
    const available = BUFFS.filter(b => this.usedBuffs.includes(b.name));
    for (let i = 0; i < 3 && available.length > 0; i++) {
      const idx = Math.floor(Math.random() * available.length);
      const pick = available.splice(idx, 1)[0];
      res.push(pick);
    }
    return res;
  }

  private pickThreeItems(): ItemDef[] {
    const res: ItemDef[] = [];
    const available = ITEMS.filter(i => this.usedItems.includes(i.name));
    for (let i = 0; i < 3 && available.length > 0; i++) {
      const idx = Math.floor(Math.random() * available.length);
      const pick = available.splice(idx, 1)[0];
      res.push(pick);
    }
    return res;
  }

  chooseBuff(buff: BuffDef): void {
    this.usedBuffs = this.usedBuffs.filter(n => n !== buff.name);
    const stats: string[] = [];
    if (buff.health > 0) { healthUpProcent(this.player, buff.health); stats.push(`+${buff.health}% HP`); }
    else if (buff.health < 0) { healthDownProcent(this.player, -buff.health); stats.push(`${buff.health}% HP`); }
    if (buff.damage > 0) { damageUpProcent(this.player, buff.damage); stats.push(`+${buff.damage}% урона`); }
    if (buff.criticalChance > 0) { criticalChanceUp(this.player, buff.criticalChance); stats.push(`+${buff.criticalChance}% крита`); }
    if (buff.lifesteal > 0) { lifestealUp(this.player, buff.lifesteal); stats.push(`+${buff.lifesteal}% вампиризма`); }
    if (!this.player.allItems.includes(buff.name)) this.player.allItems.push(buff.name);
    this.lastShopGain = { name: buff.name, description: buff.description, stats };
    this.shopChoice = null;
    this.buffOffers = [];
    this.phase = 'shopResult';
  }

  chooseItem(item: ItemDef): void {
    this.usedItems = this.usedItems.filter(n => n !== item.name);
    this.player.item = item.name;
    if (!this.player.allItems.includes(item.name)) this.player.allItems.push(item.name);
    this.lastShopGain = { name: item.name, description: item.description, stats: [] };
    this.shopChoice = null;
    this.itemOffers = [];
    this.phase = 'shopResult';
  }

  nextFight(): void {
    this.shopChoice = null;
    this.buffOffers = [];
    this.itemOffers = [];
    this.lastShopGain = null;
    this.prepareFight();
  }

  useItem(): void {
    if (!this.fs || !this.boss || this.phase !== 'battle') return;
    if (this.player.item === 'Пусто') { this.addLog('Не прокатит, друг', 'bad'); return; }
    if (this.player.silence) { this.addLog('Сорян, но ты забанен', 'bad'); return; }
    if (this.player.stanTimer > 0) { this.addLog('Не прокатит бро, ты в стане', 'bad'); return; }

    const itemName = this.player.item;
    const { player, boss } = this;
    const lines: LogLine[] = [];

    switch (itemName) {
      case 'Жигули': {
        const v = 150;
        if (boss.name === BOSS_NAMES.Doner) { healthUp(boss, v); lines.push({ id: Math.random(), text: `Пизда твоему бухлу, Донер его выпил +${v}`, kind: 'bad' }); }
        else { healthUp(player, v); lines.push({ id: Math.random(), text: `Жигули: +${v} HP`, kind: 'good' }); }
        break;
      }
      case 'Сидр': {
        const v = 300;
        if (boss.name === BOSS_NAMES.Doner) { healthUp(boss, v); lines.push({ id: Math.random(), text: `Пизда твоему бухлу, Донер его выпил +${v}`, kind: 'bad' }); }
        else { healthUp(player, v); lines.push({ id: Math.random(), text: `Сидр: +${v} HP`, kind: 'good' }); }
        break;
      }
      case 'Балабаха Багбира': {
        const v = 500;
        if (boss.name === BOSS_NAMES.Doner) { healthUp(boss, v); lines.push({ id: Math.random(), text: `Пизда твоему бухлу, Донер его выпил +${v}`, kind: 'bad' }); }
        else { healthUp(player, v); lines.push({ id: Math.random(), text: `Балабаха Багбира: +${v} HP`, kind: 'good' }); }
        break;
      }
      case 'Святая минералочка': {
        regenerationUp(player, 100);
        lines.push({ id: Math.random(), text: 'Святая минералочка: +100 регенерации', kind: 'good' });
        break;
      }
      case 'Лезвия бритвы': {
        healthDown(boss, 150); boss.bleeding = true;
        lines.push({ id: Math.random(), text: `Лезвия бритвы: босс −150, кровотечение`, kind: 'good' });
        break;
      }
      case 'Травмат Володи': {
        if (boss.name === BOSS_NAMES.Viv) {
          healthDown(player, VIV_TRAVMAT); player.bleeding = true;
          lines.push({ id: Math.random(), text: `Володя забрал свой травмат! −${VIV_TRAVMAT} HP и кровотечение`, kind: 'bad' });
        } else {
          healthDown(boss, 300); boss.bleeding = true;
          lines.push({ id: Math.random(), text: `Травмат Володи: босс −300, кровотечение`, kind: 'good' });
        }
        break;
      }
      case '2.5-литровка Колы': {
        const v = 500;
        if (boss.name === BOSS_NAMES.Doner) {
          healthDown(player, v); healthDown(boss, v);
          lines.push({ id: Math.random(), text: `Открывая твою Колу, Донер захуярил и себя, и тебя! −${v} обоим`, kind: 'bad' });
        } else {
          healthDown(boss, v);
          lines.push({ id: Math.random(), text: `Кола: босс −${v}`, kind: 'good' });
        }
        break;
      }
      case 'Потный носок': {
        if (boss.name === BOSS_NAMES.Doner) {
          healthUp(boss, DONER_SOCK); regenerationUp(boss, DONER_SOCK);
          lines.push({ id: Math.random(), text: `Да его носки куда уж жестче +${DONER_SOCK} HP и регенерации`, kind: 'bad' });
        } else {
          healthDown(boss, 100); boss.poison = true;
          lines.push({ id: Math.random(), text: 'Потный носок: босс −100, отравление', kind: 'good' });
        }
        break;
      }
      case 'Блевотный харчок': {
        if (boss.name === BOSS_NAMES.Doner) {
          healthUp(boss, DONER_HARCHOK); regenerationUp(boss, DONER_HARCHOK);
          lines.push({ id: Math.random(), text: `Он его ассимилировал! +${DONER_HARCHOK} HP и регенерации`, kind: 'bad' });
        } else {
          healthDown(boss, 200); boss.poison = true;
          lines.push({ id: Math.random(), text: 'Блевотный харчок: босс −200, отравление', kind: 'good' });
        }
        break;
      }
      case 'Рампаг': {
        if (boss.name === BOSS_NAMES.Doner) {
          boss.health = 0;
          lines.push({ id: Math.random(), text: 'Рампаг заходит сзади! Моментальная смерть для Донера!', kind: 'good' });
        } else {
          boss.stanTimer = 1;
          lines.push({ id: Math.random(), text: 'Рампаг: босс оглушён', kind: 'good' });
        }
        break;
      }
      case 'Золотые Ролексы': {
        player.cooldown = 0;
        lines.push({ id: Math.random(), text: 'Золотые Ролексы: перезарядка сброшена', kind: 'good' });
        break;
      }
      case 'Вакцина': {
        player.poison = false; player.bleeding = false;
        lines.push({ id: Math.random(), text: 'Вакцина: недуги сняты', kind: 'good' });
        break;
      }
      case 'Шига': {
        const foods = ['Сочник со сгухой', 'Дубайский шаурмец', 'Мясо Андрея', '5 пицц'];
        const hasFood = foods.some(f => player.allItems.includes(f));
        if (hasFood) { healthUpProcent(player, 30); damageUpProcent(player, 30); lines.push({ id: Math.random(), text: 'Шига: +30% HP и урона', kind: 'good' }); }
        else { healthDownProcent(player, 30); damageUpProcent(player, 30); lines.push({ id: Math.random(), text: 'Шига: −30% HP, +30% урона', kind: 'bad' }); }
        break;
      }
      case 'Мадам': {
        damageDownProcent(boss, 50);
        lines.push({ id: Math.random(), text: 'Мадам: босс −50% урона', kind: 'good' });
        break;
      }
    }

    this.player.item = 'Пусто';
    this.log = [...lines, ...this.log].slice(0, 30);

    if (this.boss.health <= 0 && this.player.health > 0) this.endFightVictory();
    else if (this.player.health <= 0) { this.phase = 'lost'; this.addLog('Герой пал в бою', 'bad'); }
  }

  toJSON() {
    return {
      heroId: this.player.heroId,
      player: this.player,
      winRate: this.winRate,
      usedBosses: this.usedBosses,
      usedBuffs: this.usedBuffs,
      usedItems: this.usedItems,
      phase: this.phase,
      boss: this.boss,
      fs: this.fs ? {
        poisonDamage: this.fs.poisonDamage,
        winRate: this.fs.winRate,
        playerAttackDamage: this.fs.playerAttackDamage,
        bossAttackDamage: this.fs.bossAttackDamage,
        lifestealHeal: this.fs.lifestealHeal,
        returnalDamage: this.fs.returnalDamage,
        sanyaSkillDamage: this.fs.sanyaSkillDamage,
        kolyaHackDamageValue: this.fs.kolyaHackDamageValue,
        lastRegenPlayer: this.fs.lastRegenPlayer,
        lastRegenBoss: this.fs.lastRegenBoss,
        lastPoisonPlayer: this.fs.lastPoisonPlayer,
        lastPoisonBoss: this.fs.lastPoisonBoss,
        lastBleedPlayer: this.fs.lastBleedPlayer,
        lastBleedBoss: this.fs.lastBleedBoss,
      } : null,
      location: this.location,
      locationEffects: this.locationEffects,
      log: this.log,
      shopChoice: this.shopChoice,
      buffOffers: this.buffOffers,
      itemOffers: this.itemOffers,
      lastShopGain: this.lastShopGain,
    };
  }

  static fromJSON(data: any): GameSession {
    const s = new GameSession(data.heroId);
    s.player = data.player;
    s.player.returnalValue = s.player.returnalValue ?? 0;
    s.winRate = data.winRate ?? 0;
    s.usedBosses = data.usedBosses ?? [];
    s.usedBuffs = data.usedBuffs ?? [];
    s.usedItems = data.usedItems ?? [];
    s.phase = data.phase ?? 'menu';
    s.location = data.location ?? null;
    s.locationEffects = data.locationEffects ?? [];
    s.log = data.log ?? [];
    s.shopChoice = data.shopChoice ?? null;
    s.buffOffers = data.buffOffers ?? [];
    s.itemOffers = data.itemOffers ?? [];
    s.lastShopGain = data.lastShopGain ?? null;

    if (data.boss) s.boss = data.boss;

    if (data.fs && s.boss) {
      s.fs = {
        player: s.player,
        boss: s.boss,
        poisonDamage: data.fs.poisonDamage,
        winRate: data.fs.winRate,
        playerAttackDamage: data.fs.playerAttackDamage ?? 0,
        bossAttackDamage: data.fs.bossAttackDamage ?? 0,
        lifestealHeal: data.fs.lifestealHeal ?? 0,
        returnalDamage: data.fs.returnalDamage ?? 0,
        sanyaSkillDamage: data.fs.sanyaSkillDamage ?? 0,
        kolyaHackDamageValue: data.fs.kolyaHackDamageValue ?? 0,
        lastRegenPlayer: data.fs.lastRegenPlayer ?? 0,
        lastRegenBoss: data.fs.lastRegenBoss ?? 0,
        lastPoisonPlayer: data.fs.lastPoisonPlayer ?? 0,
        lastPoisonBoss: data.fs.lastPoisonBoss ?? 0,
        lastBleedPlayer: data.fs.lastBleedPlayer ?? 0,
        lastBleedBoss: data.fs.lastBleedBoss ?? 0,
      };
    }

    if (s.phase === 'battle' && (!s.boss || !s.fs)) {
      s.prepareFight();
    }

    return s;
  }
}

export { HEROES, HERO_SKILL_INFO, BUFFS, ITEMS, LOCATIONS };