import { useSyncExternalStore } from 'react'
import { DEFAULT_ORDER, PROVIDERS, PROVIDER_BY_ID, type Task } from './providers'

export type ProviderStatus = 'unknown' | 'ok' | 'rate_limited' | 'no_credits' | 'auth' | 'error' | 'unreachable' | 'server_only'

export interface ProviderConfig {
  id: string
  enabled: boolean
  apiKey: string
  model: string
  baseUrl?: string
  accountId?: string
  status: ProviderStatus
  cooldownUntil?: number
  lastError?: string
  lastOkAt?: number
  latencyMs?: number
}

export interface CallLog {
  ts: number
  task: Task
  provider: string
  model: string
  ok: boolean
  status: ProviderStatus
  ms: number
  error?: string
}

export interface AIConfig {
  version: 1
  order: string[]
  providers: Record<string, ProviderConfig>
  timeoutMs: number
  route: Record<Task, string>
  offlineFallback: boolean
  log: CallLog[]
}

const KEY = 'fitcognix:ai'

function defaults(): AIConfig {
  const providers: Record<string, ProviderConfig> = {}
  for (const p of PROVIDERS) {
    providers[p.id] = {
      id: p.id,
      enabled: p.id === 'pollinations',
      apiKey: '',
      model: p.models[0] ?? '',
      baseUrl: p.fields?.includes('baseUrl') ? p.baseUrl : undefined,
      status: p.browser ? 'unknown' : 'server_only',
    }
  }
  return { version: 1, order: [...DEFAULT_ORDER], providers, timeoutMs: 30000, route: { chat: 'auto', plan: 'auto', vision: 'auto' }, offlineFallback: true, log: [] }
}

function normalise(c: AIConfig): AIConfig {
  const d = defaults()
  const order = c.order.filter((id) => PROVIDER_BY_ID[id])
  for (const id of DEFAULT_ORDER) if (!order.includes(id)) order.push(id)
  return { ...d, ...c, order, providers: { ...d.providers, ...c.providers }, route: { ...d.route, ...c.route } }
}

let config: AIConfig = (() => {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return normalise(JSON.parse(raw))
  } catch {
    /* fall back to defaults */
  }
  const d = defaults()
  localStorage.setItem(KEY, JSON.stringify(d))
  return d
})()

const listeners = new Set<() => void>()
export const getConfig = () => config

export function setConfig(fn: (c: AIConfig) => void) {
  const next = structuredClone(config)
  fn(next)
  next.log = next.log.slice(-60)
  config = next
  localStorage.setItem(KEY, JSON.stringify(config))
  listeners.forEach((l) => l())
}

export function useAIConfig() {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l) }, () => config)
}

export function exportConfig(includeKeys: boolean) {
  const c = structuredClone(config)
  c.log = []
  for (const p of Object.values(c.providers)) {
    if (!includeKeys) p.apiKey = ''
    delete p.cooldownUntil
    delete p.lastError
    p.status = PROVIDER_BY_ID[p.id]?.browser === false ? 'server_only' : 'unknown'
  }
  return JSON.stringify(c, null, 2)
}

export function importConfig(json: string) {
  const parsed = JSON.parse(json) as AIConfig
  if (!parsed || !Array.isArray(parsed.order) || typeof parsed.providers !== 'object') throw new Error('Not a FitCognix AI config file')
  config = normalise(parsed)
  localStorage.setItem(KEY, JSON.stringify(config))
  listeners.forEach((l) => l())
}

export function resetConfig() {
  config = defaults()
  localStorage.setItem(KEY, JSON.stringify(config))
  listeners.forEach((l) => l())
}
