import { Settings, DEFAULT_SETTINGS } from './types';

const STORAGE_KEY = 'x-article-translator-settings';

export async function getSettings(): Promise<Settings> {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return { ...DEFAULT_SETTINGS, ...result[STORAGE_KEY] };
}

export async function saveSettings(settings: Partial<Settings>): Promise<void> {
  const current = await getSettings();
  const merged = { ...current, ...settings };
  await chrome.storage.local.set({ [STORAGE_KEY]: merged });
}

export async function clearSettings(): Promise<void> {
  await chrome.storage.local.remove(STORAGE_KEY);
}

export function onSettingsChanged(
  callback: (settings: Settings) => void
): void {
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes[STORAGE_KEY]) {
      callback(changes[STORAGE_KEY].newValue as Settings);
    }
  });
}
