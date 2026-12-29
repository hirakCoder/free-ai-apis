# Free AI APIs, checked daily

**7 of 15 free models on OpenRouter answered a test request today.** Last check: 2026-12-29 14:30 UTC.

Lists of free AI APIs are usually copied from vendor documentation and go stale. This one is produced by a script that asks the APIs once a day and writes down what they answer. Nothing in this repository is copied from a docs page.

- Live page: https://stackwrite.com/live/free-ai-apis/
- Data: [`data/free-ai-apis.json`](data/free-ai-apis.json) (also at https://stackwrite.com/data/free-ai-apis.json)
- The longer guide with context on each provider: https://stackwrite.com/blog/free-ai-apis-developers-2026/

## Free on OpenRouter right now

15 of 491 models in the catalog have every price field at $0.
Each one was then sent a one-token request: **7 of 15 answered**. The others are listed as free but returned an error at check time.

| Model | Answered today | Context | Max output | Listed |
|---|---|---|---|---|
| `prime-intellect/intellect-4:free` | no (HTTP 429) | 1M | 131K | 2026-12-19 |
| `particle-ai/particle-1:free` | no (HTTP 429) | 1M | 944K | 2026-10-28 |
| `~z-ai/glm-latest:free` | no (HTTP 429) | 1M | 944K | 2026-08-19 |
| `z-ai/glm-5.3:free` | no (HTTP 429) | 1M | 944K | 2026-08-18 |
| `scaledown/toolcall:free` | needs a special request | 1M | 900K | 2026-12-01 |
| `nvidia/nemotron-3.5-super-vl:free` | yes, 1546 ms | 1M | 131K | 2026-10-15 |
| `nvidia/nemotron-3.5-lightning:free` | yes, 1055 ms | 1M | 66K | 2026-08-11 |
| `nvidia/nemotron-3-ultra-550b-a55b:free` | no (HTTP 404) | 1M | 66K | 2026-06-04 |
| `~recursive/flint-latest:free` | yes, 1288 ms | 262K | 236K | 2026-12-02 |
| `recursive/flint-v1.1:free` | yes, 1029 ms | 262K | 236K | 2026-12-02 |
| `liquid/lfm-3-1.7b:free` | no (HTTP 429) | 262K | 8K | 2026-11-06 |
| `google/gemma-4-26b-a4b-it:free` | no (HTTP 429) | 262K | 33K | 2026-04-03 |
| `google/gemma-4-31b-it:free` | yes, 590 ms | 262K | 33K | 2026-04-02 |
| `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | yes, 186 ms | 256K | 66K | 2026-04-28 |
| `openrouter/free` | yes, 397 ms | 200K | n/a | 2026-02-01 |

OpenRouter also caps how many free requests an account can make per day. That cap is an account setting and is not in the catalog, so it is not reported here.

## What changed

No free model has been added or removed since tracking began on 2026-12-29.

## Direct provider checks

One 1-token request per provider per day. "Limits" are the rate-limit headers the API itself returned.

| Provider | Test model | Answered | Limits the API reported |
|---|---|---|---|
| Groq | `openai/gpt-oss-120b` | yes, 283 ms | `x-ratelimit-limit-requests: 100`<br>`x-ratelimit-limit-tokens: 8000`<br>`x-ratelimit-remaining-requests: 99`<br>`x-ratelimit-remaining-tokens: 7921`<br>`x-ratelimit-reset-requests: 14m24s`<br>`x-ratelimit-reset-tokens: 592ms` |
| Google Gemini | `models/gemini-3.8-flash` | no (HTTP 503: This model is currently experiencing high demand. Spikes in demand are usually temporary. ) | none returned |
| Mistral | `mistral-small-latest` | no (HTTP 402: You need a subscription to access this API.) | `x-ratelimit-limit-req-minute: 0`<br>`x-ratelimit-remaining-req-minute: 0` |

Not measured yet: Cerebras, GitHub Models. A provider stays blank until a free-tier key is on the probe.

- Cerebras: Cerebras: a new account cannot use or even copy its API key until a payment card is added (console, 2026-12-29). No card is attached, so there is nothing to measure.
- Mistral: Mistral's console says the Free plan needs pay-as-you-go enabled before the API can be used (seen 2026-12-29). The probe account has not enabled it.

## Use it in your own list

Status badges, refreshed from this repository (cached 30 minutes):

```markdown
![free models answering](https://stackwrite.com/badge/summary.svg)
![groq](https://stackwrite.com/badge/provider/groq.svg)
![model](https://stackwrite.com/badge/model/openrouter/free.svg)
```

The model badge takes the OpenRouter model id as its path, for example `/badge/model/google/gemma-4-31b-it:free.svg`.

## How it is measured

- OpenRouter: the public `/api/v1/models` catalog, no key. A model counts as free if its id ends in `:free` or every price field is zero.
- Other providers: list models, send one request with `max_tokens: 1`, record HTTP status, latency and any rate-limit headers.
- If the catalog cannot be read, nothing is written and the previous day stays in place.

## Corrections and reuse

Found something wrong? Open an issue or write to hello@stackwrite.com. Corrections are listed at https://stackwrite.com/standards/.

Data is licensed CC BY 4.0. Credit "stackwrite.com" with a link.
