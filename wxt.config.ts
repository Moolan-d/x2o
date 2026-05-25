import { defineConfig } from 'wxt';

export default defineConfig({
  manifest: {
    name: 'X Article Translator',
    description: 'Capture X Articles, translate via LLM, export to Obsidian',
    permissions: ['activeTab', 'storage', 'scripting'],
    host_permissions: [
      'https://x.com/*',
      'https://api.anthropic.com/*',
      'https://api.openai.com/*',
      'https://api.deepseek.com/*',
      'http://localhost:*/*',
      'https://localhost:*/*',
      'http://127.0.0.1:*/*',
      'https://127.0.0.1:*/*',
    ],
    action: {
      default_popup: 'popup.html',
    },
    options_page: 'options.html',
    icons: {
      16: 'icons/icon16.png',
      48: 'icons/icon48.png',
      128: 'icons/icon128.png',
    },
  },
});
