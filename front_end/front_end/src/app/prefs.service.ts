import { Injectable, PLATFORM_ID, effect, inject, signal } from '@angular/core';
import { DOCUMENT, isPlatformBrowser } from '@angular/common';

/** Préférences d'accessibilité (persistées) + synthèse vocale du navigateur (gratuite, locale). */
@Injectable({ providedIn: 'root' })
export class PrefsService {
  private doc = inject(DOCUMENT);
  private browser = isPlatformBrowser(inject(PLATFORM_ID));
  readonly calm = signal(this.load('calm', false));        // lecture épurée / anti-surcharge cognitive
  readonly contrast = signal(this.load('contrast', false));
  readonly fontScale = signal(this.load('font', 1));
  readonly easyFont = signal(this.load('easyFont', false)); // police très lisible, interlignage large
  readonly speaking = signal(false);
  readonly canSpeak = this.browser && 'speechSynthesis' in window;

  constructor() {
    effect(() => {
      const el = this.doc.documentElement;
      el.classList.toggle('calm', this.calm());
      el.classList.toggle('contrast', this.contrast());
      el.classList.toggle('easy-font', this.easyFont());
      el.style.setProperty('--font-scale', String(this.fontScale()));
      if (this.browser) {
        localStorage.setItem('prefs', JSON.stringify({ calm: this.calm(), contrast: this.contrast(), font: this.fontScale(), easyFont: this.easyFont() }));
      }
    });
  }
  private load<T>(k: string, d: T): T {
    if (!this.browser) return d;
    try { return (JSON.parse(localStorage.getItem('prefs') || '{}')[k] ?? d) as T; } catch { return d; }
  }
  bump(delta: number) { this.fontScale.update((v) => Math.min(1.5, Math.max(0.85, Math.round((v + delta) * 100) / 100))); }

  speak(text: string) {
    if (!this.canSpeak) return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = 'fr-FR';
    u.onend = u.onerror = () => this.speaking.set(false);
    this.speaking.set(true);
    speechSynthesis.speak(u);
  }
  stop() { if (this.canSpeak) speechSynthesis.cancel(); this.speaking.set(false); }
}
