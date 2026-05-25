import { getSettings, saveSettings } from '../../lib/settings';
import { ObsidianClient } from '../../lib/obsidian';
import { Settings } from '../../lib/types';

async function init() {
  initTheme();
  await loadSettings();
  setupProviderToggle();
  setupActions();
}

// --- Theme ---
function initTheme() {
  const stored = localStorage.getItem('xat-theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = stored || (prefersDark ? 'dark' : 'light');
  applyTheme(theme);

  document.getElementById('themeToggle')?.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme') || 'dark';
    const next = current === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    localStorage.setItem('xat-theme', next);
  });
}

function applyTheme(theme: string) {
  document.documentElement.setAttribute('data-theme', theme);
}

// --- Settings ---
async function loadSettings() {
  const settings = await getSettings();
  (document.getElementById('llmProvider') as HTMLSelectElement).value = settings.llmProvider;
  updateModelOptions(settings.llmProvider);
  (document.getElementById('llmModel') as HTMLSelectElement).value = settings.llmModel;
  (document.getElementById('llmApiKey') as HTMLInputElement).value = settings.llmApiKey;
  (document.getElementById('llmBaseUrl') as HTMLInputElement).value = settings.llmBaseUrl || '';
  (document.getElementById('sourceLanguage') as HTMLSelectElement).value = settings.sourceLanguage;
  (document.getElementById('targetLanguage') as HTMLSelectElement).value = settings.targetLanguage;
  (document.getElementById('obsidianApiUrl') as HTMLInputElement).value = settings.obsidianApiUrl;
  (document.getElementById('obsidianApiToken') as HTMLInputElement).value = settings.obsidianApiToken;
  (document.getElementById('obsidianSavePath') as HTMLInputElement).value = settings.obsidianSavePath;
  (document.getElementById('obsidianImagePath') as HTMLInputElement).value = settings.obsidianImagePath;
  toggleBaseUrlField(settings.llmProvider);
}

function setupProviderToggle() {
  const providerSelect = document.getElementById('llmProvider') as HTMLSelectElement;
  providerSelect.addEventListener('change', () => {
    toggleBaseUrlField(providerSelect.value);
    updateModelOptions(providerSelect.value);
  });
}

function toggleBaseUrlField(provider: string) {
  const group = document.getElementById('llmBaseUrlGroup')!;
  group.style.display = provider === 'custom' ? 'flex' : 'none';
}

function updateModelOptions(provider: string) {
  const modelSelect = document.getElementById('llmModel') as HTMLSelectElement;
  modelSelect.innerHTML = '';
  const models: Record<string, { value: string; label: string }[]> = {
    claude: [
      { value: 'claude-sonnet-4-6', label: 'claude-sonnet-4-6' },
      { value: 'claude-opus-4-7', label: 'claude-opus-4-7' },
      { value: 'claude-haiku-4-5-20251001', label: 'claude-haiku-4-5' },
    ],
    openai: [
      { value: 'gpt-4o', label: 'gpt-4o' },
      { value: 'gpt-4', label: 'gpt-4' },
      { value: 'gpt-4o-mini', label: 'gpt-4o-mini' },
    ],
    deepseek: [
      { value: 'deepseek-v4-flash', label: 'deepseek-v4-flash' },
      { value: 'deepseek-v4-pro', label: 'deepseek-v4-pro' },
    ],
    custom: [{ value: 'custom', label: 'Custom Model' }],
  };
  (models[provider] || []).forEach(({ value, label }) => {
    const option = document.createElement('option');
    option.value = value;
    option.textContent = label;
    modelSelect.appendChild(option);
  });
}

function setupActions() {
  document.getElementById('saveBtn')?.addEventListener('click', handleSave);
  document.getElementById('testBtn')?.addEventListener('click', handleTest);
}

async function handleSave() {
  const settings: Partial<Settings> = {
    llmProvider: (document.getElementById('llmProvider') as HTMLSelectElement).value as Settings['llmProvider'],
    llmModel: (document.getElementById('llmModel') as HTMLSelectElement).value,
    llmApiKey: (document.getElementById('llmApiKey') as HTMLInputElement).value,
    llmBaseUrl: (document.getElementById('llmBaseUrl') as HTMLInputElement).value || undefined,
    sourceLanguage: (document.getElementById('sourceLanguage') as HTMLSelectElement).value,
    targetLanguage: (document.getElementById('targetLanguage') as HTMLSelectElement).value,
    obsidianApiUrl: (document.getElementById('obsidianApiUrl') as HTMLInputElement).value,
    obsidianApiToken: (document.getElementById('obsidianApiToken') as HTMLInputElement).value,
    obsidianSavePath: (document.getElementById('obsidianSavePath') as HTMLInputElement).value,
    obsidianImagePath: (document.getElementById('obsidianImagePath') as HTMLInputElement).value,
  };
  await saveSettings(settings);
  showToast('Settings saved', 'success');
}

async function handleTest() {
  const settings = await getSettings();
  const client = new ObsidianClient(settings);
  const result = await client.checkConnection();
  if (result.ok) {
    showToast('Obsidian connected', 'success');
  } else {
    showToast(`Connection failed: ${result.error}`, 'error');
  }
}

function showToast(message: string, type: 'success' | 'error') {
  const toast = document.getElementById('toast')!;
  toast.textContent = message;
  toast.className = `toast ${type}`;
  requestAnimationFrame(() => {
    toast.classList.add('visible');
  });
  setTimeout(() => {
    toast.classList.remove('visible');
  }, 2800);
}

init();
