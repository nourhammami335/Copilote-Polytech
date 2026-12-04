import { Component, inject, input, signal, effect } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../api.service';
import { Level, Review } from '../models';

@Component({
  selector: 'app-reviews',
  imports: [FormsModule],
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
              @if (r.user) { <span class="chip">Avis d’un utilisateur</span> }
              @if (r.flag === 'spam') { <span class="chip warn">Spam probable – relégué</span> }
              @if (r.flag === 'offtopic') { <span class="chip warn">Peu utile</span> }</p>
            <p>{{ r.text }}</p>
            @if (r.reasons?.length) { <p class="why">Pourquoi ici : {{ r.reasons!.join(' · ') }}</p> }
          </li>
        }
      </ol>
      <form class="panel" (ngSubmit)="submit()" aria-labelledby="new-h" #f="ngForm">
        <h3 id="new-h">Donnez votre avis</h3>
        <p><label>Votre prénom <input name="author" [(ngModel)]="author" maxlength="40" autocomplete="given-name" /></label></p>
        <fieldset class="seg">
          <legend>Votre note</legend>
          @for (n of [1,2,3,4,5]; track n) {
            <label><input type="radio" name="rating" [value]="n" [(ngModel)]="rating" /> {{ n }} ★</label>
          }
        </fieldset>
        <p><label>Votre avis (15 caractères minimum)<br />
          <textarea name="text" [(ngModel)]="text" rows="4" maxlength="1000" required style="width:100%"></textarea></label></p>
        <input name="website" [(ngModel)]="website" tabindex="-1" autocomplete="off" aria-hidden="true" style="position:absolute;left:-9999px" />
        <button type="submit" [disabled]="sending()">Publier mon avis</button>
        <p role="status" aria-live="polite" [class.warn]="isError()">{{ msg() }}</p>
      </form>
      <p class="limit">Les avis marqués « Achat vérifié » sont des avis de démonstration ; les vôtres sont publiés immédiatement et triés comme les autres.</p>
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
  all = signal<Review[]>([]);
  author = ''; rating = 5; text = ''; website = '';
  sending = signal(false); msg = signal(''); isError = signal(false);
  private api = inject(ApiService);
  constructor() { effect(() => { this.all.set(this.original()); this.list.set(this.original()); }); }
  submit() {
    this.sending.set(true); this.msg.set(''); this.isError.set(false);
    this.api.addReview(this.id(), { author: this.author, rating: this.rating, text: this.text, website: this.website }).subscribe({
      next: (r) => {
        this.sending.set(false); this.text = ''; this.msg.set('Merci ! Votre avis est publié.');
        if (!r?.id) return;
        this.all.update((l) => [r, ...l]);
        this.profile() === 'brut' ? this.list.set(this.all()) : this.set(this.profile() as Level);
      },
      error: (e) => { this.sending.set(false); this.isError.set(true); this.msg.set(e?.error?.error || 'Envoi impossible, réessayez.'); },
    });
  }
  raw() { this.profile.set('brut'); this.list.set(this.all()); this.info.set('Ordre d’origine, aucun tri appliqué.'); }
  set(p: Level) {
    this.profile.set(p);
    this.api.sortReviews(this.id(), p).subscribe({
      next: (r) => { this.list.set(r.reviews); this.mode.set(r.mode);
        this.info.set(r.mode === 'ai' ? `Trié par IA (${r.model}) – raisons affichées` : 'Trié par règles locales (sans IA) – raisons affichées'); },
      error: () => { this.raw(); this.info.set('Tri indisponible : ordre d’origine affiché.'); },
    });
  }
}
