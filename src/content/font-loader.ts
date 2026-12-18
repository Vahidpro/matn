import {
  MATN_ACTIVE_FONT_FAMILY,
  PERSIAN_ARABIC_UNICODE_RANGE,
} from '@/core/constants/typography';
import type { FontMode, FontReference, RuntimeResponse } from '@/core/types';

function decodeBase64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const buffer = new ArrayBuffer(binary.length);
  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export class CustomFontLoader {
  private loadedKey: string | null = null;
  private activeFaces: FontFace[] = [];

  async ensureLoaded(font: FontReference, mode: FontMode): Promise<boolean> {
    if (font.source !== 'custom') {
      this.clear();
      return false;
    }

    const key = `${font.id}:${mode}`;
    if (this.loadedKey === key && this.activeFaces.length > 0) {
      return true;
    }

    this.clear();

    try {
      const response = (await chrome.runtime.sendMessage({
        type: 'GET_CUSTOM_FONT_BINARY',
        fontId: font.id,
      })) as RuntimeResponse<string>;

      if (!response || !response.ok || !response.data) {
        console.warn('[Matn] Failed to fetch custom font binary:', response);
        return false;
      }

      const bytes = decodeBase64ToBytes(response.data);
      const descriptors: FontFaceDescriptors = {
        weight: '100 900',
        style: 'normal',
        display: 'swap',
      };
      if (mode === 'smart') {
        descriptors.unicodeRange = PERSIAN_ARABIC_UNICODE_RANGE;
      }

      const face = new FontFace(MATN_ACTIVE_FONT_FAMILY, bytes, descriptors);
      await face.load();
      document.fonts.add(face);
      this.activeFaces = [face];
      this.loadedKey = key;
      return true;
    } catch (error) {
      console.warn('[Matn] Error loading custom font via FontFace API:', error);
      return false;
    }
  }

  clear(): void {
    for (const face of this.activeFaces) {
      try {
        document.fonts.delete(face);
      } catch {
        // Ignore if already removed
      }
    }
    this.activeFaces = [];
    this.loadedKey = null;
  }
}
