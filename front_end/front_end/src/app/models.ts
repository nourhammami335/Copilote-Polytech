export type Archetype = 'everyday' | 'technical';
export type Level = 'debutant' | 'expert';

export interface ProductSummary {
  id: string; name: string; brand: string; archetype: Archetype; sport: string;
  tagline: string; rating: { notation: number; count: number }; price: number; image: string;
}
export interface Size { label: string; available: boolean; stores: number; price: number; oldPrice?: number; discountRate?: number }
export interface Variant {
  id: string; label: string; hex: string; name: string; images: string[]; sizes: Size[];
  price: number; pack: number; composition?: string;
}
export interface Review {
  id: string; author: string; rating: number; date: string; verified: boolean; helpful: number; text: string; user?: boolean;
  score?: number; reasons?: string[]; flag?: 'spam' | 'offtopic' | null;
}
export interface Product {
  id: string; archetype: Archetype; name: string; brand: string; sport: string; tagline: string;
  description: string; designedFor: string; rating: { notation: number; count: number };
  variants: Variant[]; benefits: { label: string; value: string }[]; features: { title: string; text: string }[];
  structuration: Record<string, string[]>; care: string[]; guarantee: string; weight: string;
  labTests: string; usageRestriction?: string; notice?: string; url: string;
  co2?: { total: number; use: number; production: number; transport: number; endOfLife: number };
  sizeGuide: { type: 'height' | 'shoe'; rows: { size: string; from: number; to: number; weight?: number; seatpost?: string }[] };
  accessories: { name: string; why: string; icon: string }[];
  secondLife: { headline: string; points: string[]; repairScore: number; repairLabel: string; sparePartsUrl?: string };
  situations: { id?: string; title: string; text: string; tire?: string; gear?: string }[];
  durability?: { label: string; score: number; why: string }[];
  packs?: { qty: number; label: string; hint: string }[];
  components?: { part: string; value: string; serviceable: string; icon: string }[];
  workshop?: { leadTime: string; services: { name: string; duration: string }[] };
  reviews: Review[]; reviewsDemo: boolean;
}
export interface Adapted {
  level: Level; mode: 'ai' | 'fallback'; model: string | null; summary: string; bullets: string[];
  glossary: { term: string; def: string }[]; deepDive: { title: string; text: string }[]; tips?: string[]; notice: string;
}
export interface SortedReviews { mode: 'ai' | 'fallback'; model: string | null; reviews: Review[]; insight?: { verdict: string; pros: string[]; cons: string[] } | null }
export interface Answer { answer: string; grounded: boolean; model: string }
