import { getConfig, setConfig, type ProviderConfig, type ProviderStatus } from './config'
import { PROVIDER_BY_ID, type ProviderDef, type Task } from './providers'

export type Part = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }
export interface ChatMessage { role: 'system' | 'user' | 'assistant'; content: string | Part[] }

export interface CompleteRequest {
  task: Task
  messages: ChatMessage[]
  temperature?: number
  maxTokens?: number
  /** restrict to one provider (used by "Test connection") */
  only?: string
}

export interface Attempt { provider: string; model: string; ok: boolean; status: ProviderStatus; ms: number; error?: string }
export interface CompleteResult { text: string; provider: string; providerName: string; model: string; attempts: Attempt[] }

export class ProviderError extends Error {
  constructor(public status: ProviderStatus, message: string, public cooldownMs = 0) {
    super(message)
  }
}

export class AllProvidersFailed extends Error {
  constructor(public attempts: Attempt[]) {
    super('No AI provider could answer')
  }
}

const MIN = 60_000

function classify(httpStatus: number, body: string, retryAfter: string | null): ProviderError {
  const b = body.toLowerCase()
  const short = body.replace(/\s+/g, ' ').slice(0, 180)
  const quota = /quota|credit|insufficient|billing|balance|exceeded your|payment required|limit: 0/.test(b)
  if (httpStatus === 402) return new ProviderError('no_credits', `402 · ${short}`, 6 * 60 * MIN)
  if (httpStatus === 429) {
    if (quota && !/per minute|rpm|try again in \d+s/.test(b)) return new ProviderError('no_credits', `429 · ${short}`, 60 * MIN)
    const ra = retryAfter ? Number(retryAfter) * 1000 : NaN
    return new ProviderError('rate_limited', `429 · ${short}`, Number.isFinite(ra) && ra > 0 ? Math.min(ra, 30 * MIN) : MIN)
  }
  if (httpStatus === 401 || httpStatus === 403) {
    if (quota) return new ProviderError('no_credits', `${httpStatus} · ${short}`, 60 * MIN)
    return new ProviderError('auth', `${httpStatus} · ${short}`, 60 * MIN)
  }
  if (httpStatus === 408 || httpStatus >= 500) return new ProviderError('error', `${httpStatus} · ${short}`, MIN / 2)
  if (httpStatus === 404) return new ProviderError('error', `404 · model or endpoint not found · ${short}`, 10 * MIN)
  return new ProviderError('error', `${httpStatus} · ${short}`, 2 * MIN)
}

function resolveBase(def: ProviderDef, cfg: ProviderConfig) {
  let base = (cfg.baseUrl || def.baseUrl).replace(/\/+$/, '')
  if (base.includes('{accountId}')) base = base.replace('{accountId}', cfg.accountId || '')
  return base
}

function pickModel(def: ProviderDef, cfg: ProviderConfig, task: Task) {
  if (task !== 'vision') return cfg.model
  if (def.id === 'custom' || def.visionModels.includes(cfg.model)) return cfg.model
  return def.visionModels[0]
}

export function supportsTask(def: ProviderDef, cfg: ProviderConfig, task: Task) {
  if (task !== 'vision') return true
  return def.id === 'custom' || def.visionModels.length > 0 || def.visionModels.includes(cfg.model)
}

function cleanText(s: string) {
  return s
    .replace(/<think>[\s\S]*?<\/think>/g, '')
    .replace(/\n-{3,}\n[\s\S]*pollinations[\s\S]*$/i, '')
    .trim()
}

function toAnthropic(messages: ChatMessage[]) {
  const system = messages.filter((m) => m.role === 'system').map((m) => (typeof m.content === 'string' ? m.content : '')).join('\n\n')
  const rest = messages.filter((m) => m.role !== 'system').map((m) => ({
    role: m.role,
    content: typeof m.content === 'string'
      ? m.content
      : m.content.map((p) => {
          if (p.type === 'text') return { type: 'text', text: p.text }
          const match = /^data:(.+?);base64,(.*)$/.exec(p.image_url.url)
          return match
            ? { type: 'image', source: { type: 'base64', media_type: match[1], data: match[2] } }
            : { type: 'image', source: { type: 'url', url: p.image_url.url } }
        }),
  }))
  return { system, messages: rest }
}

