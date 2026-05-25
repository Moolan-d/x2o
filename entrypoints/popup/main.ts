import { getHistory } from '../../lib/history';
import { HistoryEntry, LogEntry } from '../../lib/types';

async function init() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const isXArticle = tab?.url?.includes('x.com/') || tab?.url?.includes('twitter.com/');

  updateStatus(isXArticle, tab?.title || '');
  await loadHistory();

  const actionBtn = document.getElementById('actionBtn') as HTMLButtonElement;
  if (isXArticle) {
    actionBtn.disabled = false;
    actionBtn.addEventListener('click', handleCapture);
  }

  document.getElementById('settingsBtn')?.addEventListener('click', openSettings);
  document.getElementById('settingsLink')?.addEventListener('click', openSettings);
  document.getElementById('vaultLink')?.addEventListener('click', openVault);
  document.getElementById('logCloseBtn')?.addEventListener('click', closeLogPanel);
  document.getElementById('logExportBtn')?.addEventListener('click', exportLogs);
}

function updateStatus(isActive: boolean, title: string) {
  const dot = document.getElementById('statusDot')!;
  const titleEl = document.getElementById('statusTitle')!;
  const subtitleEl = document.getElementById('statusSubtitle')!;

  if (isActive) {
    dot.className = 'popup-status-dot active';
    titleEl.textContent = '检测到 X Article';
    subtitleEl.textContent = title.substring(0, 40) + (title.length > 40 ? '...' : '');
  } else {
    dot.className = 'popup-status-dot inactive';
    titleEl.textContent = '未检测到 X Article';
    subtitleEl.textContent = '请在 X Article 页面使用';
  }
}

async function loadHistory() {
  const history = await getHistory();
  const list = document.getElementById('historyList')!;
  list.innerHTML = '';

  if (history.length === 0) {
    list.innerHTML = '<div style="font-size:12px;color:var(--foreground-muted);text-align:center;padding:12px">暂无记录</div>';
    return;
  }

  for (const entry of history.slice(0, 5)) {
    list.appendChild(createHistoryItem(entry));
  }
}

function createHistoryItem(entry: HistoryEntry): HTMLElement {
  const item = document.createElement('div');
  item.className = 'history-item';
  const icon = getStatusIcon(entry.status);
  const time = formatTime(entry.timestamp);
  item.innerHTML = `${icon}<span class="history-item-title">${escapeHtml(entry.title)}</span><span class="history-item-time">${time}</span>`;

  if (entry.logs && entry.logs.length > 0) {
    item.classList.add('has-logs');
    item.addEventListener('click', () => openLogPanel(entry));
  }
  return item;
}

function getStatusIcon(status: string): string {
  switch (status) {
    case 'success': return '<svg viewBox="0 0 24 24" fill="none" stroke="#22C55E" stroke-width="2.5"><path d="M20 6 9 17l-5-5"/></svg>';
    case 'error': return '<svg viewBox="0 0 24 24" fill="none" stroke="#EF4444" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>';
    case 'in-progress': return '<svg viewBox="0 0 24 24" fill="none" stroke="#5E6AD2" stroke-width="2.5" class="spinning"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>';
    default: return '';
  }
}

function formatTime(isoString: string): string {
  const date = new Date(isoString);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return `${Math.floor(diffHr / 24)}d ago`;
}

async function handleCapture() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) return;
  chrome.tabs.sendMessage(tab.id, { type: 'TRIGGER_CAPTURE' });
  window.close();
}

function openSettings() { chrome.runtime.openOptionsPage(); }
function openVault() { chrome.runtime.openOptionsPage(); }

function escapeHtml(str: string): string {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// --- Log Panel ---
let currentLogs: LogEntry[] = [];
let currentLogTitle = '';

function openLogPanel(entry: HistoryEntry) {
  currentLogs = entry.logs || [];
  currentLogTitle = entry.title;
  const panel = document.getElementById('logPanel')!;
  const title = document.getElementById('logPanelTitle')!;
  const body = document.getElementById('logBody')!;

  title.textContent = entry.title.substring(0, 40) + (entry.title.length > 40 ? '...' : '');
  body.innerHTML = '';

  for (const log of currentLogs) {
    const line = document.createElement('div');
    line.className = `log-line log-line--${log.level}`;
    const time = new Date(log.time);
    const ts = `${String(time.getHours()).padStart(2, '0')}:${String(time.getMinutes()).padStart(2, '0')}:${String(time.getSeconds()).padStart(2, '0')}`;
    line.innerHTML = `<span class="log-line__time">${ts}</span><span class="log-line__step">${escapeHtml(log.step)}</span><span class="log-line__msg">${escapeHtml(log.message)}</span>`;
    body.appendChild(line);
  }

  panel.classList.add('visible');
}

function closeLogPanel() {
  document.getElementById('logPanel')!.classList.remove('visible');
}

function exportLogs() {
  const lines = currentLogs.map(log => {
    const time = new Date(log.time).toISOString();
    return `[${time}] [${log.level.toUpperCase()}] [${log.step}] ${log.message}`;
  });
  const content = `# X Article Translator — Logs\n# Title: ${currentLogTitle}\n# Exported: ${new Date().toISOString()}\n\n${lines.join('\n')}`;
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `xat-logs-${Date.now()}.txt`;
  a.click();
  URL.revokeObjectURL(url);
}

init();
