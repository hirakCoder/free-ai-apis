# Free AI APIs, checked daily

**15 models are free to call on OpenRouter today.** Last check: 2026-12-28 02:43 UTC.

Lists of free AI APIs are usually copied from vendor documentation and go stale. This one is produced by a script that asks the APIs once a day and writes down what they answer. Nothing in this repository is copied from a docs page.

- Live page: https://stackwrite.com/live/free-ai-apis/
- Data: [`data/free-ai-apis.json`](data/free-ai-apis.json) (also at https://stackwrite.com/data/free-ai-apis.json)
- The longer guide with context on each provider: https://stackwrite.com/blog/free-ai-apis-developers-2026/

## Free on OpenRouter right now

15 of 496 models in the catalog have every price field at $0.

| Model | Context | Max output | Listed |
|---|---|---|---|
| `prime-intellect/intellect-4:free` | 1M | 131K | 2026-12-19 |
| `particle-ai/particle-1:free` | 1M | 944K | 2026-10-28 |
| `~z-ai/glm-latest:free` | 1M | 944K | 2026-08-19 |
| `z-ai/glm-5.3:free` | 1M | 944K | 2026-08-18 |
| `scaledown/toolcall:free` | 1M | 900K | 2026-12-01 |
| `nvidia/nemotron-3.5-super-vl:free` | 1M | 131K | 2026-10-15 |
| `nvidia/nemotron-3.5-lightning:free` | 1M | 66K | 2026-08-11 |
| `nvidia/nemotron-3-ultra-550b-a55b:free` | 1M | 66K | 2026-06-04 |
| `~recursive/flint-latest:free` | 262K | 236K | 2026-12-02 |
| `recursive/flint-v1.1:free` | 262K | 236K | 2026-12-02 |
| `liquid/lfm-3-1.7b:free` | 262K | 8K | 2026-11-06 |
| `google/gemma-4-26b-a4b-it:free` | 262K | 33K | 2026-04-03 |
| `google/gemma-4-31b-it:free` | 262K | 33K | 2026-04-02 |
| `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | 256K | 66K | 2026-04-28 |
| `openrouter/free` | 200K | n/a | 2026-02-01 |

OpenRouter also caps how many free requests an account can make per day. That cap is an account setting and is not in the catalog, so it is not reported here.

## What changed

No free model has been added or removed since tracking began on 2026-12-28.

## Direct provider checks

Not measured yet: Groq, Google Gemini, Cerebras, Mistral, OpenRouter (free models), GitHub Models. A provider stays blank until a free-tier key is on the probe.

## How it is measured

- OpenRouter: the public `/api/v1/models` catalog, no key. A model counts as free if its id ends in `:free` or every price field is zero.
- Other providers: list models, send one request with `max_tokens: 1`, record HTTP status, latency and any rate-limit headers.
- If the catalog cannot be read, nothing is written and the previous day stays in place.

## Corrections and reuse

Found something wrong? Open an issue or write to hello@stackwrite.com. Corrections are listed at https://stackwrite.com/standards/.

Data is licensed CC BY 4.0. Credit "stackwrite.com" with a link.