async function callProvider(def: ProviderDef, cfg: ProviderConfig, req: CompleteRequest, model: string, signal: AbortSignal): Promise<string> {
  const base = resolveBase(def, cfg)
  if (!base) throw new ProviderError('error', 'Base URL not set')
  if (def.needsKey && !cfg.apiKey) throw new ProviderError('auth', 'No API key')

  let url: string
  let headers: Record<string, string> = { 'Content-Type': 'application/json', ...(def.extraHeaders ?? {}) }
  let body: unknown

  if (def.kind === 'anthropic') {
    url = `${base}/messages`
    headers = { ...headers, 'x-api-key': cfg.apiKey, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true' }
    body = { model, max_tokens: req.maxTokens ?? 1200, temperature: req.temperature ?? 0.6, ...toAnthropic(req.messages) }
  } else if (def.kind === 'gateway') {
    url = `${base}/ai/complete`
    body = { task: req.task, messages: req.messages, temperature: req.temperature, maxTokens: req.maxTokens }
  } else {
    url = def.id === 'pollinations' ? base : `${base}/chat/completions`
    if (def.sendAuthHeader !== false && cfg.apiKey) headers.Authorization = `Bearer ${cfg.apiKey}`
    body = { model, messages: req.messages, temperature: req.temperature ?? 0.6, max_tokens: req.maxTokens ?? 1200, stream: false }
  }

  let res: Response
  try {
    res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal })
  } catch (e) {
    if ((e as Error).name === 'AbortError') throw new ProviderError('error', 'Timed out', MIN / 2)
    throw new ProviderError('unreachable', 'Network or CORS blocked the request', 5 * MIN)
  }
  const raw = await res.text()
  if (!res.ok) throw classify(res.status, raw, res.headers.get('retry-after'))

  let data: any
  try {
    data = JSON.parse(raw)
  } catch {
    if (def.id === 'pollinations' && raw.trim()) return cleanText(raw)
    throw new ProviderError('error', 'Response was not JSON', MIN)
  }
  if (data?.error) {
    const msg = typeof data.error === 'string' ? data.error : data.error.message ?? JSON.stringify(data.error)
    throw classify(Number(data.error.code) || 500, msg, null)
  }
  const text: string | undefined =
    def.kind === 'anthropic'
      ? data.content?.filter((c: any) => c.type === 'text').map((c: any) => c.text).join('')
      : def.kind === 'gateway'
        ? data.text
        : data.choices?.[0]?.message?.content
  if (!text || !String(text).trim()) throw new ProviderError('error', 'Empty response', MIN)
  return cleanText(String(text))
}

export function candidates(task: Task, only?: string): string[] {
  const cfg = getConfig()
  if (only) return [only]
  const now = Date.now()
  let ids = cfg.order.filter((id) => {
    const def = PROVIDER_BY_ID[id]
    const pc = cfg.providers[id]
    if (!def || !pc?.enabled || !def.browser) return false
    if (def.needsKey && !pc.apiKey) return false
    if (id === 'custom' && !pc.baseUrl) return false
    if (!supportsTask(def, pc, task)) return false
    return true
  })
  const pinned = cfg.route[task]
  if (pinned && pinned !== 'auto' && ids.includes(pinned)) ids = [pinned, ...ids.filter((i) => i !== pinned)]
  const ready = ids.filter((id) => !(cfg.providers[id].cooldownUntil && cfg.providers[id].cooldownUntil! > now))
  const transient: ProviderStatus[] = ['rate_limited', 'error', 'unreachable']
  const cooling = ids
    .filter((id) => !ready.includes(id) && transient.includes(cfg.providers[id].status))
    .sort((a, b) => (cfg.providers[a].cooldownUntil ?? 0) - (cfg.providers[b].cooldownUntil ?? 0))
  return [...ready, ...cooling]
}

export async function complete(req: CompleteRequest): Promise<CompleteResult> {
  const cfg = getConfig()
  const list = candidates(req.task, req.only)
  const attempts: Attempt[] = []

  const queue = [...list]
  let retried = false
  let retryId: string | null = null
  while (queue.length) {
    const id = queue.shift()!
    const def = PROVIDER_BY_ID[id]
    const pc = getConfig().providers[id]
    const model = pickModel(def, pc, req.task)
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), cfg.timeoutMs)
    const t0 = performance.now()
    try {
      const text = await callProvider(def, pc, req, model, ctrl.signal)
      const ms = Math.round(performance.now() - t0)
      attempts.push({ provider: id, model, ok: true, status: 'ok', ms })
      setConfig((c) => {
        const p = c.providers[id]
        p.status = 'ok'; p.cooldownUntil = undefined; p.lastError = undefined; p.lastOkAt = Date.now(); p.latencyMs = ms
        c.log.push({ ts: Date.now(), task: req.task, provider: id, model, ok: true, status: 'ok', ms })
      })
      return { text, provider: id, providerName: def.name, model, attempts }
    } catch (e) {
      const ms = Math.round(performance.now() - t0)
      const err = e instanceof ProviderError ? e : new ProviderError('error', (e as Error).message, MIN)
      attempts.push({ provider: id, model, ok: false, status: err.status, ms, error: err.message })
      if (!retryId && (err.status === 'error' || err.status === 'rate_limited') && err.message !== 'Timed out') retryId = id
      if (!queue.length && retryId && !retried) {
        retried = true
        queue.push(retryId)
        await new Promise((r) => setTimeout(r, 2500))
        continue
      }
      setConfig((c) => {
        const p = c.providers[id]
        p.status = err.status
        p.lastError = err.message
        p.cooldownUntil = err.cooldownMs ? Date.now() + err.cooldownMs : undefined
        c.log.push({ ts: Date.now(), task: req.task, provider: id, model, ok: false, status: err.status, ms, error: err.message })
      })
    } finally {
      clearTimeout(timer)
    }
  }
  throw new AllProvidersFailed(attempts)
}

export async function testProvider(id: string) {
  return complete({ task: 'chat', only: id, maxTokens: 20, temperature: 0, messages: [{ role: 'user', content: 'Reply with the single word: ready' }] })
}
