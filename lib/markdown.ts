import TurndownService from 'turndown';
import { ScrapedArticle } from './types';

const turndown = new TurndownService({
  headingStyle: 'atx',
  codeBlockStyle: 'fenced',
  bulletListMarker: '-',
  emDelimiter: '*',
});

turndown.addRule('boldSpan', {
  filter: (node) => {
    if (node.nodeName !== 'SPAN') return false;
    const style = (node as HTMLSpanElement).getAttribute('style') || '';
    return /font-weight:\s*(bold|[6-9]\d\d)/.test(style);
  },
  replacement: (content) => `**${content}**`,
});

turndown.addRule('italicSpan', {
  filter: (node) => {
    if (node.nodeName !== 'SPAN') return false;
    const style = (node as HTMLSpanElement).getAttribute('style') || '';
    return /font-style:\s*italic/.test(style);
  },
  replacement: (content) => `*${content}*`,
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
    if (!src) return '';

    const parent = node.parentElement;
    let caption = '';
    if (parent) {
      const captionEl = parent.querySelector('[data-block="true"] span, figcaption');
      if (captionEl?.textContent) {
        caption = captionEl.textContent.trim();
      }
    }

    const captionLine = caption ? `\n*${caption}*` : '';
    return `![${alt}](${src})${captionLine}`;
  },
});

turndown.addRule('xStrikethrough', {
  filter: (node) => {
    if (node.nodeName === 'DEL' || node.nodeName === 'S') return true;
    if (node.nodeName === 'SPAN') {
      const style = (node as HTMLSpanElement).getAttribute('style') || '';
      return /text-decoration:\s*line-through/.test(style);
    }
    return false;
  },
  replacement: (content) => `~~${content.trim()}~~`,
});

turndown.addRule('xCodeBlock', {
  filter: (node) => {
    if (node.nodeName === 'PRE') {
      return !(node.firstChild && node.firstChild.nodeName === 'CODE');
    }
    if (node.nodeName === 'DIV') {
      const style = (node as HTMLElement).getAttribute('style') || '';
      return /font-family:\s*(monospace|Consolas|Menlo|Courier)/i.test(style);
    }
    return false;
  },
  replacement: (content, node) => {
    const className = (node as HTMLElement).getAttribute('class') || '';
    const langMatch = className.match(/language-(\S+)/);
    const lang = langMatch ? langMatch[1] : '';
    const code = (node as HTMLElement).textContent || content;
    return `\n\n\`\`\`${lang}\n${code.replace(/\n$/, '')}\n\`\`\`\n\n`;
  },
});

turndown.addRule('xEmbeddedTweet', {
  filter: (node) => {
    return (
      node.nodeName === 'ARTICLE' &&
      (node as HTMLElement).getAttribute('data-testid') === 'tweet'
    );
  },
  replacement: (content, node) => {
    const timeLink = (node as HTMLElement).querySelector('a[href*="/status/"]');
    const tweetUrl = timeLink
      ? `https://x.com${timeLink.getAttribute('href')}`
      : '';
    const urlSuffix = tweetUrl ? `\n> [View tweet](${tweetUrl})` : '';
    const quoted = content.trim().replace(/^/gm, '> ');
    return `\n\n${quoted}${urlSuffix}\n\n`;
  },
});

export function htmlToMarkdown(html: string): string {
  let md = turndown.turndown(html).trim();
  // Remove X Article image placeholder text
  md = md.replace(/XIMGPH_\d+/g, '');
  // Remove orphaned formatting delimiters
  md = md.replace(/\*{2,}\s*\*{2,}/g, '');
  md = md.replace(/~~\s*~~/g, '');
  // Fix broken headings: "## \n Content" → "## Content"
  md = md.replace(/^(#{1,6})[ \t]*\n+[ \t]*([^\n]+)$/gm, '$1 $2');
  // Fix link-wrapped images broken by turndown: "[\n\n![...](...)\n\n](...)" → "[![...](...)](...)"
  md = md.replace(/\[\s+!\[/g, '[![').replace(/\)\s+\]\(/g, ')](');
  // Collapse multiple blank lines
  md = md.replace(/\n{3,}/g, '\n\n');
  return md;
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

const LANGUAGE_NAMES: Record<string, string> = {
  'en': 'English',
  'zh': '中文',
  'zh-CN': '中文简体',
  'zh-TW': '中文繁體',
  'ja': '日本語',
  'ko': '한국어',
  'es': 'Español',
  'fr': 'Français',
  'de': 'Deutsch',
  'pt': 'Português',
  'ru': 'Русский',
  'ar': 'العربية',
};

function langName(code: string): string {
  return LANGUAGE_NAMES[code] || code;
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
    translatedTitle?: string;
  }
): string {
  const { sourceLanguage, targetLanguage, llmProvider, imageMap, translatedTitle } = settings;

  const original = replaceImageUrls(originalMarkdown, imageMap);
  const translated = replaceImageUrls(translatedMarkdown, imageMap);

  const displayTitle = translatedTitle
    ? `${translatedTitle}（${article.title}）`
    : article.title;

  const frontmatter = [
    '---',
    `title: "${escapeYaml(displayTitle)}"`,
    `original_title: "${escapeYaml(article.title)}"`,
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
    `# ${displayTitle}`,
    '',
    `> 作者: [${article.authorHandle}](${article.url.split('/status')[0]}) | [原文链接](${article.url})`,
    '',
    '---',
    '',
    `## 翻译（${langName(targetLanguage)}）`,
    '',
    translated,
    '',
    '---',
    '',
    `## 原文（${langName(sourceLanguage)}）`,
    '',
    original,
    videoSection,
  ].join('\n');
}

function escapeYaml(str: string): string {
  return str.replace(/"/g, '\\"');
}

function escapeRegex(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
