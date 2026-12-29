#!/usr/bin/env node
// Daily MEASURED check of free AI API access. Plain HTTP, no language model, no Claude usage.
//
// Why: Bing query data (2026-12-27) — almost every click this site earns comes from one question,
// "free AI API with no limits / highest limits", and assistants fan out hundreds of long variants of
// it. Every other table on the web (ours included) copies limits out of vendor docs and goes stale.
// This asks the APIs themselves, every day, and records what they answer.
//
//   1. OpenRouter's public catalog (no key): which models are free today, context window, max output;
//      diffed against the previous run so additions and removals are dated facts.
//   2. For each provider whose key is present: list models, send ONE 1-token request, and record the
//      status, latency and every rate-limit header the API returns. A provider with no key is
//      reported as "not measured" — never filled in from docs.
//
// Keys: ~/.config/keys/<NAME> (Key Drop) or env. Output: src/data/free-llm-live.json (page),
// public/data/free-ai-apis.json (open data), editorial/free-llm-history.jsonl (change log).
import { readFileSync, writeFileSync, appendFileSync, existsSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const key = (name) => {
  if (process.env[name]) return process.env[name].trim();
  const f = join(homedir(), '.config/keys', name);
  return existsSync(f) ? readFileSync(f, 'utf8').trim() : null;
};
const PROVIDERS = [
  { id: 'groq', name: 'Groq', key: 'GROQ_API_KEY', base: 'https://api.groq.com/openai/v1',
    // The model list leads with speech and guard models; test a general chat model.
    pick: (ids) => ids.find((i) => i === 'openai/gpt-oss-120b') || ids.find((i) => /gpt-oss|llama-[\d.]+-|qwen/.test(i) && !/guard|safeguard/.test(i)) },
  { id: 'gemini', name: 'Google Gemini', key: 'GEMINI_API_KEY', base: 'https://generativelanguage.googleapis.com/v1beta/openai',
    // Newest plain Flash model: the one a developer on the free tier would actually reach for.
    pick: (ids) => ids.filter((i) => /gemini-[\d.]+-flash$/.test(i)).sort().pop() || ids.find((i) => /flash/.test(i) && !/tts|image|live|audio|preview|exp|lite/.test(i)) },
  { id: 'cerebras', name: 'Cerebras', key: 'CEREBRAS_API_KEY', base: 'https://api.cerebras.ai/v1',
    billing_note: 'Cerebras\'s console says API access is not active until a payment method is added (seen 2026-12-29). The probe account has none.',
    no_key_note: 'Cerebras: a new account cannot use or even copy its API key until a payment card is added (console, 2026-12-29). No card is attached, so there is nothing to measure.' },
  { id: 'mistral', name: 'Mistral', key: 'MISTRAL_API_KEY', base: 'https://api.mistral.ai/v1',
    billing_note: 'Mistral\'s console says the Free plan needs pay-as-you-go enabled before the API can be used (seen 2026-12-29). The probe account has not enabled it.',
    pick: (ids) => ids.find((i) => i === 'mistral-small-latest') || ids.find((i) => /^mistral-(small|medium|large)/.test(i)) },
  { id: 'github', name: 'GitHub Models', key: 'GITHUB_MODELS_TOKEN', base: 'https://models.github.ai/inference', modelsUrl: 'https://models.github.ai/catalog/models' },
  // Together AI is deliberately absent: it has no free tier, and a paid key answering 200 proves nothing.
];
const NOT_CHAT = /embed|whisper|tts|guard|rerank|moderation|image|vision-only|flux|speech|audio|stable-diffusion|ocr/i;

async function timed(url, opts) {
  const t0 = Date.now();
  const r = await fetch(url, { ...opts, signal: AbortSignal.timeout(30000) });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch {}
  const limits = {};
  for (const [h, v] of r.headers) if (/ratelimit|rate-limit|retry-after/i.test(h)) limits[h.toLowerCase()] = v;
  return { status: r.status, ms: Date.now() - t0, json, limits, text: text.slice(0, 200) };
}

async function probe(p) {
  const k = key(p.key);
  if (!k) return { id: p.id, name: p.name, measured: false, reason: p.no_key_note || 'no key on the probe machine', ...(p.no_key_note ? { note: p.no_key_note } : {}) };
  const auth = { Authorization: `Bearer ${k}` };
  const out = { id: p.id, name: p.name, measured: true };
  try {
    const m = await timed(p.modelsUrl || `${p.base}/models`, { headers: auth });
    const list = Array.isArray(m.json) ? m.json : (m.json?.data || m.json?.models || []);
    const ids = list.map((x) => x.id || x.name).filter(Boolean);
    out.models_status = m.status; out.model_count = ids.length;
    const model = (p.pick && p.pick(ids)) || ids.find((i) => !NOT_CHAT.test(i));
    if (!model) { out.chat = { ok: false, note: 'no chat model found in the model list' }; return out; }
    const c = await timed(`${p.base}/chat/completions`, {
      method: 'POST', headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ model, messages: [{ role: 'user', content: 'Reply with the single word: ok' }], max_tokens: 1 }),
    });
    out.chat = { model, status: c.status, ok: c.status === 200, latency_ms: c.ms, rate_limit_headers: c.limits,
      ...(c.status === 200 ? {} : { error: String((Array.isArray(c.json) ? c.json[0] : c.json)?.error?.message || c.json?.message || c.text || '').slice(0, 160) }) };
    // 402 on a brand-new account means "no plan selected yet", not "the free tier refused us".
    // Publishing that as a failed free tier would be unfair to the provider, so it is not a measurement.
    // 402 = the provider wants billing before it will answer. That IS the finding for a tracker of
    // free access, but it must be stated as exactly that, with the provider's own reason next to it.
    if (c.status === 402 || /payment|billing|subscription/i.test(out.chat.error || '')) {
      out.chat.needs_billing = true;
      out.note = p.billing_note || 'This provider refused a free account without billing set up. No payment method is attached to the probe account.';
    }
  } catch (e) { out.error = String(e.message || e).slice(0, 160); }
  return out;
}

