export interface Settings {
  // LLM
  llmProvider: 'claude' | 'openai' | 'custom';
  llmModel: string;
  llmApiKey: string;
  llmBaseUrl?: string; // for custom providers

  // Translation
  sourceLanguage: string; // ISO 639-1
  targetLanguage: string;

  // Obsidian
  obsidianApiUrl: string;
  obsidianApiToken: string;
  obsidianSavePath: string;
  obsidianImagePath: string;

  // UI
  theme: 'auto' | 'light' | 'default' | 'dim' | 'lights-out';
}

export const DEFAULT_SETTINGS: Settings = {
  llmProvider: 'claude',
  llmModel: 'claude-sonnet-4-6',
  llmApiKey: '',
  sourceLanguage: 'en',
  targetLanguage: 'zh-CN',
  obsidianApiUrl: 'http://localhost:27123',
  obsidianApiToken: '',
  obsidianSavePath: '/X-Articles/',
  obsidianImagePath: '/X-Articles/assets/',
  theme: 'auto',
};

export interface ScrapedArticle {
  tweetId: string;
  title: string;
  author: string;
  authorHandle: string;
  url: string;
  bodyHtml: string;
  images: ImageInfo[];
  videos: VideoInfo[];
  scrapedAt: string;
}

export interface ImageInfo {
  url: string;
  alt: string;
  index: number;
}

export interface VideoInfo {
  url: string;
  type: string;
}

export interface TranslationRequest {
  article: ScrapedArticle;
  markdown: string;
  sourceLanguage: string;
  targetLanguage: string;
}

export interface TranslationResult {
  translatedMarkdown: string;
  provider: string;
  model: string;
}

export interface PipelineResult {
  success: boolean;
  notePath?: string;
  error?: string;
}

export interface HistoryEntry {
  id: string;
  title: string;
  url: string;
  status: 'success' | 'error' | 'in-progress';
  notePath?: string;
  error?: string;
  timestamp: string;
}

export type XTheme = 'light' | 'default' | 'dim' | 'lights-out';
