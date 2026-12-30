let current: HTMLAudioElement | null = null;
let currentSrc = '';
let MUSIC_VOLUME = 0.2;
const usedRandom: Set<string> = new Set();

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

export function playRandomMusic(pool: string[], loop = true): void {
  if (!pool.length) return;
  let available = pool.filter(src => !usedRandom.has(src));
  if (available.length === 0) {
    usedRandom.clear();
    available = pool.slice();
  }
  const pick = available[Math.floor(Math.random() * available.length)];
  usedRandom.add(pick);
  playMusic(pick, loop);
}

export function resetRandomMusicHistory(): void {
  usedRandom.clear();
}

export function pauseMusic(): void {
  if (current) current.pause();
}

export function resumeMusic(): void {
  if (current) current.play().catch(() => {});
}