const now = new Date().toISOString();
const cat = await timed('https://openrouter.ai/api/v1/models', {});
if (cat.status !== 200 || !Array.isArray(cat.json?.data) || cat.json.data.length < 50) {
  console.error(`FAILURE: OpenRouter catalog unusable (status ${cat.status}). Nothing written — yesterday's data stays.`);
  process.exit(1);
}
// Free = the ':free' variant, or EVERY price field is zero. Prompt/completion at $0 alone is not
// enough: music and image models bill per request or per output and showed up as "free" on the first run.
const isFree = (m) => m.id.endsWith(':free') || (Object.values(m.pricing || {}).length > 0 && Object.values(m.pricing).every((v) => Number(v) === 0));
const free = cat.json.data.filter(isFree).map((m) => ({
  id: m.id, name: m.name, context_length: m.context_length ?? null,
  max_output: m.top_provider?.max_completion_tokens ?? null,
  modality: m.architecture?.modality ?? null,
  added: m.created ? new Date(m.created * 1000).toISOString().slice(0, 10) : null,
  expires: m.expiration_date ?? null,
})).sort((a, b) => (b.context_length || 0) - (a.context_length || 0));

// Paths can be overridden so the same script runs inside the public data repo's GitHub Action
// (the reliable schedule — the Mac missed every run on 2026-12-28 because it was asleep).
const livePath = process.env.PROBE_LIVE || join(ROOT, 'src/data/free-llm-live.json');
const publicPath = process.env.PROBE_PUBLIC || join(ROOT, 'public/data/free-ai-apis.json');
const historyPath = process.env.PROBE_HISTORY || join(ROOT, 'editorial/free-llm-history.jsonl');
let prev = null; try { prev = JSON.parse(readFileSync(livePath, 'utf8')); } catch {}
const prevIds = new Set((prev?.openrouter?.free_models || []).map((m) => m.id));
const curIds = new Set(free.map((m) => m.id));
const added = prev ? [...curIds].filter((i) => !prevIds.has(i)) : [];
const removed = prev ? [...prevIds].filter((i) => !curIds.has(i)) : [];

