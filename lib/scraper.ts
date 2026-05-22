import { ScrapedArticle, ImageInfo, VideoInfo } from './types';

const ARTICLE_SELECTORS = {
  articleContainer: 'article[data-testid="tweet"]',
  articleBody: '[data-testid="tweetText"]',
  articleTitle: 'h1, [data-testid="tweetText"] span:first-child',
  authorName: '[data-testid="User-Name"] span',
  authorHandle: '[data-testid="User-Name"] a[href*="/"]',
  images: 'img[src*="pbs.twimg.com/media"]',
  videos: 'video source, [data-testid="videoPlayer"] source',
  articleUrlPattern: /\/i\/article\/\d+/,
};

export function isXArticlePage(): boolean {
  if (ARTICLE_SELECTORS.articleUrlPattern.test(window.location.pathname)) {
    return true;
  }

  const tweetText = document.querySelector(ARTICLE_SELECTORS.articleBody);
  if (tweetText && tweetText.textContent && tweetText.textContent.length > 280) {
    return true;
  }

  return false;
}

export function scrapeArticle(): ScrapedArticle | null {
  if (!isXArticlePage()) return null;

  const urlMatch = window.location.pathname.match(/\/(\d+)/);
  const tweetId = urlMatch ? urlMatch[1] : Date.now().toString();

  const titleEl = document.querySelector('h1') ||
    document.querySelector('[data-testid="tweetText"]');
  const title = titleEl?.textContent?.split('\n')[0]?.trim() || 'Untitled Article';

  const authorNameEl = document.querySelector('[data-testid="User-Name"] span');
  const authorName = authorNameEl?.textContent || 'Unknown';

  const authorHandleEl = document.querySelector(
    '[data-testid="User-Name"] a[href*="/"]'
  );
  const authorHref = authorHandleEl?.getAttribute('href') || '';
  const authorHandle = authorHref.replace('/', '@');

  const bodyEl = document.querySelector('[data-testid="tweetText"]');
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

  const videoPlayers = document.querySelectorAll('[data-testid="videoPlayer"]');
  videoPlayers.forEach((player) => {
    const video = player.querySelector('video');
    if (video?.src && !videos.some((v) => v.url === video.src)) {
      videos.push({ url: video.src, type: 'video/mp4' });
    }
  });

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
