import { HistoryEntry, LogEntry } from './types';

const HISTORY_KEY = 'x-article-translator-history';
const MAX_HISTORY = 20;

export async function getHistory(): Promise<HistoryEntry[]> {
  const result = await chrome.storage.local.get(HISTORY_KEY);
  return result[HISTORY_KEY] || [];
}

export async function addHistoryEntry(
  entry: Omit<HistoryEntry, 'id' | 'timestamp'>
): Promise<string> {
  const id = `hist_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const history = await getHistory();
  const newEntry: HistoryEntry = {
    ...entry,
    id,
    timestamp: new Date().toISOString(),
  };
  history.unshift(newEntry);
  if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
  await chrome.storage.local.set({ [HISTORY_KEY]: history });
  return id;
}

export async function updateHistoryEntry(
  id: string,
  updates: Partial<HistoryEntry>
): Promise<void> {
  const history = await getHistory();
  const index = history.findIndex((e) => e.id === id);
  if (index >= 0) {
    history[index] = { ...history[index], ...updates };
    await chrome.storage.local.set({ [HISTORY_KEY]: history });
  }
}

export async function appendHistoryLogs(
  id: string,
  logs: LogEntry[]
): Promise<void> {
  const history = await getHistory();
  const index = history.findIndex((e) => e.id === id);
  if (index >= 0) {
    history[index].logs = logs;
    await chrome.storage.local.set({ [HISTORY_KEY]: history });
  }
}
