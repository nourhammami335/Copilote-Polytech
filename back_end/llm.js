// Appel LLM côté serveur uniquement : la clé ne quitte jamais le back.
// Fournisseur : Groq (API compatible OpenAI) si GROQ_API_KEY, sinon Anthropic si ANTHROPIC_API_KEY.
const fs = require('fs');
const path = require('path');

// Mini-chargeur .env (le fichier .env est ignoré par git : la clé n'est jamais commitée)
try {
  for (const l of fs.readFileSync(path.join(__dirname, '.env'), 'utf8').split(/\r?\n/)) {
    const m = l.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch { /* pas de .env */ }

const GROQ_KEY = process.env.GROQ_API_KEY;
const ANTHROPIC_KEY = process.env.ANTHROPIC_API_KEY;
const PROVIDER = GROQ_KEY ? 'groq' : ANTHROPIC_KEY ? 'anthropic' : null;
const MODEL = process.env.LLM_MODEL || (PROVIDER === 'groq' ? 'llama-3.3-70b-versatile' : 'claude-haiku-5-5');
const TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS || 15000);

const enabled = () => Boolean(PROVIDER);

async function call(system, user, signal) {
  if (PROVIDER === 'groq') {
    const r = await fetch((process.env.GROQ_BASE_URL || 'https://api.groq.com/openai/v1') + '/chat/completions', {
      method: 'POST', signal,
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + GROQ_KEY },
      body: JSON.stringify({
        model: MODEL, max_tokens: 1200, temperature: 0.3,
        response_format: { type: 'json_object' },
        messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
      }),
    });
    if (!r.ok) throw new Error('Groq HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200));
    const data = await r.json();
    return data.choices?.[0]?.message?.content || '';
  }
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST', signal,
    headers: { 'content-type': 'application/json', 'x-api-key': ANTHROPIC_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: MODEL, max_tokens: 1200, system, messages: [{ role: 'user', content: user }] }),
  });
  if (!r.ok) throw new Error('LLM HTTP ' + r.status);
  const data = await r.json();
  return (data.content || []).map((c) => c.text || '').join('');
}

async function once(system, user) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const text = await call(system + '\nRéponds uniquement avec un objet JSON valide.', user, ctl.signal);
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) throw new Error('Réponse LLM non JSON');
    return JSON.parse(m[0]);
  } finally {
    clearTimeout(t);
  }
}

// 2 tentatives (erreur réseau, délai dépassé, 429/5xx ou JSON invalide), avec une courte pause
async function askJson(system, user) {
  if (!PROVIDER) throw new Error('LLM désactivé (pas de clé)');
  try {
    return await once(system, user);
  } catch (e) {
    if (/HTTP 4(?!29)\d\d/.test(e.message)) throw e; // erreur définitive (clé, modèle…) : inutile de réessayer
    await new Promise((r) => setTimeout(r, 800));
    return once(system, user);
  }
}

module.exports = { askJson, enabled, MODEL, PROVIDER };
