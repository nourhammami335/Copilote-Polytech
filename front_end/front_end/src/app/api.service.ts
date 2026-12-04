import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Adapted, Answer, Level, Product, ProductSummary, Review, SortedReviews } from './models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);
  list = () => this.http.get<ProductSummary[]>('/api/products');
  product = (id: string) => this.http.get<Product>(`/api/products/${id}`);
  adapt = (id: string, level: Level) => this.http.post<Adapted>(`/api/products/${id}/adapt`, { level });
  addReview = (id: string, r: { author: string; rating: number; text: string; website?: string }) => this.http.post<Review>(`/api/products/${id}/reviews`, r);
  ask = (id: string, question: string) => this.http.post<Answer>(`/api/products/${id}/ask`, { question });
  sortReviews = (id: string, profile: Level) => this.http.post<SortedReviews>(`/api/products/${id}/reviews/sort`, { profile });
}
