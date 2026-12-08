# AI providers

FitCognix never depends on one AI vendor. Every coach request goes through a small router that tries providers in priority order and moves on the moment one fails. When a free tier runs dry, the studio adds another key or drags a different provider to the top — no code change, no redeploy.

Model names and free-tier limits below were checked in December 2026. Vendors change them often; every model field in the app is editable.

## Where to manage them

- **Prototype (this repo's web app):** Settings → AI providers. Keys live only in that browser's local storage.
- **Production:** keys go in `server/.env`. The web app talks to `/api/ai/complete` through the "FitCognix server" provider and never sees a key.

## Providers

| Provider | Cost | Browser call | Default model | Get a key |
| --- | --- | --- | --- | --- |
| Pollinations | Free, no key | Yes | `openai-fast` | none needed (optional token at auth.pollinations.ai) |
| Google Gemini | Free tier | Yes | `gemini-3.5-flash-lite` | aistudio.google.com/apikey |
| Groq | Free tier | Yes | `openai/gpt-oss-120b` | console.groq.com/keys |
| OpenRouter | `:free` models | Yes | `google/gemma-4-31b-it:free` | openrouter.ai/settings/keys |
| Cerebras | Free tier | Yes | `gpt-oss-120b` | cloud.cerebras.ai |
| Mistral | Free "Experiment" plan | Yes | `mistral-small-latest` | console.mistral.ai/api-keys |
| Hugging Face | Small monthly credit | Yes | `openai/gpt-oss-120b` | huggingface.co/settings/tokens |
| Cloudflare Workers AI | 10k neurons/day free | **Server only** | `@cf/meta/llama-3.3-70b-instruct-fp8-fast` | dash.cloudflare.com/profile/api-tokens + account ID |
| GitHub Models | Free prototyping limits | **Server only** | `openai/gpt-4.1-mini` | GitHub fine-grained PAT with `models:read` |
| Ollama | Free, runs locally | Yes, with `OLLAMA_ORIGINS=*` | `llama3.2` | ollama.com/download |
| OpenAI-compatible | Depends | Usually | any | Together, DeepInfra, Fireworks, self-hosted vLLM… |
| OpenAI | Paid | Yes | `gpt-6-luna` | platform.openai.com/api-keys |
| Anthropic | Paid | Yes (direct-access header) | `claude-haiku-5-5` | console.anthropic.com/settings/keys |

"Server only" means the vendor's API sends no CORS headers, so a browser cannot call it. We checked this with preflight requests against every endpoint; Cloudflare and GitHub Models were the two that refused. Both are implemented in `server/src/ai`.

### Vision (food photo logging)

Photo logging needs a model that reads images. Enable any of: Gemini (all Flash models), OpenRouter (`nvidia/nemotron-3.5-super-vl:free`, Gemma 4), Mistral Small, OpenAI, Anthropic. Pollinations' anonymous tier is text-only.

## How failover works

1. The router builds the chain: enabled providers, in your order, that have a key and support the task (chat, plan, or vision). A provider pinned under *Routing options* goes first for that task.
2. It calls the first one with a timeout (30 s by default).
3. On failure it classifies the error and parks the provider:

| Response | Status shown | Cool-down |
| --- | --- | --- |
| 401 / 403 | Key rejected | 1 hour |
| 402, or 429/403 mentioning quota, credits, billing | Out of credits | 1–6 hours |
| 429 | Rate-limited | `Retry-After`, else 60 s |
| 5xx, 408, timeout | Error | 30 s |
| Network / CORS failure | Unreachable | 5 minutes |

4. It moves to the next provider. The chat bubble shows the trail, e.g. ~~Groq · key rejected~~ Pollinations · openai-fast.
5. If the last provider hits a transient error it is retried once after 2.5 s.
6. If everything fails, a small rule-based "offline coach" answers so the member is never left with a blank screen (it can be switched off).

Cool-downs show as a countdown next to the provider. Changing its key or model clears it immediately.

## Switching when credits run out

- **Out of credits on one key:** do nothing — traffic already moved down the list. Add a new key when convenient.
- **Want a different default:** drag it to position 1, or pin it for one task under *Routing options*.
- **Moving the setup to another device:** Export → *Without keys* (safe to share) or *Include keys* (treat as a password). Import on the other device.
- **Server:** edit `AI_PROVIDER_ORDER` and the matching `*_API_KEY` in `server/.env`, then restart the API.

## Safety layer

Applies to every provider, in the browser and on the server:

- A system prompt forbids diagnosis, medicine names or doses, lab interpretation, crash diets, and calorie targets below 1,200 (women) / 1,500 (men).
- A red-flag detector (English, Hindi, Kannada) catches chest pain, fainting/dizziness, pregnancy, diabetes medication, heart/BP issues, injury, under-18 members and disordered-eating cues. It adds a "consult a doctor / your trainer" note in the member's script — including 108 for emergencies and Tele-MANAS 14416 — and surfaces the question on the trainer desk.
- Every AI-written workout or diet plan is saved as **Reviewed by trainer: pending** until a trainer approves it or requests changes.