const providers = [];
for (const p of PROVIDERS) providers.push(await probe(p));

// The measurement nobody else has: is each "free" model actually answering right now? A model can
// be listed at $0 and still return 429 (upstream rate-limited) or 404 (no provider). One 1-token
// request per free model per day — 15-20 requests, inside OpenRouter's free daily allowance.
const orKey = key('OPENROUTER_API_KEY');
// PROVIDERS_ONLY=1 re-tests the direct providers but keeps today's per-model OpenRouter results.
// OpenRouter allows roughly 50 free requests a day and each full run spends 15; a third run on the
// same day starts producing "rate-limited" answers that are about us, not about the models.
const providersOnly = process.env.PROVIDERS_ONLY === '1' && prev?.openrouter?.probed;
if (providersOnly) {
  const old = Object.fromEntries(prev.openrouter.free_models.map((m) => [m.id, m.live]));
  for (const m of free) if (old[m.id]) m.live = old[m.id];
} else if (orKey) {
  for (const m of free) {
    try {
      const c = await timed('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST', headers: { Authorization: `Bearer ${orKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: m.id, messages: [{ role: 'user', content: 'Reply with the single word: ok' }], max_tokens: 1 }),
      });
      m.live = { status: c.status, ok: c.status === 200, latency_ms: c.ms,
        ...(c.status === 200 ? {} : { error: (c.json?.error?.metadata?.raw || c.json?.error?.message || '').toString().slice(0, 120) }) };
    } catch (e) { m.live = { status: 0, ok: false, error: String(e.message || e).slice(0, 80) }; }
    await new Promise((r) => setTimeout(r, 1500));
  }
}
const answered = free.filter((m) => m.live?.ok).length;

const changes = [...(prev?.changes || [])];
if (added.length || removed.length) changes.unshift({ date: now.slice(0, 10), added, removed });
const live = {
  checked_at: now,
  method: 'OpenRouter public catalog read directly; keyed providers probed with one 1-token request each. Nothing here is copied from documentation.',
  openrouter: { total_models: cat.json.data.length, free_count: free.length, probed: Boolean(orKey), answered_count: orKey ? answered : null, free_models: free },
  providers,
  changes: changes.slice(0, 60),
};
writeFileSync(livePath, JSON.stringify(live, null, 2) + '\n');
for (const f of [livePath, publicPath, historyPath]) mkdirSync(dirname(f), { recursive: true });
writeFileSync(publicPath, JSON.stringify({ source: 'https://stackwrite.com/live/free-ai-apis/', license: 'CC BY 4.0 — credit stackwrite.com', ...live }, null, 2) + '\n');
appendFileSync(historyPath, JSON.stringify({
  at: now, free_count: free.length, answered: orKey ? answered : null, not_answering: free.filter((m) => m.live && !m.live.ok).map((m) => `${m.id}:${m.live.status}`), total: cat.json.data.length, added, removed,
  providers: providers.map((p) => ({ id: p.id, measured: p.measured, ok: p.chat?.ok ?? null, status: p.chat?.status ?? null, ms: p.chat?.latency_ms ?? null })),
  // Per-model result of this run: the raw material for "answered N of the last M checks".
  models: Object.fromEntries(free.filter((m) => m.live).map((m) => [m.id, m.live.status])),
}) + '\n');

console.log(`OK ${now}: ${free.length} free of ${cat.json.data.length} OpenRouter models; +${added.length} −${removed.length} since last run`);
for (const p of providers) console.log(`  ${p.name}: ${p.measured ? (p.chat ? `${p.chat.status} ${p.chat.model} ${p.chat.latency_ms ?? '-'}ms headers=${Object.keys(p.chat.rate_limit_headers || {}).length}${p.chat.error ? ' — ' + p.chat.error : ''}` : (p.error || 'models ' + p.models_status)) : 'not measured (' + p.reason + ')'}`);
