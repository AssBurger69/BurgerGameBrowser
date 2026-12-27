let current: HTMLAudioElement | null = null;
let currentSrc = '';
let MUSIC_VOLUME = 0.2;

export function playMusic(src: string, loop = true): void {
  if (currentSrc === src && current) return;
  stopMusic();
  current = new Audio(src);
  current.loop = loop;
  current.volume = MUSIC_VOLUME;
  currentSrc = src;
  current.play().catch(() => { /* автоплей может быть заблокирован */ });
}

export function stopMusic(): void {
  if (current) {
    current.pause();
    current.currentTime = 0;
    current = null;
    currentSrc = '';
  }
}

export function setMusicVolume(v: number): void {
  MUSIC_VOLUME = Math.max(0, Math.min(1, v));
  if (current) current.volume = MUSIC_VOLUME;
}

export function getMusicVolume(): number {
  return MUSIC_VOLUME;
}