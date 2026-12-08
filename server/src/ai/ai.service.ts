import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common'
import { PrismaService } from '../common/prisma.service'
import { RedisService } from '../common/redis.service'
import { loadProviders, type ServerProvider, type Task } from './providers'
import { detectRedFlags, SAFETY_SYSTEM } from './safety'

export type Part = { type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }
export interface Msg { role: 'system' | 'user' | 'assistant'; content: string | Part[] }
type Status = 'ok' | 'rate_limited' | 'no_credits' | 'auth' | 'error' | 'unreachable'

class ProviderFailure extends Error {
  constructor(public status: Status, message: string, public cooldownMs: number) {
    super(message)
  }
}

const MIN = 60_000

function classify(code: number, body: string, retryAfter: string | null): ProviderFailure {
  const b = body.toLowerCase()
  const quota = /quota|credit|insufficient|billing|balance|exceeded your|payment required/.test(b)
  const short = body.replace(/\s+/g, ' ').slice(0, 160)
  if (code === 402) return new ProviderFailure('no_credits', short, 6 * 60 * MIN)
  if (code === 429) {
    const ra = Number(retryAfter) * 1000
    return quota ? new ProviderFailure('no_credits', short, 60 * MIN) : new ProviderFailure('rate_limited', short, ra > 0 ? Math.min(ra, 30 * MIN) : MIN)
  }
  if (code === 401 || code === 403) return new ProviderFailure(quota ? 'no_credits' : 'auth', short, 60 * MIN)
  if (code >= 500 || code === 408) return new ProviderFailure('error', short, MIN / 2)
  return new ProviderFailure('error', `${code} ${short}`, 2 * MIN)
}

@Injectable()
export class AiService {
  private readonly log = new Logger('AI')
  constructor(private readonly redis: RedisService, private readonly prisma: PrismaService) {}

  providers() {
    return loadProviders()
  }

  async status() {
    return Promise.all(
      this.providers().map(async (p) => ({ id: p.id, name: p.name, model: p.model, cooldown: await this.redis.get(`ai:cool:${p.id}`) })),
    )
  }

  private async call(p: ServerProvider, task: Task, messages: Msg[], maxTokens: number, temperature: number): Promise<string> {
    const model = task === 'vision' ? p.visionModel ?? p.model : p.model
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), Number(process.env.AI_TIMEOUT_MS ?? 30000))
    try {
      let url = p.id === 'pollinations' ? p.baseUrl : `${p.baseUrl.replace(/\/$/, '')}/chat/completions`
      let headers: Record<string, string> = { 'Content-Type': 'application/json' }
      let body: unknown = { model, messages, max_tokens: maxTokens, temperature }
      if (p.sendAuth && p.apiKey) headers.Authorization = `Bearer ${p.apiKey}`
      if (p.kind === 'anthropic') {
        url = `${p.baseUrl}/messages`
        headers = { 'Content-Type': 'application/json', 'x-api-key': p.apiKey!, 'anthropic-version': '2023-06-01' }
        const system = messages.filter((m) => m.role === 'system').map((m) => m.content).join('\n\n')
        body = { model, system, max_tokens: maxTokens, temperature, messages: messages.filter((m) => m.role !== 'system') }
      }
      let res: Response
      try {
        res = await fetch(url, { method: 'POST', headers, body: JSON.stringify(body), signal: ctrl.signal })
      } catch (e) {
        throw new ProviderFailure((e as Error).name === 'AbortError' ? 'error' : 'unreachable', (e as Error).message, MIN)
      }
      const raw = await res.text()
      if (!res.ok) throw classify(res.status, raw, res.headers.get('retry-after'))
      const data = JSON.parse(raw)
      const text = p.kind === 'anthropic' ? data.content?.map((c: { text?: string }) => c.text ?? '').join('') : data.choices?.[0]?.message?.content
      if (!text) throw new ProviderFailure('error', 'empty response', MIN)
      return String(text).replace(/<think>[\s\S]*?<\/think>/g, '').trim()
    } finally {
      clearTimeout(timer)
    }
  }

  async complete(task: Task, messages: Msg[], opts: { maxTokens?: number; temperature?: number; userId?: string; branchId?: string } = {}) {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user')
    const flags = detectRedFlags(typeof lastUser?.content === 'string' ? lastUser.content : '')
    const withSafety: Msg[] = [{ role: 'system', content: SAFETY_SYSTEM }, ...messages]
    const list = this.providers().filter((p) => task !== 'vision' || !!p.visionModel)
    const attempts: { provider: string; status: Status; ms: number; error?: string }[] = []

    for (const p of list) {
      if (await this.redis.get(`ai:cool:${p.id}`)) continue
      const t0 = Date.now()
      try {
        const text = await this.call(p, task, withSafety, opts.maxTokens ?? 1200, opts.temperature ?? 0.6)
        attempts.push({ provider: p.id, status: 'ok', ms: Date.now() - t0 })
        await this.audit(task, p, true, 'ok', Date.now() - t0, flags, opts)
        return { text, provider: p.id, providerName: p.name, model: task === 'vision' ? p.visionModel ?? p.model : p.model, flags, attempts }
      } catch (e) {
        const f = e instanceof ProviderFailure ? e : new ProviderFailure('error', (e as Error).message, MIN)
        attempts.push({ provider: p.id, status: f.status, ms: Date.now() - t0, error: f.message })
        await this.redis.set(`ai:cool:${p.id}`, `${f.status}:${f.message.slice(0, 120)}`, Math.ceil(f.cooldownMs / 1000))
        await this.audit(task, p, false, f.status, Date.now() - t0, flags, opts)
        this.log.warn(`${p.id} failed (${f.status}); trying next`)
      }
    }
    throw new ServiceUnavailableException({ message: 'All AI providers are unavailable', attempts })
  }

  private async audit(task: Task, p: ServerProvider, ok: boolean, status: string, ms: number, flags: string[], opts: { userId?: string; branchId?: string }) {
    try {
      await this.prisma.aiCallLog.create({ data: { task, provider: p.id, model: p.model, ok, status, latencyMs: ms, flags, userId: opts.userId, branchId: opts.branchId } })
    } catch {
      this.log.debug('ai call log skipped (database unavailable)')
    }
  }
}
