import { afterEach, describe, expect, it } from 'vitest';
import { MATN_STYLE_ELEMENT_ID } from '@/core/constants/typography';
import { RtlObserver } from '@/content/rtl-observer';
import { StyleInjector } from '@/content/style-injector';
import { googleKeepProfile } from '@/profiles/sites/google-keep';

describe('StyleInjector', () => {
  afterEach(() => {
    document.getElementById(MATN_STYLE_ELEMENT_ID)?.remove();
  });

  it('injects, updates, and cleanly removes the style tag', () => {
    const injector = new StyleInjector();

    injector.apply('body { color: red; }');
    const styleEl = document.getElementById(MATN_STYLE_ELEMENT_ID);
    expect(styleEl).toBeInstanceOf(HTMLStyleElement);
    expect(styleEl?.textContent).toBe('body { color: red; }');

    injector.apply('body { color: green; }');
    expect(document.querySelectorAll(`#${MATN_STYLE_ELEMENT_ID}`).length).toBe(1);
    expect(styleEl?.textContent).toBe('body { color: green; }');

    injector.remove();
    expect(document.getElementById(MATN_STYLE_ELEMENT_ID)).toBeNull();
  });
});

describe('RtlObserver (Google Keep modal simulation)', () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('applies dir="auto" to existing notes and dynamically opened note modal, then restores on disable', async () => {
    document.body.innerHTML = `
      <div class="IZ65Hb-n0tgWb">
        <div class="IZ65Hb-YPqjbf" dir="ltr">عنوان یادداشت</div>
        <div class="IZ65Hb-vIzZGf-L9AdLc-haAclf">متن یادداشت فارسی</div>
      </div>
      <pre><code class="language-ts">const x = 1;</code></pre>
    `;

    const observer = new RtlObserver();
    observer.enable(googleKeepProfile.rtlSelectors ?? []);

    const title = document.querySelector('.IZ65Hb-YPqjbf')!;
    const body = document.querySelector('.IZ65Hb-vIzZGf-L9AdLc-haAclf')!;
    const code = document.querySelector('code')!;

    expect(title.getAttribute('dir')).toBe('auto');
    expect(body.getAttribute('dir')).toBe('auto');
    expect(code.getAttribute('dir')).toBeNull();

    // Simulate opening a Google Keep note modal dynamically
    const dialog = document.createElement('div');
    dialog.setAttribute('role', 'dialog');
    const editor = document.createElement('div');
    editor.setAttribute('contenteditable', 'true');
    editor.textContent = 'در حال ویرایش یادداشت';
    dialog.appendChild(editor);
    document.body.appendChild(dialog);

    // Wait for MutationObserver + scheduled scan
    await new Promise((resolve) => setTimeout(resolve, 40));

    expect(editor.getAttribute('dir')).toBe('auto');

    // Disabling must restore original dir attributes
    observer.disable();
    expect(title.getAttribute('dir')).toBe('ltr');
    expect(body.hasAttribute('dir')).toBe(false);
    expect(editor.hasAttribute('dir')).toBe(false);
  });
});
