import { defineBackground } from 'wxt/utils/define-background';
import { getSettings } from '../lib/settings';
import { translate, translateTitle } from '../lib/translator';
import { buildNote } from '../lib/markdown';
import { ObsidianClient } from '../lib/obsidian';
import { addHistoryEntry, updateHistoryEntry, appendHistoryLogs } from '../lib/history';
import { PipelineLogger } from '../lib/logger';
import { ScrapedArticle, PipelineResult } from '../lib/types';

export default defineBackground(() => {
  chrome.runtime.onMessage.addListener(
    (message, _sender, sendResponse) => {
      if (message.type === 'PROCESS_ARTICLE') {
        processArticle(message.article, message.markdown)
          .then(sendResponse)
          .catch((error) => {
            sendResponse({
              success: false,
              error: error instanceof Error ? error.message : 'Unknown error',
            } as PipelineResult);
          });
        return true;
      }
    }
  );
});

async function processArticle(
  article: ScrapedArticle,
  originalMarkdown: string
): Promise<PipelineResult> {
  const log = new PipelineLogger();
  const settings = await getSettings();

  log.info('init', `Provider: ${settings.llmProvider}, Model: ${settings.llmModel}`);
  log.info('init', `Source: ${settings.sourceLanguage}, Target: ${settings.targetLanguage}`);
  log.info('init', `Article: "${article.title}" (${article.url})`);

  if (!settings.llmApiKey) {
    log.error('init', 'LLM API key not configured');
    const historyId = await addHistoryEntry({ title: article.title, url: article.url, status: 'error', error: 'LLM API key not configured' });
    await appendHistoryLogs(historyId, log.getLogs());
    return { success: false, error: 'LLM API key not configured' };
  }
  if (!settings.obsidianApiToken) {
    log.error('init', 'Obsidian API token not configured');
    const historyId = await addHistoryEntry({ title: article.title, url: article.url, status: 'error', error: 'Obsidian API token not configured' });
    await appendHistoryLogs(historyId, log.getLogs());
    return { success: false, error: 'Obsidian API token not configured' };
  }

  const historyId = await addHistoryEntry({
    title: article.title,
    url: article.url,
    status: 'in-progress',
  });

  try {
    const obsidian = new ObsidianClient(settings);

    // --- Images ---
    log.info('images', `Found ${article.images.length} image(s)`);
    const imageMap = new Map<string, string>();
    for (const image of article.images) {
      const fileName = `x-article-${article.tweetId}-img${image.index}.jpg`;
      const savePath = `${settings.obsidianImagePath}${fileName}`;
      log.info('images', `Uploading image ${image.index}: ${image.url}`);
      try {
        const success = await obsidian.downloadAndUploadImage(image.url, savePath);
        if (success) {
          const relativePath = `assets/${fileName}`;
          imageMap.set(image.url, relativePath);
          log.info('images', `Image ${image.index} uploaded OK`);
        } else {
          imageMap.set(image.url, '[image unavailable]');
          log.warn('images', `Image ${image.index} upload returned false`);
        }
      } catch (e) {
        imageMap.set(image.url, '[image unavailable]');
        log.error('images', `Image ${image.index} failed: ${e instanceof Error ? e.message : String(e)}`);
      }
    }

    // --- Translation ---
    log.info('translate', `Markdown length: ${originalMarkdown.length} chars`);
    log.info('translate', 'Calling LLM...');
    const t0 = Date.now();
    const [translationResult, translatedTitle] = await Promise.all([
      translate({
        article,
        markdown: originalMarkdown,
        sourceLanguage: settings.sourceLanguage,
        targetLanguage: settings.targetLanguage,
      }, settings),
      translateTitle(
        article.title,
        settings.sourceLanguage,
        settings.targetLanguage,
        settings
      ).catch(() => article.title),
    ]);
    log.info('translate', `Done in ${Date.now() - t0}ms, output length: ${translationResult.translatedMarkdown.length} chars`);
    log.info('translate', `Title: "${article.title}" → "${translatedTitle}"`);

    // --- Build note ---
    log.info('note', 'Building note content...');
    const noteContent = buildNote(article, originalMarkdown, translationResult.translatedMarkdown, {
      sourceLanguage: settings.sourceLanguage,
      targetLanguage: settings.targetLanguage,
      llmProvider: settings.llmProvider,
      imageMap,
      translatedTitle,
    });
    log.info('note', `Note size: ${noteContent.length} chars`);

    // --- Write to Obsidian ---
    const sanitizedTitle = translatedTitle
      .replace(/[<>:"/\\|?*]/g, '-')
      .substring(0, 100);
    const notePath = `${settings.obsidianSavePath}${sanitizedTitle}.md`;
    log.info('obsidian', `Writing to ${notePath}`);
    await obsidian.writeNote(notePath, noteContent);
    log.info('obsidian', 'Write successful');

    await updateHistoryEntry(historyId, {
      status: 'success',
      notePath,
    });
    await appendHistoryLogs(historyId, log.getLogs());

    return { success: true, notePath };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    log.error('pipeline', errorMessage);
    if (error instanceof Error && error.stack) {
      log.error('pipeline', error.stack);
    }
    await updateHistoryEntry(historyId, {
      status: 'error',
      error: errorMessage,
    });
    await appendHistoryLogs(historyId, log.getLogs());
    return { success: false, error: errorMessage };
  }
}
