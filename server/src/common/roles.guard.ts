import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import type { Role } from '@prisma/client'
import { IS_PUBLIC, PERMS, ROLES } from './auth.decorators'
import { can, RANK, type Permission } from './permissions'

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(ctx: ExecutionContext) {
    const targets = [ctx.getHandler(), ctx.getClass()]
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true
    const user = ctx.switchToHttp().getRequest().user
    const roles = this.reflector.getAllAndOverride<Role[]>(ROLES, targets)
    if (roles?.length) {
      const min = Math.min(...roles.map((r) => RANK[r]))
      if (!user || RANK[user.role as Role] < min) throw new ForbiddenException('Your role cannot do this')
    }
    const perms = this.reflector.getAllAndOverride<Permission[]>(PERMS, targets)
    if (perms?.length && (!user || !perms.every((p) => can(user.role as Role, p)))) throw new ForbiddenException(`Missing permission: ${perms.join(', ')}`)
    return true
  }
}
