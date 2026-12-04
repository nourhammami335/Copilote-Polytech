const express = require('express');
const cors = require('cors');
const { products } = require('./data/products.json');
const smart = require('./smart');
const llm = require('./llm');

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json({ limit: '10kb' }));

// Limiteur simple (sobriété + protection du quota IA) : 30 req/min/IP
const hits = new Map();
app.use('/api', (req, res, next) => {
  const k = req.ip, now = Date.now();
  const arr = (hits.get(k) || []).filter((t) => now - t < 60000);
  arr.push(now); hits.set(k, arr);
  if (arr.length > 30) return res.status(429).json({ error: 'Trop de requêtes' });
  next();
});

const find = (id) => products.find((p) => p.id === id);
const LEVELS = ['debutant', 'expert'];
const cache = new Map(); // un appel IA par (produit, niveau) puis réutilisé

app.get('/api/health', (_q, res) => res.json({ ok: true, ai: llm.enabled(), model: llm.enabled() ? llm.MODEL : null }));

app.get('/api/products', (_q, res) =>
  res.json(products.map((p) => ({ id: p.id, name: p.name, brand: p.brand, archetype: p.archetype, sport: p.sport,
    tagline: p.tagline, rating: p.rating, price: p.variants[0].price, image: p.variants.find((v) => v.images.length)?.images[0] }))));

app.get('/api/products/:id', (req, res) => {
  const p = find(req.params.id);
  p ? res.json(p) : res.status(404).json({ error: 'Produit inconnu' });
});

app.post('/api/products/:id/adapt', async (req, res) => {
  const p = find(req.params.id);
  if (!p) return res.status(404).json({ error: 'Produit inconnu' });
  const level = LEVELS.includes(req.body?.level) ? req.body.level : 'debutant';
  const key = `adapt:${p.id}:${level}`;
  if (!cache.has(key)) cache.set(key, await smart.adapt(p, level));
  res.json(cache.get(key));
});

app.post('/api/products/:id/reviews/sort', async (req, res) => {
  const p = find(req.params.id);
  if (!p) return res.status(404).json({ error: 'Produit inconnu' });
  const profile = LEVELS.includes(req.body?.profile) ? req.body.profile : 'debutant';
  const key = `rev:${p.id}:${profile}`;
  if (!cache.has(key)) cache.set(key, await smart.sortReviews(p, profile));
  res.json(cache.get(key));
});

const PORT = process.env.PORT || 3000;
if (require.main === module) app.listen(PORT, () => console.log(`API caméléon sur :${PORT} (IA ${llm.enabled() ? 'ON' : 'OFF - mode repli'})`));
module.exports = app;
