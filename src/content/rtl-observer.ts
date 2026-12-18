export class RtlObserver {
  private observer: MutationObserver | null = null;
  private selectors: string[] = [];
  private selectorQuery = '';
  private originalDirs = new Map<Element, string | null>();
  private scheduled = false;
  private active = false;

  enable(selectors: readonly string[]): void {
    const clean = selectors.map((s) => s.trim()).filter(Boolean);
    if (clean.length === 0) {
      this.disable();
      return;
    }

    this.selectors = clean;
    this.selectorQuery = clean.join(', ');
    this.active = true;

    this.applyToRoot(document);

    if (this.observer) {
      this.observer.disconnect();
    }

    const target = document.documentElement ?? document.body;
    if (!target || typeof MutationObserver === 'undefined') return;

    this.observer = new MutationObserver((mutations) => {
      if (!this.active) return;
      let shouldScan = false;
      for (const mutation of mutations) {
        if (mutation.addedNodes.length > 0) {
          shouldScan = true;
          break;
        }
      }
      if (!shouldScan) return;
      this.scheduleScan();
    });

    this.observer.observe(target, {
      childList: true,
      subtree: true,
    });
  }

  disable(): void {
    this.active = false;
    this.scheduled = false;
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }

    for (const [el, prevDir] of this.originalDirs.entries()) {
      try {
        if (prevDir === null) {
          el.removeAttribute('dir');
        } else {
          el.setAttribute('dir', prevDir);
        }
      } catch {
        // Ignore detached elements
      }
    }
    this.originalDirs.clear();
    this.selectors = [];
    this.selectorQuery = '';
  }

  isActive(): boolean {
    return this.active;
  }

  private scheduleScan(): void {
    if (this.scheduled) return;
    this.scheduled = true;
    const run = () => {
      this.scheduled = false;
      if (!this.active) return;
      this.applyToRoot(document);
    };

    if (typeof requestAnimationFrame === 'function') {
      requestAnimationFrame(run);
    } else {
      setTimeout(run, 16);
    }
  }

  private applyToRoot(root: ParentNode): void {
    if (!this.selectorQuery) return;
    let elements: NodeListOf<Element>;
    try {
      elements = root.querySelectorAll(this.selectorQuery);
    } catch {
      // Fallback per-selector if any selector is invalid in a given browser version
      for (const sel of this.selectors) {
        try {
          root.querySelectorAll(sel).forEach((el) => this.applyToElement(el));
        } catch {
          // Skip invalid selector
        }
      }
      return;
    }

    elements.forEach((el) => this.applyToElement(el));
  }

  private applyToElement(el: Element): void {
    if (this.originalDirs.has(el)) {
      if (el.getAttribute('dir') !== 'auto') {
        el.setAttribute('dir', 'auto');
      }
      return;
    }

    const previous = el.hasAttribute('dir') ? el.getAttribute('dir') : null;
    // Do not override explicit dir="ltr" on code blocks or icon elements
    if (el.tagName === 'CODE' || el.tagName === 'PRE' || el.closest('pre, code')) {
      return;
    }
    this.originalDirs.set(el, previous);
    el.setAttribute('dir', 'auto');
  }
}
