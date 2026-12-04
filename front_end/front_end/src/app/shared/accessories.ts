import { Component, input } from '@angular/core';
import { Product } from '../models';

@Component({
  selector: 'app-accessories',
  template: `
    <section class="panel" aria-labelledby="acc-h" data-extra>
      <h2 id="acc-h">Pour aller avec</h2>
      <ul class="acc">@for (a of p().accessories; track a.name) {
        <li><span aria-hidden="true" class="ico">{{ a.icon }}</span><div><strong>{{ a.name }}</strong><p>{{ a.why }}</p></div></li> }
      </ul>
    </section>
  `,
})
export class Accessories { p = input.required<Product>(); }
