import { defineContentScript } from 'wxt/utils/define-content-script';
import { scrapeArticle, isXArticlePage } from '../lib/scraper';
import { htmlToMarkdown } from '../lib/markdown';
import { detectXTheme, watchThemeChanges, applyTheme } from '../lib/theme';
import { createFAB, resetFAB, showFABSuccess, showFABError } from '../components/fab';

export default defineContentScript({
  matches: ['https://x.com/*', 'https://twitter.com/*'],
  main(ctx) {
    let fabCleanup: (() => void) | null = null;
    let debounceTimer: ReturnType<typeof setTimeout> | null = null;
    let lastUrl = '';

    function isXPage(): boolean {
      return window.location.hostname === 'x.com' || window.location.hostname === 'twitter.com';
    }

    function init() {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = null;
      }

      if (!isXPage()) return;

      // FAB already in DOM on an article page — nothing to do
      if (document.querySelector('.xat-fab') && isXArticlePage()) return;

      // Not an article page — remove FAB if present
      if (!isXArticlePage()) {
        if (fabCleanup) {
          fabCleanup();
          fabCleanup = null;
        }
        return;
      }

      // Article page, no FAB — create it
      const theme = detectXTheme();
      const { destroy } = createFAB(handleCapture, theme);
      fabCleanup = destroy;

      watchThemeChanges((newTheme) => {
        applyTheme(newTheme, document.documentElement);
      });
    }

    async function handleCapture() {
      const article = scrapeArticle();
      if (!article) {
        const fab = document.querySelector('.xat-fab') as HTMLButtonElement;
        showFABError(fab);
        setTimeout(() => resetFAB(fab), 2000);
        return;
      }

      const markdown = htmlToMarkdown(article.bodyHtml);

      try {
        const response = await chrome.runtime.sendMessage({
          type: 'PROCESS_ARTICLE',
          article,
          markdown,
        });

        const fab = document.querySelector('.xat-fab') as HTMLButtonElement;
        if (response?.success) {
          showFABSuccess(fab);
        } else {
          showFABError(fab);
          setTimeout(() => resetFAB(fab), 2000);
        }
      } catch (error) {
        const fab = document.querySelector('.xat-fab') as HTMLButtonElement;
        showFABError(fab);
        setTimeout(() => resetFAB(fab), 2000);
      }
    }

    init();

    const observer = new MutationObserver(() => {
      const url = location.href;
      const urlChanged = url !== lastUrl;
      if (urlChanged) lastUrl = url;

      // SPA navigation: destroy old FAB, re-init
      if (urlChanged && fabCleanup) {
        fabCleanup();
        fabCleanup = null;
      }

      if (debounceTimer) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(init, 800);
    });

    lastUrl = location.href;
    observer.observe(document.body, { childList: true, subtree: true });

    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message.type === 'TRIGGER_CAPTURE') {
        handleCapture().then(() => sendResponse({ ok: true }));
        return true;
      }
    });

    ctx.onInvalidated(() => {
      observer.disconnect();
      if (debounceTimer) clearTimeout(debounceTimer);
      if (fabCleanup) fabCleanup();
    });
  },
});
