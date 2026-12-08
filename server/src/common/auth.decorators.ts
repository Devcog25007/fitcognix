import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common'
import type { Role } from '@prisma/client'

export interface AuthUser {
  sub: string
  role: Role
  branchId: string
  memberId?: string
  trainerId?: string
}

export const IS_PUBLIC = 'isPublic'
export const Public = () => SetMetadata(IS_PUBLIC, true)

export const ROLES = 'roles'
export const Roles = (...roles: Role[]) => SetMetadata(ROLES, roles)

export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthUser => ctx.switchToHttp().getRequest().user)

/** Owners and admins see every branch; everyone else is pinned to their own. */
export const branchScope = (u: AuthUser, requested?: string) =>
  u.role === 'OWNER' || u.role === 'ADMIN' ? (requested && requested !== 'all' ? { branchId: requested } : {}) : { branchId: u.branchId }
