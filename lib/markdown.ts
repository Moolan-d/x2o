import TurndownService from 'turndown';
import { ScrapedArticle } from './types';

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '*',
});

turndown.addRule('links', {
  filter: 'a',
  replacement: (content, node) => {
    const href = (node as HTMLAnchorElement).getAttribute('href');
    if (!href || href.startsWith('#')) return content;
    return `[${content}](${href})`;
  },
});

turndown.addRule('xMentions', {
  filter: (node) => {
    return (
      node.nodeName === 'A' &&
      (node as HTMLAnchorElement).getAttribute('href')?.startsWith('/') === true
    );
  },
  replacement: (content, node) => {
    const href = (node as HTMLAnchorElement).getAttribute('href') || '';
    return `[${content}](https://x.com${href})`;
  },
});

turndown.addRule('images', {
  filter: 'img',
  replacement: (content, node) => {
    const src = (node as HTMLImageElement).getAttribute('src') || '';
    const alt = (node as HTMLImageElement).getAttribute('alt') || 'image';
    return `![${alt}](${src})`;
  },
});

export function htmlToMarkdown(html: string): string {
  return turndown.turndown(html).trim();
}

export function replaceImageUrls(
  markdown: string,
  imageMap: Map<string, string>
): string {
  let result = markdown;
  for (const [originalUrl, localPath] of imageMap) {
    result = result.replace(
      new RegExp(escapeRegex(originalUrl), 'g'),
      localPath
    );
  }
  return result;
}

export function buildNote(
  article: ScrapedArticle,
  originalMarkdown: string,
  translatedMarkdown: string,
  settings: {
    sourceLanguage: string;
    targetLanguage: string;
    llmProvider: string;
    imageMap: Map<string, string>;
  }
): string {
  const { sourceLanguage, targetLanguage, llmProvider, imageMap } = settings;

  const original = replaceImageUrls(originalMarkdown, imageMap);
  const translated = replaceImageUrls(translatedMarkdown, imageMap);

  const frontmatter = [
    '---',
    `title: "${escapeYaml(article.title)}"`,
    `author: "${escapeYaml(article.authorHandle)}"`,
    `source: "${article.url}"`,
    `date_captured: "${article.scrapedAt.split('T')[0]}"`,
    `language_from: "${sourceLanguage}"`,
    `language_to: "${targetLanguage}"`,
    `llm_provider: "${llmProvider}"`,
    `tags: [x-article, translated]`,
    '---',
  ].join('\n');

  let videoSection = '';
  if (article.videos.length > 0) {
    videoSection = '\n\n---\n\n> 视频:\n' +
      article.videos
        .map((v) => `> [点击查看视频](${v.url})`)
        .join('\n');
  }

  return [
    frontmatter,
    '',
    `# ${article.title}`,
    '',
    `> 作者: [${article.authorHandle}](${article.url.split('/status')[0]}) | [原文链接](${article.url})`,
    '',
    '---',
    '',
    `## 原文 (${sourceLanguage})`,
    '',
    original,
    '',
    '---',
    '',
    `## 翻译 (${targetLanguage})`,
    '',
    translated,
    videoSection,
  ].join('\n');
}

function escapeYaml(str: string): string {
  return str.replace(/"/g, '\\"');
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
