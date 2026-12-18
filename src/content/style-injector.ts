import { MATN_STYLE_ELEMENT_ID } from '@/core/constants/typography';

export class StyleInjector {
  private styleEl: HTMLStyleElement | null = null;

  apply(cssText: string): void {
    if (!this.styleEl || !this.styleEl.isConnected) {
      const existing = document.getElementById(MATN_STYLE_ELEMENT_ID);
      if (existing instanceof HTMLStyleElement) {
        this.styleEl = existing;
      } else {
        this.styleEl = document.createElement('style');
        this.styleEl.id = MATN_STYLE_ELEMENT_ID;
        this.styleEl.setAttribute('data-source', 'matn-extension');
        const mountPoint = document.head ?? document.documentElement;
        if (mountPoint) {
          mountPoint.appendChild(this.styleEl);
        }
      }
    }

    if (this.styleEl.textContent !== cssText) {
      this.styleEl.textContent = cssText;
    }
  }

  ensureAttached(): void {
    if (!this.styleEl) return;
    if (document.head && this.styleEl.parentElement !== document.head) {
      document.head.appendChild(this.styleEl);
    }
  }

  remove(): void {
    if (this.styleEl && this.styleEl.parentNode) {
      this.styleEl.parentNode.removeChild(this.styleEl);
    }
    const leftover = document.getElementById(MATN_STYLE_ELEMENT_ID);
    if (leftover && leftover.parentNode) {
      leftover.parentNode.removeChild(leftover);
    }
    this.styleEl = null;
  }
}
