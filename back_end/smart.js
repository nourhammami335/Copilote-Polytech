// Logique "caméléon" : version IA + version de repli 100 % déterministe (mode dégradé).
const llm = require('./llm');

const GLOSSARY = {
  tubeless: 'Pneu sans chambre à air : plus confortable à basse pression et les crevaisons se bouchent seules.',
  'mono plateau': 'Un seul plateau à l’avant : plus simple à régler, pas de dérailleur avant.',
  flare: 'Cintre qui s’évase vers le bas : meilleur contrôle sur les chemins.',
  hydrauliques: 'Le liquide transmet l’effort : freinage puissant et progressif, même sous la pluie.',
  bikepacking: 'Voyager à vélo avec des sacoches légères fixées au cadre.',
  gravel: 'Vélo polyvalent entre route et chemin, avec pneus larges.',
  bouclette: 'Tissu bouclé plus épais, qui amortit et réduit les frottements.',
  élasthanne: 'Fibre extensible qui aide la chaussette à épouser le pied.',
  centerlock: 'Fixation du disque de frein sur le moyeu, rapide à démonter.',
  'axe traversant': 'Axe qui traverse la roue et le cadre pour une roue plus rigide et mieux centrée.',
};

const BEGINNER_REWRITE = {
  'résistance au frottement': 'Elles résistent bien là où ça frotte (talon, pointe).',
  'limitation des irritations': 'Moins d’ampoules : la bouclette protège les zones sensibles.',
  'maintien du produit': 'Elles restent bien en place sur le pied.',
  'nombre de vitesses': '12 vitesses faciles à utiliser pour monter comme descendre.',
  'puissance de freinage': 'Des freins puissants et sûrs, même sur chemin.',
  rendement: 'Des pneus larges et polyvalents pour rouler sur tout.',
  légèreté: 'Un vélo léger (≈ 11 kg), agréable à manier.',
  'capacité de chargement': 'Peut porter jusqu’à 110 kg, bagages compris.',
};

function glossaryFor(product) {
  const hay = JSON.stringify(product).toLowerCase();
  return Object.entries(GLOSSARY).filter(([k]) => hay.includes(k)).slice(0, 6).map(([term, def]) => ({ term, def }));
}

function fallbackAdapt(product, level) {
  const beginner = level === 'debutant';
  const bullets = product.benefits.map((b) =>
    beginner ? BEGINNER_REWRITE[b.label] || b.value : `${b.label[0].toUpperCase() + b.label.slice(1)} — ${b.value}`);
  const summary = beginner
    ? `${product.name} : ${product.designedFor}`
    : `${product.name} (${product.brand}) — ${product.tagline}`;
  return {
    level, mode: 'fallback', model: null, summary, bullets,
    glossary: beginner ? glossaryFor(product) : [],
    deepDive: beginner ? [] : product.features.slice(0, 8).map((f) => ({ title: f.title, text: f.text })),
    notice: 'Version générée sans IA (règles locales).',
  };
}

const SYSTEM = `Tu es l'assistant de fiche produit Decathlon. Réponds UNIQUEMENT par un objet JSON.
Règles : n'utilise QUE les faits fournis dans PRODUIT ; n'invente aucune caractéristique ; si une info manque dis-le.
Format : {"summary": string (2-3 phrases), "bullets": string[] (4-6), "glossary": [{"term":string,"def":string}] (max 5), "caveat": string (une limite ou incertitude honnête)}.
Niveau "debutant": vocabulaire simple, bénéfices concrets, jargon expliqué. Niveau "expert": précis, chiffré, vocabulaire technique.`;

async function adapt(product, level) {
  const base = fallbackAdapt(product, level);
  if (!llm.enabled()) return base;
  try {
    const facts = { nom: product.name, marque: product.brand, accroche: product.tagline, benefices: product.benefits,
      caracteristiques: product.features.slice(0, 8), poids: product.weight, composition: product.variants[0].composition };
    const out = await llm.askJson(SYSTEM, `NIVEAU: ${level}\nPRODUIT: ${JSON.stringify(facts)}`);
    return { ...base, mode: 'ai', model: llm.MODEL, summary: String(out.summary || base.summary),
      bullets: Array.isArray(out.bullets) && out.bullets.length ? out.bullets.map(String).slice(0, 6) : base.bullets,
      glossary: Array.isArray(out.glossary) ? out.glossary.slice(0, 5) : base.glossary,
      notice: out.caveat ? String(out.caveat) : 'Reformulé par IA à partir de la fiche officielle ; vérifiez les chiffres.' };
  } catch (e) {
    console.warn('[IA] reformulation en repli :', e.message);
    return { ...base, notice: 'IA indisponible : version sans IA affichée.' };
  }
}

// ---- Tri intelligent des avis ----
const SPAM = /(http|www\.|promo|gagner|cliquez|achetez maintenant|!!!)/i;
const PROFILE_WORDS = {
  debutant: ['premier', 'début', 'débuter', 'facile', 'simple', 'confort', 'ampoule'],
  expert: ['tubeless', 'cassette', 'développement', 'pression', 'poids', 'bar', 'rigid', 'bagages'],
};
function scoreReview(r, profile) {
  const t = r.text.toLowerCase();
  const reasons = [];
  let s = 0;
  if (SPAM.test(r.text)) return { score: -10, reasons: ['Spam probable'], flag: 'spam' };
  if (r.verified) { s += 3; reasons.push('Achat vérifié'); }
  s += Math.min(r.helpful, 50) / 10; if (r.helpful >= 10) reasons.push(`${r.helpful} personnes ont trouvé cet avis utile`);
  const len = r.text.length;
  if (len > 90) { s += 2; reasons.push('Avis détaillé'); } else if (len < 45) { s -= 2; reasons.push('Avis très court, peu informatif'); }
  if (/livraison|colis/.test(t)) { s -= 3; reasons.push('Parle de la livraison, pas du produit'); }
  const hits = (PROFILE_WORDS[profile] || []).filter((w) => t.includes(w)).length;
  if (hits) { s += hits * 1.2; reasons.push(`Pertinent pour un profil ${profile === 'debutant' ? 'débutant' : 'expert'}`); }
  return { score: s, reasons, flag: len < 45 || /livraison|colis/.test(t) ? 'offtopic' : null };
}

function fallbackReviews(reviews, profile) {
  return reviews.map((r) => ({ ...r, ...scoreReview(r, profile) })).sort((a, b) => b.score - a.score);
}

async function sortReviews(product, profile) {
  const base = { mode: 'fallback', model: null, reviews: fallbackReviews(product.reviews, profile) };
  if (!llm.enabled()) return base;
  try {
    const sys = `Tu tries des avis clients. Réponds UNIQUEMENT en JSON : {"ranking":[{"id":string,"score":number 0-10,"reason":string courte}]}. Pénalise spam, hors-sujet (livraison), avis vides. Favorise les avis utiles pour un profil ${profile}.`;
    const out = await llm.askJson(sys, JSON.stringify(product.reviews.map(({ id, rating, text, verified }) => ({ id, rating, text, verified }))));
    const by = new Map((out.ranking || []).map((x) => [x.id, x]));
    const merged = base.reviews.map((r) => { const a = by.get(r.id);
      return a && r.flag !== 'spam' ? { ...r, score: Number(a.score), reasons: [String(a.reason)] } : r; })
      .sort((a, b) => b.score - a.score);
    return { mode: 'ai', model: llm.MODEL, reviews: merged };
  } catch (e) {
    console.warn('[IA] tri des avis en repli :', e.message);
    return base;
  }
}

module.exports = { adapt, sortReviews, fallbackAdapt };
