import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { Role } from '@prisma/client'
import { IS_PUBLIC, ROLES } from './auth.decorators'

const RANK: Record<Role, number> = { MEMBER: 0, TRAINER: 1, ADMIN: 2, OWNER: 3 }

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext) {
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [ctx.getHandler(), ctx.getClass()])) return true
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES, [ctx.getHandler(), ctx.getClass()])
    if (!roles?.length) return true
    const user = ctx.switchToHttp().getRequest().user
    const min = Math.min(...roles.map((r) => RANK[r]))
    if (!user || RANK[user.role as Role] < min) throw new ForbiddenException()
    return true
  }
}
