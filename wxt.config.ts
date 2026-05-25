import { readFileSync } from 'node:fs';
import { defineConfig } from 'wxt';

const pkg = JSON.parse(readFileSync('./package.json', 'utf8')) as { version: string };
const extensionVersion = process.env.EXTENSION_VERSION ?? pkg.version;

export default defineConfig({
  manifest: {
    name: 'X2O - X Article Translator',
    version: extensionVersion,
    version_name: extensionVersion,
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
