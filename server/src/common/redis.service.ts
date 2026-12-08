import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common'
import Redis from 'ioredis'

/** Thin wrapper so the app still runs (with an in-memory map) when Redis is not configured. */
@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly log = new Logger('Redis')
  private client: Redis | null = null
  private memory = new Map<string, { v: string; exp: number }>()

  constructor() {
    const url = process.env.REDIS_URL
    if (url) {
      this.client = new Redis(url, { lazyConnect: true, maxRetriesPerRequest: 2 })
      this.client.connect().catch((e) => {
        this.log.warn(`Redis unavailable, using memory store: ${e.message}`)
        this.client = null
      })
    }
  }

  async get(key: string) {
    if (this.client) return this.client.get(key)
    const hit = this.memory.get(key)
    if (!hit || hit.exp < Date.now()) return null
    return hit.v
  }

  async set(key: string, value: string, ttlSeconds: number) {
    if (this.client) {
      await this.client.set(key, value, 'EX', ttlSeconds)
      return
    }
    this.memory.set(key, { v: value, exp: Date.now() + ttlSeconds * 1000 })
  }

  async del(key: string) {
    if (this.client) await this.client.del(key)
    this.memory.delete(key)
  }

  async incr(key: string, ttlSeconds: number) {
    if (this.client) {
      const n = await this.client.incr(key)
      if (n === 1) await this.client.expire(key, ttlSeconds)
      return n
    }
    const n = Number((await this.get(key)) ?? 0) + 1
    await this.set(key, String(n), ttlSeconds)
    return n
  }

  async onModuleDestroy() {
    await this.client?.quit()
  }
}
