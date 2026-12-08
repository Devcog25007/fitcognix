export type Kind = 'openai' | 'anthropic'
export type Task = 'chat' | 'plan' | 'vision'

export interface ServerProvider {
  id: string
  name: string
  kind: Kind
  baseUrl: string
  apiKey?: string
  model: string
  visionModel?: string
  needsKey: boolean
  sendAuth: boolean
}

const env = (k: string) => process.env[k]?.trim() || undefined

/** Same registry as web/src/ai/providers.ts, configured from environment variables. */
export function loadProviders(): ServerProvider[] {
  const cfAccount = env('CLOUDFLARE_ACCOUNT_ID')
  const all: ServerProvider[] = [
    { id: 'pollinations', name: 'Pollinations', kind: 'openai', baseUrl: 'https://text.pollinations.ai/openai', apiKey: env('POLLINATIONS_TOKEN'), model: env('POLLINATIONS_MODEL') ?? 'openai-fast', needsKey: false, sendAuth: !!env('POLLINATIONS_TOKEN') },
    { id: 'gemini', name: 'Google Gemini', kind: 'openai', baseUrl: 'https://generativelanguage.googleapis.com/v1beta/openai', apiKey: env('GEMINI_API_KEY'), model: env('GEMINI_MODEL') ?? 'gemini-3.5-flash-lite', visionModel: env('GEMINI_MODEL') ?? 'gemini-3.5-flash-lite', needsKey: true, sendAuth: true },
    { id: 'groq', name: 'Groq', kind: 'openai', baseUrl: 'https://api.groq.com/openai/v1', apiKey: env('GROQ_API_KEY'), model: env('GROQ_MODEL') ?? 'openai/gpt-oss-120b', needsKey: true, sendAuth: true },
    { id: 'openrouter', name: 'OpenRouter', kind: 'openai', baseUrl: 'https://openrouter.ai/api/v1', apiKey: env('OPENROUTER_API_KEY'), model: env('OPENROUTER_MODEL') ?? 'google/gemma-4-31b-it:free', visionModel: env('OPENROUTER_VISION_MODEL') ?? 'nvidia/nemotron-3.5-super-vl:free', needsKey: true, sendAuth: true },
    { id: 'cerebras', name: 'Cerebras', kind: 'openai', baseUrl: 'https://api.cerebras.ai/v1', apiKey: env('CEREBRAS_API_KEY'), model: env('CEREBRAS_MODEL') ?? 'gpt-oss-120b', needsKey: true, sendAuth: true },
    { id: 'mistral', name: 'Mistral', kind: 'openai', baseUrl: 'https://api.mistral.ai/v1', apiKey: env('MISTRAL_API_KEY'), model: env('MISTRAL_MODEL') ?? 'mistral-small-latest', visionModel: 'mistral-small-latest', needsKey: true, sendAuth: true },
    { id: 'huggingface', name: 'Hugging Face', kind: 'openai', baseUrl: 'https://router.huggingface.co/v1', apiKey: env('HF_TOKEN'), model: env('HF_MODEL') ?? 'openai/gpt-oss-120b', needsKey: true, sendAuth: true },
    { id: 'cloudflare', name: 'Cloudflare Workers AI', kind: 'openai', baseUrl: `https://api.cloudflare.com/client/v4/accounts/${cfAccount ?? 'missing'}/ai/v1`, apiKey: cfAccount ? env('CLOUDFLARE_API_TOKEN') : undefined, model: env('CLOUDFLARE_MODEL') ?? '@cf/meta/llama-3.3-70b-instruct-fp8-fast', needsKey: true, sendAuth: true },
    { id: 'github', name: 'GitHub Models', kind: 'openai', baseUrl: 'https://models.github.ai/inference', apiKey: env('GITHUB_MODELS_TOKEN'), model: env('GITHUB_MODELS_MODEL') ?? 'openai/gpt-4.1-mini', visionModel: env('GITHUB_MODELS_MODEL') ?? 'openai/gpt-4.1-mini', needsKey: true, sendAuth: true },
    { id: 'ollama', name: 'Ollama', kind: 'openai', baseUrl: env('OLLAMA_BASE_URL') ?? '', model: env('OLLAMA_MODEL') ?? 'llama3.2', needsKey: false, sendAuth: false },
    { id: 'custom', name: 'OpenAI-compatible', kind: 'openai', baseUrl: env('CUSTOM_OPENAI_BASE_URL') ?? '', apiKey: env('CUSTOM_OPENAI_API_KEY'), model: env('CUSTOM_OPENAI_MODEL') ?? '', needsKey: false, sendAuth: !!env('CUSTOM_OPENAI_API_KEY') },
    { id: 'openai', name: 'OpenAI', kind: 'openai', baseUrl: 'https://api.openai.com/v1', apiKey: env('OPENAI_API_KEY'), model: env('OPENAI_MODEL') ?? 'gpt-6-luna', visionModel: env('OPENAI_MODEL') ?? 'gpt-6-luna', needsKey: true, sendAuth: true },
    { id: 'anthropic', name: 'Anthropic', kind: 'anthropic', baseUrl: 'https://api.anthropic.com/v1', apiKey: env('ANTHROPIC_API_KEY'), model: env('ANTHROPIC_MODEL') ?? 'claude-haiku-5-5', visionModel: env('ANTHROPIC_MODEL') ?? 'claude-haiku-5-5', needsKey: true, sendAuth: true },
  ]
  const order = (env('AI_PROVIDER_ORDER') ?? 'gemini,groq,openrouter,cerebras,mistral,github,cloudflare,huggingface,ollama,custom,openai,anthropic,pollinations').split(',').map((s) => s.trim())
  return order
    .map((id) => all.find((p) => p.id === id))
    .filter((p): p is ServerProvider => !!p && !!p.baseUrl && (!p.needsKey || !!p.apiKey) && (p.id !== 'custom' || !!p.model))
}
