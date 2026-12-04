import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Adapted, Level, Product, ProductSummary, SortedReviews } from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  list = () => this.http.get<ProductSummary[]>('/api/products');
  product = (id: string) => this.http.get<Product>(`/api/products/${id}`);
  adapt = (id: string, level: Level) => this.http.post<Adapted>(`/api/products/${id}/adapt`, { level });
  sortReviews = (id: string, profile: Level) => this.http.post<SortedReviews>(`/api/products/${id}/reviews/sort`, { profile });
}
