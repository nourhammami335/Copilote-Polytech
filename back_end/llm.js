// Appel LLM (Anthropic Messages API) côté serveur uniquement : la clé ne quitte jamais le back.
const KEY = process.env.ANTHROPIC_API_KEY;
const MODEL = process.env.LLM_MODEL || 'claude-haiku-5-5';
const TIMEOUT_MS = Number(process.env.LLM_TIMEOUT_MS || 12000);

const enabled = () => Boolean(KEY);

async function askJson(system, user) {
  if (!KEY) throw new Error('LLM désactivé (pas de clé)');
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      signal: ctl.signal,
      headers: { 'content-type': 'application/json', 'x-api-key': KEY, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model: MODEL, max_tokens: 1200, system, messages: [{ role: 'user', content: user }] }),
    });
    if (!r.ok) throw new Error('LLM HTTP ' + r.status);
    const data = await r.json();
    const text = (data.content || []).map((c) => c.text || '').join('');
    const m = text.match(/\{[\s\S]*\}/);
    if (!m) throw new Error('Réponse LLM non JSON');
    return JSON.parse(m[0]);
  } finally {
    clearTimeout(t);
  }
}

module.exports = { askJson, enabled, MODEL };
