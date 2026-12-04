import { Component, computed, input, signal } from '@angular/core';
import { Product } from '../models';

@Component({
  selector: 'app-size-guide',
  template: `
    <section class="panel" aria-labelledby="sz-h">
      <h2 id="sz-h">Guide des tailles intelligent</h2>
      <label for="sz-in">{{ g().type === 'height' ? 'Votre taille (cm)' : 'Votre pointure' }}</label>
      <input id="sz-in" type="number" inputmode="numeric" [min]="g().type === 'height' ? 140 : 30" [max]="g().type === 'height' ? 215 : 50"
             (input)="v.set(+$any($event.target).value)" aria-describedby="sz-res" />
      <p id="sz-res" aria-live="polite" class="result">
        @if (!v()) { Saisissez une valeur pour obtenir la taille conseillée. }
        @else if (match(); as m) {
          Taille conseillée : <strong>{{ m.size }}</strong>
          @if (g().type === 'height' && edge()) { <br />Vous êtes entre deux tailles : Decathlon conseille la plus petite pour plus de maniabilité sur chemin. }
          @if (m.weight) { <br />Poids du vélo dans cette taille : {{ m.weight }} kg · tige de selle {{ m.seatpost }}. }
        } @else { Valeur hors du guide : essayez en magasin ou demandez conseil à l'atelier. }
      </p>
      <table>
        <caption class="sr-only">Correspondance des tailles</caption>
        <thead><tr><th scope="col">Taille</th><th scope="col">{{ g().type === 'height' ? 'Morphologie (cm)' : 'Pointure' }}</th>@if (g().type === 'height') {<th scope="col">Poids (kg)</th>}</tr></thead>
        <tbody>@for (r of g().rows; track r.size) {
          <tr [class.hit]="match()?.size === r.size"><th scope="row">{{ r.size }}</th><td>{{ r.from }}–{{ r.to }}</td>@if (r.weight) {<td>{{ r.weight }}</td>}</tr> }
        </tbody>
      </table>
    </section>
  `,
})
export class SizeGuide {
  product = input.required<Product>();
  g = computed(() => this.product().sizeGuide);
  v = signal(0);
  match = computed(() => {
    const x = this.v(); if (!x) return null;
    const rows = this.g().rows;
    const exact = rows.filter((r) => x >= r.from && x <= r.to);
    return (exact[0]) ?? null; // en bordure commune, on prend la plus petite (1re trouvée)
  });
  edge = computed(() => { const x = this.v(); return this.g().rows.filter((r) => x >= r.from && x <= r.to).length > 1; });
}
