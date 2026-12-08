import { Injectable } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from './prisma.service'

/** Small key/value store for runtime settings an admin can change without a redeploy (e.g. AI provider order). */
@Injectable()
export class SettingsService {
  private cache = new Map<string, { v: unknown; at: number }>()
  constructor(private readonly prisma: PrismaService) {}

  async get<T>(key: string, fallback: T): Promise<T> {
    const hit = this.cache.get(key)
    if (hit && Date.now() - hit.at < 30_000) return (hit.v as T) ?? fallback
    try {
      const row = await this.prisma.appSetting.findUnique({ where: { key } })
      this.cache.set(key, { v: row?.value, at: Date.now() })
      return (row?.value as T) ?? fallback
    } catch {
      return fallback
    }
  }

  async set(key: string, value: unknown, by?: string) {
    const v = value as Prisma.InputJsonValue
    await this.prisma.appSetting.upsert({ where: { key }, create: { key, value: v, updatedBy: by }, update: { value: v, updatedBy: by } })
    this.cache.set(key, { v: value, at: Date.now() })
  }
}
