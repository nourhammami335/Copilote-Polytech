import { Component, inject, input, signal, effect } from '@angular/core';
import { ApiService } from '../api.service';
import { Level, Review } from '../models';

@Component({
  selector: 'app-reviews',
  template: `
    <section class="panel" aria-labelledby="rev-h">
      <h2 id="rev-h">Avis clients triés pour vous</h2>
      <fieldset class="seg">
        <legend>Trier selon mon profil</legend>
        <label><input type="radio" name="prof" [checked]="profile() === 'debutant'" (change)="set('debutant')" /> Débutant</label>
        <label><input type="radio" name="prof" [checked]="profile() === 'expert'" (change)="set('expert')" /> Expert</label>
        <label><input type="radio" name="prof" [checked]="profile() === 'brut'" (change)="raw()" /> Ordre d'origine</label>
      </fieldset>
      <p class="badge" [class.ai]="mode() === 'ai'">{{ info() }}</p>
      <ol class="reviews" aria-live="polite">
        @for (r of list(); track r.id) {
          <li [class.dim]="r.flag">
            <p><strong>{{ r.author }}</strong> · <span aria-label="Note {{ r.rating }} sur 5">{{ '★'.repeat(r.rating) }}</span>
              @if (r.verified) { <span class="chip">Achat vérifié</span> }
              @if (r.flag === 'spam') { <span class="chip warn">Spam probable – relégué</span> }
              @if (r.flag === 'offtopic') { <span class="chip warn">Peu utile</span> }</p>
            <p>{{ r.text }}</p>
            @if (r.reasons?.length) { <p class="why">Pourquoi ici : {{ r.reasons!.join(' · ') }}</p> }
          </li>
        }
      </ol>
      <p class="limit">Avis de démonstration (jeu de données fictif pour le défi).</p>
    </section>
  `,
})
export class Reviews {
  id = input.required<string>();
  original = input.required<Review[]>();
  profile = signal<Level | 'brut'>('brut');
  list = signal<Review[]>([]);
  mode = signal<'ai' | 'fallback'>('fallback');
  info = signal('Ordre d’origine, aucun tri appliqué.');
  private api = inject(ApiService);
  constructor() { effect(() => { this.list.set(this.original()); }); }
  raw() { this.profile.set('brut'); this.list.set(this.original()); this.info.set('Ordre d’origine, aucun tri appliqué.'); }
  set(p: Level) {
    this.profile.set(p);
    this.api.sortReviews(this.id(), p).subscribe({
      next: (r) => { this.list.set(r.reviews); this.mode.set(r.mode);
        this.info.set(r.mode === 'ai' ? `Trié par IA (${r.model}) – raisons affichées` : 'Trié par règles locales (sans IA) – raisons affichées'); },
      error: () => { this.raw(); this.info.set('Tri indisponible : ordre d’origine affiché.'); },
    });
  }
}
