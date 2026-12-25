import bridge from '@vkontakte/vk-bridge';

const SESSION_KEY = 'burger_rpg_session';

function safeLocalSave(value: string) {
  try { localStorage.setItem(SESSION_KEY, value); } catch { /* ignore */ }
}

function safeLocalLoad(): string | null {
  try { return localStorage.getItem(SESSION_KEY); } catch { return null; }
}

function safeLocalClear() {
  try { localStorage.removeItem(SESSION_KEY); } catch { /* ignore */ }
}

export async function saveSessionToVK(state: unknown): Promise<void> {
  let value = JSON.stringify(state);
  if (value.length > 3800) {
    // Ужимаем лог, чтобы влезть в лимит VK Storage (4096 символов)
    const trimmed = { ...(state as any), log: (state as any).log?.slice(0, 5) ?? [] };
    value = JSON.stringify(trimmed);
  }
  safeLocalSave(value);
  try {
    await Promise.race([
      bridge.send('VKWebAppStorageSet', { key: SESSION_KEY, value }),
      new Promise<void>(resolve => setTimeout(resolve, 300)),
    ]);
  } catch { /* ignore */ }
}

export async function loadSessionFromVK(): Promise<unknown | null> {
  // Сначала пробуем VK Storage с таймаутом 500 мс
  try {
    const vkResult = await Promise.race([
      bridge.send('VKWebAppStorageGet', { keys: [SESSION_KEY] }),
      new Promise<null>(resolve => setTimeout(() => resolve(null), 500)),
    ]);
    if (vkResult) {
      const entry = (vkResult as any)?.keys?.find((k: { key: string; value: string }) => k.key === SESSION_KEY);
      if (entry?.value) return JSON.parse(entry.value);
    }
  } catch { /* вне VK — идём в localStorage */ }

  // Fallback: localStorage
  const raw = safeLocalLoad();
  if (raw) {
    try { return JSON.parse(raw); } catch { return null; }
  }
  return null;
}

export async function clearSessionInVK(): Promise<void> {
  safeLocalClear();
  try {
    await Promise.race([
      bridge.send('VKWebAppStorageSet', { key: SESSION_KEY, value: '' }),
      new Promise<void>(resolve => setTimeout(resolve, 300)),
    ]);
  } catch { /* ignore */ }
}