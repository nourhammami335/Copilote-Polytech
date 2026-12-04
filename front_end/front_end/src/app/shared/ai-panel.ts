import { Component, inject, input, signal, effect } from '@angular/core';
import { ApiService } from '../api.service';
import { Adapted, Level } from '../models';

@Component({
  selector: 'app-ai-panel',
  template: `
    <section class="panel ai" aria-labelledby="ai-h">
      <h2 id="ai-h">Le produit expliqué pour vous</h2>
      <fieldset class="seg">
        <legend>Votre niveau</legend>
        <label><input type="radio" name="level" value="debutant" [checked]="level() === 'debutant'" (change)="set('debutant')" /> Je découvre</label>
        <label><input type="radio" name="level" value="expert" [checked]="level() === 'expert'" (change)="set('expert')" /> Je m'y connais</label>
      </fieldset>
      <div aria-live="polite" aria-busy="{{ loading() }}">
        @if (loading()) { <p>Adaptation du contenu…</p> }
        @else if (data(); as d) {
          <p class="badge" [class.ai]="d.mode === 'ai'">
            {{ d.mode === 'ai' ? 'Reformulé par IA (' + d.model + ')' : 'Version sans IA (règles locales)' }}
          </p>
          <p class="summary">{{ d.summary }}</p>
          <ul>@for (b of d.bullets; track b) { <li>{{ b }}</li> }</ul>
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
          <p class="limit"><strong>Limite :</strong> {{ d.notice }}</p>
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
  private api = inject(ApiService);
  constructor() { effect(() => { this.id(); this.load(); }); }
  set(l: Level) { this.level.set(l); this.load(); }
  private load() {
    this.loading.set(true); this.failed.set(false);
    this.api.adapt(this.id(), this.level()).subscribe({
      next: (d) => { this.data.set(d); this.loading.set(false); },
      error: () => { this.loading.set(false); this.failed.set(true); },
    });
  }
}
