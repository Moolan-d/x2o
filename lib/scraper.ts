import { ScrapedArticle, ImageInfo, VideoInfo } from './types';

const ARTICLE_SELECTORS = {
  // New X Article selectors (2025+)
  articleReadView: '[data-testid="twitterArticleReadView"]',
  articleTitle: '[data-testid="twitter-article-title"]',
  articleBodyNew: '[data-testid="longformRichTextComponent"]',
  // Legacy selectors (fallback)
  tweetContainer: 'article[data-testid="tweet"]',
  tweetText: '[data-testid="tweetText"]',
  // Common
  authorName: '[data-testid="User-Name"] span',
  authorHandle: '[data-testid="User-Name"] a[href*="/"]',
  images: 'img[src*="pbs.twimg.com"]',
  videos: 'video source, [data-testid="videoPlayer"] source',
  articleUrlPattern: /\/article\/\d+/,
};

function isNewXArticle(): boolean {
  return !!document.querySelector(ARTICLE_SELECTORS.articleReadView);
}

function isLegacyLongTweet(): boolean {
  const tweetText = document.querySelector(ARTICLE_SELECTORS.tweetText);
  return !!(tweetText?.textContent && tweetText.textContent.length > 280);
}

export function isXArticlePage(): boolean {
  if (ARTICLE_SELECTORS.articleUrlPattern.test(window.location.pathname)) {
    return true;
  }
  if (isNewXArticle()) return true;
  if (isLegacyLongTweet()) return true;
  return false;
}

function scrapeNewArticle(): ScrapedArticle | null {
  const container = document.querySelector(ARTICLE_SELECTORS.articleReadView);
  if (!container) return null;

  const urlMatch = window.location.pathname.match(/\/(?:article\/)?(\d+)/);
  const tweetId = urlMatch ? urlMatch[1] : Date.now().toString();

  const titleEl = container.querySelector(ARTICLE_SELECTORS.articleTitle);
  const title = titleEl?.textContent?.trim() || 'Untitled Article';

  const authorNameEl = container.querySelector(ARTICLE_SELECTORS.authorName)
    || document.querySelector(ARTICLE_SELECTORS.authorName);
  const authorName = authorNameEl?.textContent || 'Unknown';

  const authorHandleEl = container.querySelector(ARTICLE_SELECTORS.authorHandle)
    || document.querySelector(ARTICLE_SELECTORS.authorHandle);
  const authorHref = authorHandleEl?.getAttribute('href') || '';
  const authorHandle = authorHref.replace('/', '@');

  const bodyEl = container.querySelector(ARTICLE_SELECTORS.articleBodyNew);
  const bodyHtml = bodyEl?.innerHTML || '';

  const imageEls = container.querySelectorAll(ARTICLE_SELECTORS.images);
  const images: ImageInfo[] = Array.from(imageEls).map((img, index) => ({
    url: (img as HTMLImageElement).src,
    alt: (img as HTMLImageElement).alt || `Image ${index + 1}`,
    index,
  }));

  const videoEls = container.querySelectorAll(ARTICLE_SELECTORS.videos);
  const videos: VideoInfo[] = Array.from(videoEls).map((source) => ({
    url: (source as HTMLSourceElement).src || '',
    type: (source as HTMLSourceElement).type || 'video/mp4',
  }));

  return {
    tweetId,
    title,
    author: authorName,
    authorHandle,
    url: window.location.href,
    bodyHtml,
    images,
    videos,
    scrapedAt: new Date().toISOString(),
  };
}

function scrapeLegacyArticle(): ScrapedArticle | null {
  if (!isLegacyLongTweet()) return null;

  const urlMatch = window.location.pathname.match(/\/(\d+)/);
  const tweetId = urlMatch ? urlMatch[1] : Date.now().toString();

  const titleEl = document.querySelector('h1')
    || document.querySelector(ARTICLE_SELECTORS.tweetText);
  const title = titleEl?.textContent?.split('\n')[0]?.trim() || 'Untitled Article';

  const authorNameEl = document.querySelector(ARTICLE_SELECTORS.authorName);
  const authorName = authorNameEl?.textContent || 'Unknown';

  const authorHandleEl = document.querySelector(ARTICLE_SELECTORS.authorHandle);
  const authorHref = authorHandleEl?.getAttribute('href') || '';
  const authorHandle = authorHref.replace('/', '@');

  const bodyEl = document.querySelector(ARTICLE_SELECTORS.tweetText);
  const bodyHtml = bodyEl?.innerHTML || '';

  const imageEls = document.querySelectorAll(ARTICLE_SELECTORS.images);
  const images: ImageInfo[] = Array.from(imageEls).map((img, index) => ({
    url: (img as HTMLImageElement).src,
    alt: (img as HTMLImageElement).alt || `Image ${index + 1}`,
    index,
  }));

  const videoEls = document.querySelectorAll(ARTICLE_SELECTORS.videos);
  const videos: VideoInfo[] = Array.from(videoEls).map((source) => ({
    url: (source as HTMLSourceElement).src || '',
    type: (source as HTMLSourceElement).type || 'video/mp4',
  }));

  return {
    tweetId,
    title,
    author: authorName,
    authorHandle,
    url: window.location.href,
    bodyHtml,
    images,
    videos,
    scrapedAt: new Date().toISOString(),
  };
}

export function scrapeArticle(): ScrapedArticle | null {
  return scrapeNewArticle() || scrapeLegacyArticle();
}
