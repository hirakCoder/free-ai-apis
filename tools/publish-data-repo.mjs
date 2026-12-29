#!/usr/bin/env node
// Mirror the measured free-AI-API data into the public repo github.com/hirakCoder/free-ai-apis.
// Called by scripts/live-tracker-daily.sh after a successful deploy. Generates README.md from the
// same JSON the live page renders, so the two cannot disagree. No language model.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.env.DATA_REPO_DIR || join(homedir(), 'free-ai-apis');
const live = JSON.parse(readFileSync(process.env.PROBE_LIVE || join(ROOT, 'src/data/free-llm-live.json'), 'utf8'));
const k = (n) => (n == null ? 'n/a' : n >= 1e6 ? `${(n / 1e6).toFixed(1).replace('.0', '')}M` : n >= 1000 ? `${Math.round(n / 1000)}K` : String(n));
const stamp = live.checked_at.slice(0, 16).replace('T', ' ') + ' UTC';
const free = live.openrouter.free_models;
const measured = live.providers.filter((p) => p.measured && p.chat);
const pending = live.providers.filter((p) => !p.measured).map((p) => p.name);

const lines = [
  '# Free AI APIs, checked daily',
  '',
  live.openrouter.probed ? `**${live.openrouter.answered_count} of ${live.openrouter.free_count} free models on OpenRouter answered a test request today.** Last check: ${stamp}.` : `**${live.openrouter.free_count} models are free to call on OpenRouter today.** Last check: ${stamp}.`,
  '',
  'Lists of free AI APIs are usually copied from vendor documentation and go stale. This one is produced by a script that asks the APIs once a day and writes down what they answer. Nothing in this repository is copied from a docs page.',
  '',
  '- Live page: https://stackwrite.com/live/free-ai-apis/',
  '- Data: [`data/free-ai-apis.json`](data/free-ai-apis.json) (also at https://stackwrite.com/data/free-ai-apis.json)',
  '- The longer guide with context on each provider: https://stackwrite.com/blog/free-ai-apis-developers-2026/',
  '',
  '## Free on OpenRouter right now',
  '',
  `${live.openrouter.free_count} of ${live.openrouter.total_models} models in the catalog have every price field at $0.`,
  ...(live.openrouter.probed ? [`Each one was then sent a one-token request: **${live.openrouter.answered_count} of ${live.openrouter.free_count} answered**. The others are listed as free but returned an error at check time.`] : []),
  '',
  live.openrouter.probed ? '| Model | Answered today | Context | Max output | Listed |' : '| Model | Context | Max output | Listed |',
  live.openrouter.probed ? '|---|---|---|---|---|' : '|---|---|---|---|',
  ...free.map((m) => `| \`${m.id}\` |${live.openrouter.probed ? ` ${m.live ? (m.live.ok ? `yes, ${m.live.latency_ms} ms` : m.live.status === 400 ? 'needs a special request' : `no (HTTP ${m.live.status})`) : 'not tested'} |` : ''} ${k(m.context_length)} | ${k(m.max_output)} | ${m.added ?? 'n/a'}${m.expires ? ` (ends ${String(m.expires).slice(0, 10)})` : ''} |`),
  '',
  'OpenRouter also caps how many free requests an account can make per day. That cap is an account setting and is not in the catalog, so it is not reported here.',
  '',
  '## What changed',
  '',
  ...(live.changes.length
    ? live.changes.map((c) => `- **${c.date}**${c.added.length ? ` added: ${c.added.map((i) => `\`${i}\``).join(', ')}` : ''}${c.removed.length ? ` no longer free: ${c.removed.map((i) => `\`${i}\``).join(', ')}` : ''}`)
    : [`No free model has been added or removed since tracking began on ${live.checked_at.slice(0, 10)}.`]),
  '',
  '## Direct provider checks',
  '',
  ...(measured.length
    ? ['One 1-token request per provider per day. "Limits" are the rate-limit headers the API itself returned.', '',
       '| Provider | Test model | Answered | Limits the API reported |', '|---|---|---|---|',
       ...measured.map((p) => `| ${p.name} | \`${p.chat.model}\` | ${p.chat.ok ? `yes, ${p.chat.latency_ms} ms` : `no (HTTP ${p.chat.status}${p.chat.error ? ': ' + p.chat.error.slice(0, 90).replace(/\|/g, '/') : ''})`} | ${Object.entries(p.chat.rate_limit_headers || {}).map(([h, v]) => `\`${h}: ${v}\``).join('<br>') || 'none returned'} |`), '']
    : []),
  ...(pending.length ? [`Not measured yet: ${pending.join(', ')}. A provider stays blank until a free-tier key is on the probe.`, ''] : []),
  ...live.providers.filter((p) => p.note).map((p) => `- ${p.name}: ${p.note}`), '',
  '## Use it in your own list',
  '',
  'Status badges, refreshed from this repository (cached 30 minutes):',
  '',
  '```markdown',
  '![free models answering](https://stackwrite.com/badge/summary.svg)',
  '![groq](https://stackwrite.com/badge/provider/groq.svg)',
  '![model](https://stackwrite.com/badge/model/openrouter/free.svg)',
  '```',
  '',
  'The model badge takes the OpenRouter model id as its path, for example `/badge/model/google/gemma-4-31b-it:free.svg`.',
  '',
  '## How it is measured',
  '',
  '- OpenRouter: the public `/api/v1/models` catalog, no key. A model counts as free if its id ends in `:free` or every price field is zero.',
  '- Other providers: list models, send one request with `max_tokens: 1`, record HTTP status, latency and any rate-limit headers.',
  '- If the catalog cannot be read, nothing is written and the previous day stays in place.',
  '',
  '## Corrections and reuse',
  '',
  'Found something wrong? Open an issue or write to hello@stackwrite.com. Corrections are listed at https://stackwrite.com/standards/.',
  '',
  'Data is licensed CC BY 4.0. Credit "stackwrite.com" with a link.',
  '',
];
mkdirSync(join(OUT, 'data'), { recursive: true });
writeFileSync(join(OUT, 'README.md'), lines.join('\n'));
const pub = process.env.PROBE_PUBLIC || join(ROOT, 'public/data/free-ai-apis.json');
if (resolve(pub) !== resolve(join(OUT, 'data/free-ai-apis.json'))) writeFileSync(join(OUT, 'data/free-ai-apis.json'), readFileSync(pub));
const hist = process.env.PROBE_HISTORY || join(ROOT, 'editorial/free-llm-history.jsonl');
if (existsSync(hist) && resolve(hist) !== resolve(join(OUT, 'data/history.jsonl'))) writeFileSync(join(OUT, 'data/history.jsonl'), readFileSync(hist));
if (!existsSync(join(OUT, 'LICENSE'))) writeFileSync(join(OUT, 'LICENSE'), 'Data in this repository is licensed under Creative Commons Attribution 4.0 International (CC BY 4.0).\nhttps://creativecommons.org/licenses/by/4.0/\n\nAttribution: stackwrite.com — https://stackwrite.com/live/free-ai-apis/\n');
console.log(`data repo written to ${OUT} (${free.length} free models, checked ${stamp})`);
