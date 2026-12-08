import { Injectable, Logger } from '@nestjs/common'
import type { Prisma } from '@prisma/client'
import { PrismaService } from './prisma.service'
import type { AuthUser } from './auth.decorators'

/** Append-only record of sensitive actions: logins, consent, payments, plan approvals, exports, role and setting changes. */
@Injectable()
export class AuditService {
  private readonly log = new Logger('Audit')
  constructor(private readonly prisma: PrismaService) {}

  async record(user: Partial<AuthUser> | undefined, action: string, entity?: string, entityId?: string, meta?: Record<string, unknown>, ip?: string) {
    try {
      await this.prisma.auditLog.create({
        data: { userId: user?.sub, role: user?.role, branchId: user?.branchId, action, entity, entityId, meta: meta as Prisma.InputJsonValue | undefined, ip },
      })
    } catch (e) {
      this.log.warn(`audit ${action} not stored: ${(e as Error).message.split('\n')[0]}`)
    }
  }
}
