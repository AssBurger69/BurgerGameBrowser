import type { HeroId } from './types';

const SOURCES = {
  click: '/BurgerGameBrowser/audio/standart_button.mp3',
  attack: '/BurgerGameBrowser/audio/attack_button.mp3',
  bossAttack: '/BurgerGameBrowser/audio/boss_attack.mp3',
  regen: '/BurgerGameBrowser/audio/regen_sound.mp3',
  poison: '/BurgerGameBrowser/audio/poison_sound.mp3',
  bleed: '/BurgerGameBrowser/audio/bleed_sound.mp3',
  notNow: '/BurgerGameBrowser/audio/not_now_button.mp3',
  bratShop: '/BurgerGameBrowser/audio/brat_shop_button.mp3',
  stasShop: '/BurgerGameBrowser/audio/stas_shop_button.mp3',
  shopItem: '/BurgerGameBrowser/audio/shop_item_button.mp3',
  mityaSkill: '/BurgerGameBrowser/audio/mitya_skill.mp3',
  sanyaSkill: '/BurgerGameBrowser/audio/sanya_skill.mp3',
  toshikSkill: '/BurgerGameBrowser/audio/toshik_skill.mp3',
  kolyaSkill: '/BurgerGameBrowser/audio/kolya_skill.mp3',
  temichSkill: '/BurgerGameBrowser/audio/temich_skill.mp3',
} as const;

type SfxName = keyof typeof SOURCES;

let ctx: AudioContext | null = null;
const buffers: Partial<Record<SfxName, AudioBuffer>> = {};
const pending: Partial<Record<SfxName, Promise<AudioBuffer | null>>> = {};

function getCtx(): AudioContext | null {
  try {
    if (!ctx) {
      const AC = window.AudioContext || (window as any).webkitAudioContext;
      ctx = new AC();
    }
    return ctx;
  } catch {
    return null;
  }
}

async function loadBuffer(name: SfxName): Promise<AudioBuffer | null> {
  if (buffers[name]) return buffers[name]!;
  if (pending[name]) return pending[name]!;
  const c = getCtx();
  if (!c) return null;
  const p = fetch(SOURCES[name])
    .then(r => r.arrayBuffer())
    .then(ab => c.decodeAudioData(ab))
    .then(buf => { buffers[name] = buf; return buf; })
    .catch(() => null);
  pending[name] = p;
  const res = await p;
  delete pending[name];
  return res;
}

export function preloadSfx(): void {
  (Object.keys(SOURCES) as SfxName[]).forEach(name => { loadBuffer(name); });
}

export function unlockSfx(): void {
  const c = getCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
  preloadSfx();
}

function playBuffer(name: SfxName): void {
  const c = getCtx();
  if (!c) return;
  if (c.state === 'suspended') c.resume().catch(() => {});
  const buf = buffers[name];
  if (buf) {
    const src = c.createBufferSource();
    src.buffer = buf;
    const gain = c.createGain();
    gain.gain.value = 0.6;
    src.connect(gain).connect(c.destination);
    src.start();
    return;
  }
  loadBuffer(name).then(b => {
    if (!b) return;
    const src = c.createBufferSource();
    src.buffer = b;
    const gain = c.createGain();
    gain.gain.value = 0.6;
    src.connect(gain).connect(c.destination);
    src.start();
  });
}

export function playClick(): void { playBuffer('click'); }
export function playAttack(): void { playBuffer('attack'); }
export function playBossAttack(): void { playBuffer('bossAttack'); }
export function playRegen(): void { playBuffer('regen'); }
export function playPoison(): void { playBuffer('poison'); }
export function playBleed(): void { playBuffer('bleed'); }
export function playNotNow(): void { playBuffer('notNow'); }
export function playBratShop(): void { playBuffer('bratShop'); }
export function playStasShop(): void { playBuffer('stasShop'); }
export function playShopItem(): void { playBuffer('shopItem'); }

export function playSkill(heroId: HeroId): void {
  switch (heroId) {
    case 'mitya': playBuffer('mityaSkill'); break;
    case 'sanya': playBuffer('sanyaSkill'); break;
    case 'toshik': playBuffer('toshikSkill'); break;
    case 'kolya': playBuffer('kolyaSkill'); break;
    case 'temich': playBuffer('temichSkill'); break;
  }
}