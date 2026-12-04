import { Component, input } from '@angular/core';
import { Product } from '../models';

@Component({
  selector: 'app-second-life',
  template: `
    <section class="panel second" aria-labelledby="sl-h" data-extra>
      <h2 id="sl-h">♻️ {{ p().secondLife.headline }}</h2>
      <p class="meter"><span id="rep-l">Réparabilité :</span>
        <meter min="0" max="5" [value]="p().secondLife.repairScore" aria-labelledby="rep-l" [attr.aria-valuetext]="p().secondLife.repairLabel"></meter>
        <strong>{{ p().secondLife.repairScore }}/5</strong> – {{ p().secondLife.repairLabel }}</p>
      <ul>@for (x of p().secondLife.points; track x) { <li>{{ x }}</li> }</ul>
      @if (p().co2; as c) {
        <p class="co2">Empreinte carbone estimée : <strong>{{ c.total }} kg CO₂e</strong>
          (production {{ c.production }}, transport {{ c.transport }}, usage {{ c.use }}, fin de vie {{ c.endOfLife }}).</p>
      }
      @if (p().secondLife.sparePartsUrl) { <p><a [href]="p().secondLife.sparePartsUrl" target="_blank" rel="noopener">Voir les pièces détachées (nouvel onglet)</a></p> }
    </section>
  `,
})
export class SecondLife { p = input.required<Product>(); }
