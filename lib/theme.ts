import { XTheme } from './types';

export function detectXTheme(): XTheme {
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    const content = meta.getAttribute('content')?.toLowerCase() || '';
    if (content.includes('light')) return 'light';
  }

  const bgColor = getComputedStyle(document.body).backgroundColor;
  if (bgColor) {
    const match = bgColor.match(/rgb\((\d+),\s*(\d+),\s*(\d+)\)/);
    if (match) {
      const [, r, g, b] = match.map(Number);
      const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
      if (luminance > 0.5) return 'light';
    }
  }

  const bodyBg = getComputedStyle(document.body).backgroundColor;
  if (bodyBg.includes('21, 32, 42')) return 'default';
  if (bodyBg.includes('22, 28, 34')) return 'dim';

  return 'lights-out';
}

export function applyTheme(theme: XTheme, root: HTMLElement): void {
  root.setAttribute('data-x-theme', theme);
}

export function watchThemeChanges(callback: (theme: XTheme) => void): MutationObserver {
  const observer = new MutationObserver(() => {
    callback(detectXTheme());
  });

  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    observer.observe(meta, { attributes: true, attributeFilter: ['content'] });
  }

  observer.observe(document.body, {
    attributes: true,
    attributeFilter: ['style', 'class'],
  });

  return observer;
}
