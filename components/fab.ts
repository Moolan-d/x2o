import { XTheme } from '../lib/types';

const FAB_STYLES = `
.xat-fab {
  position: fixed;
  bottom: 24px;
  right: 24px;
  z-index: 99999;
  width: 52px;
  height: 52px;
  border: none;
  border-radius: 16px;
  cursor: pointer;
  background: linear-gradient(135deg, #5E6AD2, #8B5CF6);
  box-shadow: 0 4px 24px rgba(94, 106, 210, 0.4), 0 0 40px rgba(94, 106, 210, 0.15);
  display: flex;
  align-items: center;
  justify-content: center;
  transition: transform 200ms ease-out, box-shadow 200ms ease-out;
  overflow: hidden;
  padding: 0;
}

.xat-fab::before {
  content: '';
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 50%;
  background: linear-gradient(180deg, rgba(255,255,255,0.15), transparent);
  border-radius: 16px 16px 0 0;
  pointer-events: none;
}

.xat-fab:hover {
  transform: scale(1.08);
  box-shadow: 0 4px 32px rgba(94, 106, 210, 0.6), 0 0 60px rgba(94, 106, 210, 0.2);
}

.xat-fab:active {
  transform: scale(0.95);
  box-shadow: 0 2px 12px rgba(94, 106, 210, 0.3);
  transition: transform 100ms ease-in;
}

.xat-fab svg {
  width: 22px;
  height: 22px;
  stroke: white;
  stroke-width: 2.5;
  stroke-linecap: round;
  stroke-linejoin: round;
  fill: none;
  position: relative;
  z-index: 1;
}

.xat-fab-tooltip {
  position: fixed;
  bottom: 84px;
  right: 24px;
  z-index: 99999;
  background: var(--bg-base, #0a0a0f);
  border: 1px solid var(--border, rgba(255,255,255,0.08));
  border-radius: 8px;
  padding: 6px 10px;
  font-size: 10px;
  color: var(--accent-light, #8B93E8);
  font-family: 'Inter', -apple-system, sans-serif;
  backdrop-filter: blur(10px);
  opacity: 0;
  transform: translateY(4px);
  transition: opacity 200ms ease-out, transform 200ms ease-out;
  pointer-events: none;
  white-space: nowrap;
}

.xat-fab-tooltip.visible {
  opacity: 1;
  transform: translateY(0);
}

.xat-fab.processing {
  pointer-events: none;
  opacity: 0.7;
}

.xat-fab.processing svg {
  animation: xat-spin 1s linear infinite;
}

@keyframes xat-spin {
  from { transform: rotate(0deg); }
  to { transform: rotate(360deg); }
}
`;

export function createFAB(
  onClick: () => void,
  theme: XTheme
): { fab: HTMLButtonElement; tooltip: HTMLDivElement; destroy: () => void } {
  const style = document.createElement('style');
  style.textContent = FAB_STYLES;
  document.head.appendChild(style);

  document.documentElement.setAttribute('data-x-theme', theme);

  const fab = document.createElement('button');
  fab.className = 'xat-fab';
  fab.title = 'X Article Translator';
  fab.innerHTML = `<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;

  const tooltip = document.createElement('div');
  tooltip.className = 'xat-fab-tooltip';
  tooltip.textContent = 'X Article detected';

  fab.addEventListener('mouseenter', () => tooltip.classList.add('visible'));
  fab.addEventListener('mouseleave', () => tooltip.classList.remove('visible'));

  fab.addEventListener('click', () => {
    fab.classList.add('processing');
    fab.innerHTML = `<svg viewBox="0 0 24 24"><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>`;
    onClick();
  });

  document.body.appendChild(tooltip);
  document.body.appendChild(fab);

  const destroy = () => {
    fab.remove();
    tooltip.remove();
    style.remove();
  };

  return { fab, tooltip, destroy };
}

export function resetFAB(fab: HTMLButtonElement): void {
  fab.classList.remove('processing');
  fab.innerHTML = `<svg viewBox="0 0 24 24"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>`;
}

export function showFABSuccess(fab: HTMLButtonElement): void {
  fab.classList.remove('processing');
  fab.innerHTML = `<svg viewBox="0 0 24 24"><path d="M20 6 9 17l-5-5"/></svg>`;
  fab.style.background = 'linear-gradient(135deg, #22C55E, #16A34A)';
  setTimeout(() => {
    resetFAB(fab);
    fab.style.background = '';
  }, 2000);
}

export function showFABError(fab: HTMLButtonElement): void {
  fab.classList.remove('processing');
  fab.innerHTML = `<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>`;
  fab.style.background = 'linear-gradient(135deg, #EF4444, #DC2626)';
  setTimeout(() => {
    resetFAB(fab);
    fab.style.background = '';
  }, 2000);
}
