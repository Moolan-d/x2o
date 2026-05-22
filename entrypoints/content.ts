import { defineContentScript } from 'wxt/utils/define-content-script';
import { isXArticlePage, scrapeArticle } from '../lib/scraper';
import { htmlToMarkdown } from '../lib/markdown';
import { detectXTheme, watchThemeChanges, applyTheme } from '../lib/theme';
import { createFAB, resetFAB, showFABSuccess, showFABError } from '../components/fab';

export default defineContentScript({
  matches: ['https://x.com/*', 'https://twitter.com/*'],
  main(ctx) {
    let fabCleanup: (() => void) | null = null;

    function init() {
      if (fabCleanup) {
        fabCleanup();
        fabCleanup = null;
      }

      if (!isXArticlePage()) return;

      const theme = detectXTheme();
      const { fab, destroy } = createFAB(handleCapture, theme);
      fabCleanup = destroy;

      watchThemeChanges((newTheme) => {
        applyTheme(newTheme, document.documentElement);
      });
    }

    async function handleCapture() {
      const article = scrapeArticle();
      if (!article) {
        showFABError(document.querySelector('.xat-fab') as HTMLButtonElement);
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
      setTimeout(init, 500);
    });

    observer.observe(document.body, { childList: true, subtree: true });

    chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
      if (message.type === 'TRIGGER_CAPTURE') {
        handleCapture().then(() => sendResponse({ ok: true }));
        return true;
      }
    });

    ctx.onInvalidated(() => {
      observer.disconnect();
      if (fabCleanup) fabCleanup();
    });
  },
});
