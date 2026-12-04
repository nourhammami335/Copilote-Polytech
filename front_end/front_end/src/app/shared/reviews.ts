import { Component, inject, input, signal, effect, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../api.service';
import { Level, Review, SortedReviews } from '../models';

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
      @if (mode() === 'ai' && profile() !== 'brut') { <p class="badge ai">{{ info() }}</p> }
      @if (insight(); as i) {
        <div class="insight" aria-label="Synthèse des avis par l'IA">
          <p><strong>✨ Ce que disent les clients</strong><br />{{ i.verdict }}</p>
          <div class="pc">
            @if (i.pros.length) { <ul class="pros" aria-label="Points forts">@for (x of i.pros; track x) { <li>{{ x }}</li> }</ul> }
            @if (i.cons.length) { <ul class="cons" aria-label="Réserves">@for (x of i.cons; track x) { <li>{{ x }}</li> }</ul> }
          </div>
        </div>
      }
      <ol class="reviews" aria-live="polite">
        @for (r of list(); track r.id) {
          <li [class.dim]="r.flag" [class.fresh]="r.id === lastId()">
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
      <form class="rform" (ngSubmit)="submit()" novalidate aria-labelledby="new-h">
        <h3 id="new-h">Donnez votre avis</h3>
        <p class="hint">Partagez votre expérience : elle aidera les autres sportifs. Les champs marqués d'une étoile (*) sont obligatoires.</p>

        <div class="field">
          <label for="r-author">Prénom ou pseudo</label>
          <input id="r-author" name="author" [(ngModel)]="author" maxlength="40" autocomplete="given-name" placeholder="Ex : Camille" />
        </div>

        <fieldset class="field stars" [attr.aria-describedby]="ratingError() ? 'r-rating-err' : null">
          <legend>Votre note *</legend>
          <div class="star-row" role="radiogroup" aria-label="Note de 1 à 5 étoiles">
            @for (n of [1,2,3,4,5]; track n) {
              <input type="radio" name="rating" [id]="'star-' + n" [value]="n" [(ngModel)]="rating" class="sr-only" />
              <label [for]="'star-' + n" [class.on]="n <= (hover() || rating)" (mouseenter)="hover.set(n)" (mouseleave)="hover.set(0)">
                <span aria-hidden="true">★</span><span class="sr-only">{{ n }} étoile{{ n > 1 ? 's' : '' }}</span>
              </label>
            }
            <span class="star-label" aria-live="polite">{{ labels[(hover() || rating)] }}</span>
          </div>
          @if (ratingError(); as e) { <p class="err" id="r-rating-err">{{ e }}</p> }
        </fieldset>

        <div class="field">
          <label for="r-text">Votre avis *</label>
          <textarea id="r-text" name="text" [(ngModel)]="text" rows="5" maxlength="1000" placeholder="Qu'avez-vous aimé ? Dans quelles conditions l'avez-vous utilisé ?"
            [attr.aria-invalid]="textError() ? 'true' : null" [attr.aria-describedby]="'r-count' + (textError() ? ' r-text-err' : '')"></textarea>
          <div class="count-row">
            <span id="r-count" class="hint" [class.ok]="text.trim().length >= 15">{{ text.trim().length }}/1000 · 15 caractères minimum</span>
          </div>
          @if (textError(); as e) { <p class="err" id="r-text-err">{{ e }}</p> }
        </div>

        <input name="website" [(ngModel)]="website" tabindex="-1" autocomplete="off" aria-hidden="true" class="trap" />

        <div class="actions">
          <button type="submit" [disabled]="sending()">{{ sending() ? 'Publication…' : 'Publier mon avis' }}</button>
          <span class="hint">Votre avis est publié immédiatement, sous le nom indiqué.</span>
        </div>
        @if (msg()) { <p role="status" aria-live="polite" class="form-msg" [class.err-box]="isError()" [class.ok-box]="!isError()">{{ msg() }}</p> }
      </form>
      <p class="limit">Les avis « Achat vérifié » sont des avis de démonstration ; les vôtres portent la mention « Avis d’un utilisateur ».</p>
    </section>
  `,
})
export class Reviews implements OnInit {
  id = input.required<string>();
  original = input.required<Review[]>();
  profile = signal<Level | 'brut'>('debutant');
  insight = signal<SortedReviews['insight']>(null);
  list = signal<Review[]>([]);
  mode = signal<'ai' | 'fallback'>('fallback');
  info = signal('');
  all = signal<Review[]>([]);
  author = ''; rating = 0; text = ''; website = '';
  labels = ['Choisissez une note', 'Décevant', 'Moyen', 'Bien', 'Très bien', 'Excellent'];
  hover = signal(0); submitted = signal(false); lastId = signal('');
  sending = signal(false); msg = signal(''); isError = signal(false);
  ratingError = () => (this.submitted() && !this.rating ? 'Choisissez une note de 1 à 5 étoiles.' : '');
  textError = () => {
    if (!this.submitted()) return '';
    const t = this.text.trim();
    if (t.length < 15) return `Votre avis est trop court (${t.length}/15 caractères minimum).`;
    if (/https?:\/\/|www\./i.test(t)) return 'Les liens ne sont pas autorisés dans un avis.';
    return '';
  };
  private api = inject(ApiService);
  constructor() { effect(() => { this.all.set(this.original()); this.list.set(this.original()); }); }
  ngOnInit() { this.set('debutant'); }
  submit() {
    if (this.sending()) return;
    this.submitted.set(true); this.msg.set(''); this.isError.set(false);
    if (this.ratingError() || this.textError()) {
      this.isError.set(true); this.msg.set('Merci de corriger les champs signalés.');
      setTimeout(() => (document.querySelector('.rform [aria-invalid="true"], .rform .stars') as HTMLElement | null)?.focus?.());
      return;
    }
    this.sending.set(true);
    this.api.addReview(this.id(), { author: this.author, rating: this.rating, text: this.text, website: this.website }).subscribe({
      next: (r) => {
        this.sending.set(false); this.text = ''; this.rating = 0; this.submitted.set(false);
        this.msg.set('Merci ! Votre avis a bien été publié.');
        if (!r?.id) return;
        this.lastId.set(r.id);
        this.all.update((l) => [r, ...l]);
        this.profile() === 'brut' ? this.list.set(this.all()) : this.set(this.profile() as Level);
      },
      error: (e) => { this.sending.set(false); this.isError.set(true);
        this.msg.set(e?.error?.error || (e?.status === 0 ? 'Connexion impossible : vérifiez que le serveur est lancé.' : 'Envoi impossible, réessayez dans un instant.')); },
    });
  }
  raw() { this.profile.set('brut'); this.insight.set(null); this.list.set(this.all()); this.info.set(''); }
  set(p: Level) {
    this.profile.set(p);
    this.api.sortReviews(this.id(), p).subscribe({
      next: (r) => { this.list.set(r.reviews); this.mode.set(r.mode); this.insight.set(r.insight ?? null);
        this.info.set(r.mode === 'ai' ? `✨ Trié par IA · ${r.model}` : ''); },
      error: () => { this.list.set(this.all()); this.insight.set(null); this.mode.set('fallback'); this.info.set(''); },
    });
  }
}
