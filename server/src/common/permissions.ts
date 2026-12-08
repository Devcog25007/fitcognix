import type { Role } from '@prisma/client'

/**
 * Fine-grained permissions on top of the role ladder. A route marked
 * `@Permit('reports.read')` passes when the caller's role holds that permission.
 */
export type Permission =
  | 'members.read' | 'members.write' | 'members.assign'
  | 'plans.assign' | 'plans.review'
  | 'trainer.sessions'
  | 'classes.manage' | 'classes.attendance'
  | 'attendance.checkin' | 'attendance.read'
  | 'payments.offline' | 'payments.refund' | 'memberships.manage'
  | 'coupons.manage'
  | 'reports.read' | 'reports.export'
  | 'notifications.send'
  | 'ai.admin'
  | 'branches.manage' | 'staff.manage'
  | 'audit.read'

const TRAINER: Permission[] = ['members.read', 'members.write', 'plans.assign', 'plans.review', 'trainer.sessions', 'classes.attendance', 'attendance.checkin']
const FRONT_DESK: Permission[] = ['members.read', 'attendance.checkin', 'attendance.read', 'classes.attendance', 'payments.offline', 'memberships.manage']
const ADMIN: Permission[] = [
  ...new Set<Permission>([...TRAINER, ...FRONT_DESK]),
  'members.assign', 'classes.manage', 'coupons.manage', 'reports.read', 'reports.export', 'notifications.send', 'ai.admin', 'staff.manage', 'audit.read',
]
const OWNER: Permission[] = [...ADMIN, 'payments.refund', 'branches.manage']

export const ROLE_PERMISSIONS: Record<Role, ReadonlySet<Permission>> = {
  MEMBER: new Set(),
  TRAINER: new Set(TRAINER),
  FRONT_DESK: new Set(FRONT_DESK),
  ADMIN: new Set(ADMIN),
  OWNER: new Set(OWNER),
}

export const can = (role: Role, p: Permission) => ROLE_PERMISSIONS[role]?.has(p) ?? false

/** Role ladder used by @Roles(): FRONT_DESK sits beside TRAINER. */
export const RANK: Record<Role, number> = { MEMBER: 0, TRAINER: 1, FRONT_DESK: 1, ADMIN: 2, OWNER: 3 }
