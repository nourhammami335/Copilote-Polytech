import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CurrencyPipe } from '@angular/common';
import { ApiService } from '../api.service';
import { ProductSummary } from '../models';

@Component({
  selector: 'app-home',
  imports: [RouterLink, CurrencyPipe],
  template: `
    <section class="hero">
      <h1>Une fiche produit qui <em>change de peau</em></h1>
      <p class="lead">Chaussettes ou vélo gravel : l'interface, le discours et les fonctions s'adaptent à l'article, et à votre niveau.</p>
    </section>
    @if (error()) {
      <p class="notice" role="alert">Impossible de joindre l'API. Lancez le back (<code>npm start</code> dans <code>back_end</code>).</p>
    }
    <ul class="cards" aria-label="Produits">
      @for (p of products(); track p.id) {
        <li class="card" [attr.data-archetype]="p.archetype">
          <img [src]="p.image" alt="" width="320" height="320" loading="lazy" />
          <div class="card-body">
            <span class="tag">{{ p.archetype === 'technical' ? 'Équipement technique' : 'Produit du quotidien' }} · {{ p.sport }}</span>
            <h2><a [routerLink]="['/produit', p.id]">{{ p.name }}</a></h2>
            <p>{{ p.tagline }}</p>
            <p class="meta"><span aria-label="Note {{ p.rating.notation }} sur 5">★ {{ p.rating.notation }}</span> ({{ p.rating.count }} avis) · dès <strong>{{ p.price | currency: 'EUR' : 'symbol' : '1.0-2' : 'fr' }}</strong></p>
          </div>
        </li>
      }
    </ul>
  `,
})
export class Home {
  products = signal<ProductSummary[]>([]);
  error = signal(false);
  constructor() {
    inject(ApiService).list().subscribe({ next: (p) => this.products.set(p), error: () => this.error.set(true) });
  }
}
