export type ProviderKind = 'openai' | 'anthropic' | 'gateway'
export type Task = 'chat' | 'plan' | 'vision'

export interface ProviderDef {
  id: string
  name: string
  kind: ProviderKind
  baseUrl: string
  models: string[]
  visionModels: string[]
  needsKey: boolean
  /** false when the provider does not send CORS headers; such providers run through the server gateway */
  browser: boolean
  tier: 'free' | 'free-tier' | 'paid' | 'local' | 'self'
  keyUrl?: string
  freeNote: string
  fields?: ('baseUrl' | 'accountId')[]
  sendAuthHeader?: boolean
  extraHeaders?: Record<string, string>
}

export const PROVIDERS: ProviderDef[] = [
  {
    id: 'pollinations', name: 'Pollinations', kind: 'openai',
    baseUrl: 'https://text.pollinations.ai/openai',
    models: ['openai-fast', 'openai'], visionModels: [],
    needsKey: false, browser: true, tier: 'free', sendAuthHeader: false,
    keyUrl: 'https://auth.pollinations.ai',
    freeNote: 'No key, no sign-up. Anonymous tier is rate-limited and best-effort — good as the always-on fallback.',
  },
  {
    id: 'gemini', name: 'Google Gemini', kind: 'openai',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai',
    models: ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.1-flash-lite', 'gemini-4-hydrogen', 'gemini-2.5-flash-lite'],
    visionModels: ['gemini-3.5-flash-lite', 'gemini-3.8-flash', 'gemini-3.6-flash', 'gemini-3.1-flash-lite', 'gemini-4-hydrogen', 'gemini-2.5-flash-lite'],
    needsKey: true, browser: true, tier: 'free-tier',
    keyUrl: 'https://aistudio.google.com/apikey',
    freeNote: 'Free tier on Flash / Flash-Lite. Limits are per Google Cloud project; Flash-Lite allows the most requests per day.',
  },
  {
    id: 'groq', name: 'Groq', kind: 'openai',
    baseUrl: 'https://api.groq.com/openai/v1',
    models: ['openai/gpt-oss-120b', 'openai/gpt-oss-20b', 'qwen/qwen3.8-27b', 'llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    visionModels: ['qwen/qwen3.8-27b'],
    needsKey: true, browser: true, tier: 'free-tier',
    keyUrl: 'https://console.groq.com/keys',
    freeNote: 'Free developer tier with per-model RPM/TPD caps. Very fast; ideal second in line.',
  },
  {
    id: 'openrouter', name: 'OpenRouter', kind: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    models: ['google/gemma-4-31b-it:free', 'nvidia/nemotron-3.5-super-vl:free', 'google/gemma-4-26b-a4b-it:free', 'nvidia/nemotron-3.5-lightning:free'],
    visionModels: ['nvidia/nemotron-3.5-super-vl:free', 'google/gemma-4-31b-it:free'],
    needsKey: true, browser: true, tier: 'free-tier',
    keyUrl: 'https://openrouter.ai/settings/keys',
    freeNote: 'Models ending in ":free" cost nothing; daily cap is low until you add ~$10 credit once. The ":free" list changes often — edit the model field.',
    extraHeaders: { 'X-Title': 'FitCognix' },
  },
  {
    id: 'cerebras', name: 'Cerebras', kind: 'openai',
    baseUrl: 'https://api.cerebras.ai/v1',
    models: ['gpt-oss-120b', 'qwen-3.8-27b'], visionModels: [],
    needsKey: true, browser: true, tier: 'free-tier',
    keyUrl: 'https://cloud.cerebras.ai',
    freeNote: 'Free trial tier with daily token allowance; shorter context on free.',
  },
  {
    id: 'mistral', name: 'Mistral', kind: 'openai',
    baseUrl: 'https://api.mistral.ai/v1',
    models: ['mistral-small-latest', 'mistral-medium-latest', 'open-mistral-nemo'],
    visionModels: ['mistral-small-latest', 'mistral-medium-latest'],
    needsKey: true, browser: true, tier: 'free-tier',
    keyUrl: 'https://console.mistral.ai/api-keys',
    freeNote: '"Experiment" plan is free with phone verification; low RPS.',
  },
  {
    id: 'huggingface', name: 'Hugging Face', kind: 'openai',
    baseUrl: 'https://router.huggingface.co/v1',
    models: ['openai/gpt-oss-120b', 'meta-llama/Llama-3.3-70B-Instruct', 'Qwen/Qwen3-32B'],
    visionModels: [],
    needsKey: true, browser: true, tier: 'free-tier',
    keyUrl: 'https://huggingface.co/settings/tokens',
    freeNote: 'Small monthly free credit across Inference Providers. Use a fine-grained token with "Make calls to Inference Providers".',
  },
  {
    id: 'cloudflare', name: 'Cloudflare Workers AI', kind: 'openai',
    baseUrl: 'https://api.cloudflare.com/client/v4/accounts/{accountId}/ai/v1',
    models: ['@cf/meta/llama-3.3-70b-instruct-fp8-fast', '@cf/openai/gpt-oss-120b'], visionModels: [],
    needsKey: true, browser: false, tier: 'free-tier', fields: ['accountId'],
    keyUrl: 'https://dash.cloudflare.com/profile/api-tokens',
    freeNote: '10,000 neurons/day free. API sends no CORS headers — runs through the FitCognix server.',
  },
  {
    id: 'github', name: 'GitHub Models', kind: 'openai',
    baseUrl: 'https://models.github.ai/inference',
    models: ['openai/gpt-4.1-mini', 'meta/Llama-3.3-70B-Instruct'], visionModels: ['openai/gpt-4.1-mini'],
    needsKey: true, browser: false, tier: 'free-tier',
    keyUrl: 'https://github.com/settings/personal-access-tokens',
    freeNote: 'Free prototyping limits with any GitHub account (PAT with models:read). No CORS — server only.',
  },
  {
    id: 'ollama', name: 'Ollama (local)', kind: 'openai',
    baseUrl: 'http://localhost:11434/v1',
    models: ['llama3.2', 'qwen3:8b', 'gemma3:4b'], visionModels: ['gemma3:4b'],
    needsKey: false, browser: true, tier: 'local', fields: ['baseUrl'], sendAuthHeader: false,
    keyUrl: 'https://ollama.com/download',
    freeNote: 'Runs on the studio PC. Start with OLLAMA_ORIGINS=* so the browser may call it.',
  },
  {
    id: 'custom', name: 'OpenAI-compatible', kind: 'openai',
    baseUrl: '', models: [], visionModels: [],
    needsKey: true, browser: true, tier: 'self', fields: ['baseUrl'],
    freeNote: 'Any endpoint that speaks /chat/completions — Together, DeepInfra, Fireworks, a self-hosted vLLM, etc.',
  },
  {
    id: 'openai', name: 'OpenAI', kind: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    models: ['gpt-6-luna', 'gpt-6.1-terra', 'gpt-6.2-sol'], visionModels: ['gpt-6-luna', 'gpt-6.1-terra', 'gpt-6.2-sol'],
    needsKey: true, browser: true, tier: 'paid',
    keyUrl: 'https://platform.openai.com/api-keys',
    freeNote: 'Paid, pre-loaded credits. Highest reliability.',
  },
  {
    id: 'anthropic', name: 'Anthropic Claude', kind: 'anthropic',
    baseUrl: 'https://api.anthropic.com/v1',
    models: ['claude-haiku-5-5', 'claude-sonnet-5-5'], visionModels: ['claude-haiku-5-5', 'claude-sonnet-5-5'],
    needsKey: true, browser: true, tier: 'paid',
    keyUrl: 'https://console.anthropic.com/settings/keys',
    freeNote: 'Paid. Browser calls need the direct-access header, which the gateway sets.',
  },
  {
    id: 'gateway', name: 'FitCognix server', kind: 'gateway',
    baseUrl: 'http://localhost:3000/api', models: ['auto'], visionModels: ['auto'],
    needsKey: false, browser: true, tier: 'self', fields: ['baseUrl'],
    freeNote: 'Sends requests to the NestJS API, which holds keys in env and fails over server-side. Required for Cloudflare and GitHub Models.',
  },
]

export const PROVIDER_BY_ID = Object.fromEntries(PROVIDERS.map((p) => [p.id, p])) as Record<string, ProviderDef>

export const DEFAULT_ORDER = ['pollinations', 'gemini', 'groq', 'openrouter', 'cerebras', 'mistral', 'huggingface', 'ollama', 'custom', 'gateway', 'cloudflare', 'github', 'openai', 'anthropic']
