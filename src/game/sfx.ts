const CLICK_SRC = '/BurgerGameBrowser/audio/standart_button.mp3';
const ATTACK_SRC = '/BurgerGameBrowser/audio/attack_button.mp3';
const NOT_NOW_SRC = '/BurgerGameBrowser/audio/not_now_button.mp3';
const BRAT_SHOP_SRC = '/BurgerGameBrowser/audio/brat_shop_button.mp3';
const STAS_SHOP_SRC = '/BurgerGameBrowser/audio/stas_shop_button.mp3';
const SHOP_ITEM_SRC = '/BurgerGameBrowser/audio/shop_item_button.mp3';

function makeAudio(src: string, volume = 0.6): HTMLAudioElement {
  const a = new Audio(src);
  a.preload = 'auto';
  a.volume = volume;
  a.load();
  return a;
}

let clickAudio: HTMLAudioElement | null = null;
let attackAudio: HTMLAudioElement | null = null;
let notNowAudio: HTMLAudioElement | null = null;
let bratShopAudio: HTMLAudioElement | null = null;
let stasShopAudio: HTMLAudioElement | null = null;
let shopItemAudio: HTMLAudioElement | null = null;

export function preloadSfx(): void {
  if (!clickAudio) clickAudio = makeAudio(CLICK_SRC);
  if (!attackAudio) attackAudio = makeAudio(ATTACK_SRC);
  if (!notNowAudio) notNowAudio = makeAudio(NOT_NOW_SRC);
  if (!bratShopAudio) bratShopAudio = makeAudio(BRAT_SHOP_SRC);
  if (!stasShopAudio) stasShopAudio = makeAudio(STAS_SHOP_SRC);
  if (!shopItemAudio) shopItemAudio = makeAudio(SHOP_ITEM_SRC);
}

function play(audio: HTMLAudioElement | null, src: string): void {
  try {
    if (!audio) { preloadSfx(); }
    const a = audio ?? makeAudio(src);
    a.currentTime = 0;
    const p = a.play();
    if (p) p.catch(err => console.warn('sfx blocked:', err));
  } catch (e) {
    console.warn('sfx error:', e);
  }
}

export function playClick(): void { play(clickAudio, CLICK_SRC); }
export function playAttack(): void { play(attackAudio, ATTACK_SRC); }
export function playNotNow(): void { play(notNowAudio, NOT_NOW_SRC); }
export function playBratShop(): void { play(bratShopAudio, BRAT_SHOP_SRC); }
export function playStasShop(): void { play(stasShopAudio, STAS_SHOP_SRC); }
export function playShopItem(): void { play(shopItemAudio, SHOP_ITEM_SRC); }

let unlocked = false;

export function unlockSfx(): void {
  if (unlocked) return;
  unlocked = true;
  preloadSfx();
  [clickAudio, attackAudio, notNowAudio, bratShopAudio, stasShopAudio, shopItemAudio].forEach(a => {
    if (!a) return;
    try {
      a.volume = 0;
      a.play()
        .then(() => { a.pause(); a.currentTime = 0; a.volume = 0.6; })
        .catch(() => { a.volume = 0.6; });
    } catch { /* ignore */ }
  });
}