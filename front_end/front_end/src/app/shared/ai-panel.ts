import { Component, inject, input, signal, effect } from '@angular/core';
import { ApiService } from '../api.service';
import { FormsModule } from '@angular/forms';
import { Adapted, Answer, Level } from '../models';

@Component({
  selector: 'app-ai-panel',
  imports: [FormsModule],
  template: `
    <section class="panel ai" aria-labelledby="ai-h">
      <h2 id="ai-h">Le produit expliqué pour vous</h2>
      <fieldset class="seg">
        <legend>Votre niveau</legend>
        <label><input type="radio" name="level" value="debutant" [checked]="level() === 'debutant'" (change)="set('debutant')" /> Je découvre</label>
        <label><input type="radio" name="level" value="expert" [checked]="level() === 'expert'" (change)="set('expert')" /> Je m'y connais</label>
      </fieldset>
      <div aria-live="polite" aria-busy="{{ loading() }}">
        @if (loading()) { <p class="skeleton">✨ Adaptation du contenu à votre niveau…</p> }
        @else if (data(); as d) {
          @if (d.mode === 'ai') { <p class="badge ai">✨ Reformulé par IA · {{ d.model }}</p> }
          <p class="summary">{{ d.summary }}</p>
          <ul>@for (b of d.bullets; track b) { <li>{{ b }}</li> }</ul>
          @if (d.tips?.length) {
            <div class="tips"><h3>Nos conseils</h3><ul>@for (t of d.tips; track t) { <li>{{ t }}</li> }</ul></div>
          }
          @if (d.glossary.length) {
            <details data-extra><summary>Mots-clés expliqués ({{ d.glossary.length }})</summary>
              <dl>@for (g of d.glossary; track g.term) { <dt>{{ g.term }}</dt><dd>{{ g.def }}</dd> }</dl>
            </details>
          }
          @if (d.deepDive.length) {
            <details data-extra><summary>Fiche technique détaillée ({{ d.deepDive.length }} sections)</summary>
              @for (x of d.deepDive; track x.title) { <h3>{{ x.title }}</h3><p class="pre">{{ x.text }}</p> }
            </details>
          }
          @if (d.notice) { <p class="limit"><strong>Limite :</strong> {{ d.notice }}</p> }
          @if (d.mode === 'ai') {
            <form class="ask" (ngSubmit)="ask()" aria-label="Poser une question sur ce produit">
              <label for="q"><strong>Une question sur ce produit ?</strong></label>
              <div class="ask-row">
                <input id="q" name="q" [(ngModel)]="question" maxlength="300" placeholder="Ex : puis-je rouler en hiver avec ce vélo ?" autocomplete="off" />
                <button type="submit" [disabled]="asking() || question.trim().length < 3">{{ asking() ? '…' : 'Demander' }}</button>
              </div>
              <div aria-live="polite">
                @if (answer(); as a) {
                  <p class="answer">{{ a.answer }}</p>
                  @if (!a.grounded) { <p class="hint">Cette information n'est pas dans la fiche : renseignez-vous en magasin.</p> }
                }
                @if (askError()) { <p class="hint">{{ askError() }}</p> }
              </div>
            </form>
          }
        } @else if (failed()) {
          <p role="alert">Contenu adapté indisponible : la fiche officielle reste affichée ci-dessous.</p>
        }
      </div>
    </section>
  `,
})
export class AiPanel {
  id = input.required<string>();
  level = signal<Level>('debutant');
  data = signal<Adapted | null>(null);
  loading = signal(false);
  failed = signal(false);
  question = '';
  asking = signal(false);
  answer = signal<Answer | null>(null);
  askError = signal('');
  private api = inject(ApiService);
  constructor() { effect(() => { this.id(); this.load(); }); }
  set(l: Level) { this.level.set(l); this.load(); }
  ask() {
    this.asking.set(true); this.askError.set(''); this.answer.set(null);
    this.api.ask(this.id(), this.question).subscribe({
      next: (a) => { this.answer.set(a); this.asking.set(false); },
      error: (e) => { this.askError.set(e?.error?.error || 'Réponse indisponible, réessayez.'); this.asking.set(false); },
    });
  }
  private load() {
    this.answer.set(null);
    this.loading.set(true); this.failed.set(false);
    this.api.adapt(this.id(), this.level()).subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: () => { this.loading.set(false); this.failed.set(true); },
    });
  }
}
