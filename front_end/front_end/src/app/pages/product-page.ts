import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { ApiService } from '../api.service';
import { PrefsService } from '../prefs.service';
import { Product } from '../models';
import { AiPanel } from '../shared/ai-panel';
import { Reviews } from '../shared/reviews';
import { SizeGuide } from '../shared/size-guide';
import { SecondLife } from '../shared/second-life';
import { Accessories } from '../shared/accessories';

@Component({
  selector: 'app-product-page',
  imports: [RouterLink, CurrencyPipe, DecimalPipe, AiPanel, Reviews, SizeGuide, SecondLife, Accessories],
  templateUrl: './product-page.html',
})
export class ProductPage {
  id = input.required<string>();
  private api = inject(ApiService);
  prefs = inject(PrefsService);
  p = signal<Product | null>(null);
  error = signal(false);
  vIdx = signal(0);
  imgIdx = signal(0);
  size = signal<string | null>(null);
  tab = signal(0);
  sit = signal(0);
  tabs = ['Géométrie & taille', 'Composants', 'Atelier & dispo', 'Sur le terrain'];

  v = computed(() => this.p()?.variants[this.vIdx()] ?? null);
  speech = computed(() => {
    const p = this.p(); if (!p) return '';
    return `${p.name}. ${p.tagline} ` + p.benefits.map((b) => `${b.label} : ${b.value}.`).join(' ') + ` Garantie : ${p.guarantee}`;
  });

  constructor() {
    effect(() => {
      this.error.set(false); this.p.set(null); this.prefs.stop();
      this.api.product(this.id()).subscribe({
        next: (p) => { this.p.set(p); this.vIdx.set(Math.max(0, p.variants.findIndex((x) => x.sizes.some((s) => s.available)))); },
        error: () => this.error.set(true),
      });
    });
  }
  pickVariant(i: number) { this.vIdx.set(i); this.imgIdx.set(0); this.size.set(null); }
  stockOf(label: string) { return this.v()?.sizes.find((s) => s.label === label); }
  onTabKey(e: KeyboardEvent) {
    const n = this.tabs.length;
    if (e.key === 'ArrowRight') this.tab.update((t) => (t + 1) % n);
    else if (e.key === 'ArrowLeft') this.tab.update((t) => (t + n - 1) % n);
    else return;
    e.preventDefault();
    queueMicrotask(() => (document.getElementById('tab-' + this.tab()) as HTMLElement | null)?.focus());
  }
  toggleSpeech() { this.prefs.speaking() ? this.prefs.stop() : this.prefs.speak(this.speech()); }
  bars(n: number) { return Array.from({ length: 5 }, (_, i) => i < n); }
}
