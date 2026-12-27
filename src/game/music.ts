let audio: HTMLAudioElement | null = null;
let enabled = false;
const SRC = '/BurgerGameBrowser/audio/main_menu.mp3';

export function isMusicEnabled(): boolean {
  return enabled;
}

export function playMenuMusic(): void {
  if (!enabled) return;
  if (!audio) {
    audio = new Audio(SRC);
    audio.loop = true;
    audio.volume = 0.5;
  }
  audio.play().catch(() => { /* автоплей может быть заблокирован */ });
}

export function stopMenuMusic(): void {
  if (audio) {
    audio.pause();
    audio.currentTime = 0;
  }
}

export function toggleMenuMusic(): boolean {
  enabled = !enabled;
  if (enabled) {
    playMenuMusic();
  } else {
    stopMenuMusic();
  }
  return enabled;
}