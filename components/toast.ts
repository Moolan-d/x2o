export function showToast(message: string, type: 'success' | 'error' | 'info' = 'info') {
  const toast = document.createElement('div');
  toast.style.cssText = `
    position: fixed;
    bottom: 84px;
    right: 24px;
    z-index: 99999;
    background: var(--bg-base, #0a0a0f);
    border: 1px solid ${type === 'success' ? '#22C55E' : type === 'error' ? '#EF4444' : 'rgba(255,255,255,0.08)'};
    border-radius: 12px;
    padding: 10px 16px;
    font-size: 12px;
    color: var(--foreground, #EDEDEF);
    font-family: 'Inter', -apple-system, sans-serif;
    backdrop-filter: blur(10px);
    box-shadow: 0 4px 24px rgba(0,0,0,0.3);
    animation: xat-toast-in 300ms ease-out;
  `;
  toast.textContent = message;
  document.body.appendChild(toast);

  setTimeout(() => {
    toast.style.animation = 'xat-toast-out 200ms ease-in forwards';
    setTimeout(() => toast.remove(), 200);
  }, 3000);
}
