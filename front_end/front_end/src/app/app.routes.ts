import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', title: 'Accueil – Description Caméléon', loadComponent: () => import('./pages/home').then((m) => m.Home) },
  { path: 'produit/:id', title: 'Fiche produit', loadComponent: () => import('./pages/product-page').then((m) => m.ProductPage) },
  { path: '**', redirectTo: '' },
];
