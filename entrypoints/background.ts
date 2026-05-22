import { defineBackground } from 'wxt/utils/define-background';
import { getSettings } from '../lib/settings';
import { translate } from '../lib/translator';
import { buildNote } from '../lib/markdown';
import { ObsidianClient } from '../lib/obsidian';
import { addHistoryEntry, updateHistoryEntry } from '../lib/history';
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
  const settings = await getSettings();

  if (!settings.llmApiKey) {
    return { success: false, error: 'LLM API key not configured' };
  }
  if (!settings.obsidianApiToken) {
    return { success: false, error: 'Obsidian API token not configured' };
  }

  const historyId = await addHistoryEntry({
    title: article.title,
    url: article.url,
    status: 'in-progress',
  });

  try {
    const obsidian = new ObsidianClient(settings);

    const imageMap = new Map<string, string>();
    for (const image of article.images) {
      const fileName = `x-article-${article.tweetId}-img${image.index}.jpg`;
      const savePath = `${settings.obsidianImagePath}${fileName}`;
      const success = await obsidian.downloadAndUploadImage(image.url, savePath);
      if (success) {
        const relativePath = `assets/${fileName}`;
        imageMap.set(image.url, relativePath);
      } else {
        imageMap.set(image.url, '[image unavailable]');
      }
    }

    const translationResult = await translate(
      {
        article,
        markdown: originalMarkdown,
        sourceLanguage: settings.sourceLanguage,
        targetLanguage: settings.targetLanguage,
      },
      settings
    );

    const noteContent = buildNote(article, originalMarkdown, translationResult.translatedMarkdown, {
      sourceLanguage: settings.sourceLanguage,
      targetLanguage: settings.targetLanguage,
      llmProvider: settings.llmProvider,
      imageMap,
    });

    const sanitizedTitle = article.title
      .replace(/[<>:"/\\|?*]/g, '-')
      .substring(0, 100);
    const notePath = `${settings.obsidianSavePath}${sanitizedTitle}.md`;
    await obsidian.writeNote(notePath, noteContent);

    await updateHistoryEntry(historyId, {
      status: 'success',
      notePath,
    });

    return { success: true, notePath };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    await updateHistoryEntry(historyId, {
      status: 'error',
      error: errorMessage,
    });
    return { success: false, error: errorMessage };
  }
}
