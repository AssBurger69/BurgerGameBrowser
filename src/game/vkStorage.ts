import bridge from '@vkontakte/vk-bridge';

const SESSION_KEY = 'burger_rpg_session';

export async function saveSessionToVK(state: unknown): Promise<void> {
  const value = JSON.stringify(state);
  await bridge.send('VKWebAppStorageSet', {
    key: SESSION_KEY,
    value,
  });
}

export async function loadSessionFromVK(): Promise<unknown | null> {
  try {
    const result = await bridge.send('VKWebAppStorageGet', {
      keys: [SESSION_KEY],
    });
    const entry = result.keys?.find((k: { key: string; value: string }) => k.key === SESSION_KEY);
    if (!entry || !entry.value) return null;
    return JSON.parse(entry.value);
  } catch {
    return null;
  }
}

export async function clearSessionInVK(): Promise<void> {
  await bridge.send('VKWebAppStorageSet', {
    key: SESSION_KEY,
    value: '',
  });
}