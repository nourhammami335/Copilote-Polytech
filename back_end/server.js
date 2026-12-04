const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const { products } = require('./data/products.json');
const smart = require('./smart');
const llm = require('./llm');

const app = express();
app.set('trust proxy', true); // derrière le proxy de l'hébergeur (Render) : vraie IP des visiteurs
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

// ---- Avis des utilisateurs : persistés dans data/user-reviews.json (ignoré par git) ----
const REVIEWS_FILE = process.env.REVIEWS_FILE || path.join(__dirname, 'data', 'user-reviews.json');
let userReviews = {};
try { userReviews = JSON.parse(fs.readFileSync(REVIEWS_FILE, 'utf8')); } catch { /* aucun avis pour l'instant */ }
const saveReviews = () => fs.writeFileSync(REVIEWS_FILE, JSON.stringify(userReviews, null, 1));
const base = (id) => products.find((p) => p.id === id);
// produit + avis de démonstration + avis réels des utilisateurs (les plus récents d'abord)
const find = (id) => {
  const p = base(id);
  return p && { ...p, reviews: [...(userReviews[id] || []).slice().reverse(), ...p.reviews] };
};
const postLog = new Map(); // anti-abus : 5 avis / heure / IP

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
  let out = cache.get(key);
  if (!out) { out = await smart.adapt(p, level); if (out.mode === 'ai' || !llm.enabled()) cache.set(key, out); }
  res.json(out);
});

app.post('/api/products/:id/reviews/sort', async (req, res) => {
  const p = find(req.params.id);
  if (!p) return res.status(404).json({ error: 'Produit inconnu' });
  const profile = LEVELS.includes(req.body?.profile) ? req.body.profile : 'debutant';
  const key = `rev:${p.id}:${profile}`;
  let out = cache.get(key);
  if (!out) { out = await smart.sortReviews(p, profile); if (out.mode === 'ai' || !llm.enabled()) cache.set(key, out); }
  res.json(out);
});

app.post('/api/products/:id/reviews', (req, res) => {
  if (!base(req.params.id)) return res.status(404).json({ error: 'Produit inconnu' });
  const b = req.body || {};
  if (b.website) return res.status(201).json({ ok: true }); // champ piège anti-robot : on fait semblant
  const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const author = clean(b.author, 40) || 'Anonyme';
  const text = clean(b.text, 1000);
  const rating = Math.round(Number(b.rating));
  if (!(rating >= 1 && rating <= 5)) return res.status(400).json({ error: 'La note doit être comprise entre 1 et 5.' });
  if (text.length < 15) return res.status(400).json({ error: 'Votre avis doit contenir au moins 15 caractères.' });
  if (/https?:\/\/|www\./i.test(text)) return res.status(400).json({ error: 'Les liens ne sont pas autorisés dans un avis.' });
  const last = (userReviews[req.params.id] || []).slice(-20);
  if (last.some((r) => r.text.toLowerCase() === text.toLowerCase())) return res.status(409).json({ error: 'Cet avis a déjà été publié.' });
  const now = Date.now();
  const log = (postLog.get(req.ip) || []).filter((t) => now - t < 3600000);
  if (log.length >= 5) return res.status(429).json({ error: 'Trop d’avis envoyés, réessayez plus tard.' });
  log.push(now); postLog.set(req.ip, log);
  const review = { id: 'u' + crypto.randomBytes(5).toString('hex'), author, rating, date: new Date().toISOString().slice(0, 10),
    verified: false, helpful: 0, text, user: true };
  (userReviews[req.params.id] ||= []).push(review);
  saveReviews();
  for (const k of [...cache.keys()]) if (k.startsWith(`rev:${req.params.id}:`)) cache.delete(k); // le tri doit inclure le nouvel avis
  res.status(201).json(review);
});

app.post('/api/products/:id/ask', async (req, res) => {
  const p = find(req.params.id);
  if (!p) return res.status(404).json({ error: 'Produit inconnu' });
  if (!llm.enabled()) return res.status(503).json({ error: 'IA non configurée' });
  const q = String(req.body?.question ?? '').replace(/\s+/g, ' ').trim().slice(0, 300);
  if (q.length < 3) return res.status(400).json({ error: 'Posez une question plus complète.' });
  try { res.json(await smart.ask(p, q)); }
  catch (e) { console.warn('[IA] question :', e.message); res.status(502).json({ error: 'L’IA est momentanément indisponible, réessayez.' }); }
});

const PORT = process.env.PORT || 3000;
if (require.main === module) app.listen(PORT, () => console.log(`API caméléon sur :${PORT} (IA ${llm.enabled() ? 'ON' : 'OFF - mode repli'})`));
module.exports = app;
