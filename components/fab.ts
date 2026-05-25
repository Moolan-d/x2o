import { XTheme } from '../lib/types';

const FAB_STYLES = `
.xat-fab {
  position: absolute;
  bottom: 62px;
  right: 0;
  margin-right: 20px;
  margin-bottom: 12px;
  z-index: 99999;
  width: 52px;
  height: 52px;
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 9999px;
  cursor: pointer;
  background: #1D9BF0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  outline: none;
}

.xat-fab:hover {
  background: #1A8CD8;
}

.xat-fab:active {
  background: #167ABF;
}

.xat-fab__label {
  font-size: 15px;
  font-weight: 700;
  color: #fff;
  letter-spacing: 0.5px;
  line-height: 1;
  user-select: none;
}

.xat-fab__badge {
  position: absolute;
  top: 6px;
  right: 6px;
  width: 14px;
  height: 14px;
}

.xat-fab.processing {
  pointer-events: none;
  opacity: 0.6;
}

.xat-fab.processing .xat-fab__label {
  display: none;
}

.xat-fab.processing::after {
  content: '';
  width: 20px;
  height: 20px;
  border: 2px solid rgba(255,255,255,0.25);
  border-top-color: #fff;
  border-radius: 50%;
  animation: xat-spin 0.8s linear infinite;
}

@keyframes xat-spin {
  to { transform: rotate(360deg); }
}
`;

function getGrokDrawerContainer(): HTMLElement | null {
  const drawer = document.querySelector('[data-testid="GrokDrawer"]');
  if (!drawer) return null;
  return drawer.closest('.css-175oi2r.r-12vffkv')?.parentElement || drawer.parentElement?.parentElement || null;
}

export function createFAB(
  onClick: () => void,
  _theme: XTheme
): { fab: HTMLButtonElement; destroy: () => void } {
  const style = document.createElement('style');
  style.textContent = FAB_STYLES;
  document.head.appendChild(style);

  const fab = document.createElement('button');
  fab.className = 'xat-fab';
  fab.title = 'X Article Translator';
  fab.innerHTML = `<span class="xat-fab__label">XT</span>`;

  fab.addEventListener('click', () => {
    fab.classList.add('processing');
    onClick();
  });

  const container = getGrokDrawerContainer();
  if (container) {
    container.style.position = 'relative';
    container.insertBefore(fab, container.firstChild);
  } else {
    fab.style.position = 'fixed';
    fab.style.bottom = '80px';
    fab.style.right = '24px';
    document.body.appendChild(fab);
  }

  const destroy = () => {
    fab.remove();
    style.remove();
  };

  return { fab, destroy };
}

export function resetFAB(fab: HTMLButtonElement): void {
  fab.classList.remove('processing');
  fab.style.background = '';
  fab.innerHTML = `<span class="xat-fab__label">XT</span>`;
}

export function showFABSuccess(fab: HTMLButtonElement): void {
  fab.classList.remove('processing');
  fab.innerHTML = `<span class="xat-fab__label">XT</span><svg class="xat-fab__badge" viewBox="0 0 16 16" fill="none" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 8.5 6.5 11.5 12.5 4.5"/></svg>`;
  fab.style.background = '#00BA7C';
  setTimeout(() => resetFAB(fab), 2000);
}

export function showFABError(fab: HTMLButtonElement): void {
  fab.classList.remove('processing');
  fab.innerHTML = `<span class="xat-fab__label">XT</span><svg class="xat-fab__badge" viewBox="0 0 16 16" fill="none" stroke="white" stroke-width="2" stroke-linecap="round"><path d="M5 5 11 11M11 5 5 11"/></svg>`;
  fab.style.background = '#F4212E';
  setTimeout(() => resetFAB(fab), 2000);
}
