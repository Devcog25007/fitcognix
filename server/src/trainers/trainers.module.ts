import { BadRequestException, Body, Controller, ForbiddenException, Get, Module, NotFoundException, Param, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { IsArray, IsDateString, IsIn, IsInt, IsOptional, IsString, Length, Max, Min, MinLength } from 'class-validator'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../common/prisma.service'
import { AuditService } from '../common/audit.service'
import { branchScope, CurrentUser, inBranchScope, Permit, type AuthUser } from '../common/auth.decorators'
import { DAY } from '../common/util'
import { NotificationsService } from '../notifications/notifications.module'
import { assertCanAccessMember } from '../members/access'

export class SessionNoteDto {
  @IsString() memberId: string
  @IsDateString() date: string
  @IsIn(['PT', 'Assessment', 'Check-in', 'Diet review', 'Other']) kind: string
  @IsString() @MinLength(3) notes: string
}
export class AssignTrainerDto {
  @IsString() memberId: string
  @IsString() trainerId: string
}
export class AssignProgrammeDto {
  @IsString() programmeId: string
}
export class TargetsDto {
  @IsOptional() @IsInt() @Min(1200) @Max(5000) targetKcal?: number
  @IsOptional() @IsInt() @Min(30) @Max(300) targetProtein?: number
  @IsOptional() @IsInt() @Min(4) @Max(20) waterGoal?: number
}
export class AssignMealPlanDto {
  @IsString() @Length(3, 80) title: string
  /** [{ day: 'Monday', meals: [{ slot: 'BREAKFAST', foodId: 'idli', qty: 1 }] }] */
  @IsArray() days: unknown[]
  @IsOptional() @IsInt() @Min(1200) @Max(5000) targetKcal?: number
}

@ApiTags('trainers')
@ApiBearerAuth()
@Controller('trainers')
export class TrainersController {
  constructor(private readonly prisma: PrismaService, private readonly notify: NotificationsService, private readonly audit: AuditService) {}

  @Get()
  list(@CurrentUser() u: AuthUser, @Query('branch') branch?: string) {
    const scope = u.role === 'MEMBER' || u.role === 'TRAINER' ? (branch && branch !== 'all' ? { branchId: branch } : {}) : branchScope(u, branch)
    return this.prisma.trainerProfile.findMany({ where: scope, include: { user: { select: { name: true } }, _count: { select: { members: true } } }, orderBy: { rating: 'desc' } })
  }

  /** The signed-in trainer's members with latest weight, last visit and membership end. */
  @Permit('trainer.sessions') @Get('me/members')
  mine(@CurrentUser() u: AuthUser) {
    if (!u.trainerId) throw new ForbiddenException('No trainer profile')
    return this.members(u, u.trainerId)
  }

  @Permit('members.read') @Get(':id/members')
  async members(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    if (u.role === 'TRAINER' && id !== u.trainerId) throw new ForbiddenException()
    return this.prisma.memberProfile.findMany({
      where: { trainerId: id },
      include: {
        user: { select: { name: true, phone: true } },
        body: { orderBy: { date: 'desc' }, take: 2 },
        attendance: { orderBy: { checkedIn: 'desc' }, take: 1 },
        memberships: { orderBy: { endsOn: 'desc' }, take: 1 },
        aiPlans: { where: { review: 'PENDING' }, select: { id: true } },
      },
      orderBy: { user: { name: 'asc' } },
    })
  }

  /** Admin: assign or change a member's trainer. */
  @Permit('members.assign') @Post('assign')
  async assign(@CurrentUser() u: AuthUser, @Body() dto: AssignTrainerDto) {
    const [m, t] = await Promise.all([
      this.prisma.memberProfile.findUnique({ where: { id: dto.memberId } }),
      this.prisma.trainerProfile.findUnique({ where: { id: dto.trainerId }, include: { user: { select: { name: true } } } }),
    ])
    if (!m || !t) throw new NotFoundException()
    if (!inBranchScope(u, m.branchId)) throw new ForbiddenException()
    const row = await this.prisma.memberProfile.update({ where: { id: m.id }, data: { trainerId: t.id } })
    await this.notify.notify(m.userId, { template: 'trainer_assigned', title: 'Meet your trainer', body: `${t.user.name} (${t.speciality}) is now your trainer.`, params: [t.user.name] })
    await this.audit.record(u, 'trainer.assign', 'MemberProfile', m.id, { trainerId: t.id, previous: m.trainerId })
    return row
  }

  @Permit('plans.assign') @Post('members/:memberId/programme')
  async programme(@CurrentUser() u: AuthUser, @Param('memberId') memberId: string, @Body() dto: AssignProgrammeDto) {
    const m = await assertCanAccessMember(this.prisma, u, memberId, { write: true })
    const p = await this.prisma.programme.findUnique({ where: { id: dto.programmeId } })
    if (!p) throw new NotFoundException('Programme not found')
    const row = await this.prisma.memberProfile.update({ where: { id: memberId }, data: { programmeId: p.id } })
    await this.notify.notify(m.userId, { template: 'programme_assigned', title: 'New programme', body: `Your trainer set you on ${p.name} (${p.perWeek}×/week).`, params: [p.name] })
    return row
  }

  @Permit('plans.assign') @Post('members/:memberId/targets')
  async targets(@CurrentUser() u: AuthUser, @Param('memberId') memberId: string, @Body() dto: TargetsDto) {
    await assertCanAccessMember(this.prisma, u, memberId, { write: true })
    return this.prisma.memberProfile.update({ where: { id: memberId }, data: dto })
  }

  /** Assign a meal plan; earlier active plans are retired. */
  @Permit('plans.assign') @Post('members/:memberId/meal-plan')
  async mealPlan(@CurrentUser() u: AuthUser, @Param('memberId') memberId: string, @Body() dto: AssignMealPlanDto) {
    const m = await assertCanAccessMember(this.prisma, u, memberId, { write: true })
    if (!dto.days.length) throw new BadRequestException('Add at least one day')
    await this.prisma.mealPlan.updateMany({ where: { memberId, active: true }, data: { active: false } })
    const row = await this.prisma.mealPlan.create({ data: { memberId, title: dto.title, days: dto.days as Prisma.InputJsonValue, targetKcal: dto.targetKcal, source: 'trainer', createdById: u.sub } })
    await this.notify.notify(m.userId, { template: 'meal_plan_assigned', title: 'New meal plan', body: `Your trainer shared "${dto.title}".`, params: [dto.title] })
    return row
  }

  @Permit('trainer.sessions') @Post('sessions')
  async logSession(@CurrentUser() u: AuthUser, @Body() dto: SessionNoteDto) {
    if (!u.trainerId) throw new ForbiddenException('No trainer profile')
    await assertCanAccessMember(this.prisma, u, dto.memberId)
    return this.prisma.trainerSession.create({ data: { ...dto, date: new Date(dto.date), trainerId: u.trainerId } })
  }

  @Permit('trainer.sessions') @Get('me/sessions')
  sessions(@CurrentUser() u: AuthUser, @Query('days') days = '30') {
    return this.prisma.trainerSession.findMany({ where: { trainerId: u.trainerId, date: { gte: new Date(Date.now() - Number(days) * DAY) } }, include: { member: { select: { user: { select: { name: true } } } } }, orderBy: { date: 'desc' } })
  }

  /** AI plans waiting for this trainer's review. */
  @Permit('plans.review') @Get('me/reviews')
  pendingReviews(@CurrentUser() u: AuthUser) {
    const where: Prisma.AiPlanWhereInput = { review: 'PENDING', ...(u.role === 'TRAINER' ? { member: { trainerId: u.trainerId } } : { member: { ...branchScope(u) } }) }
    return this.prisma.aiPlan.findMany({ where, include: { member: { include: { user: { select: { name: true } } } } }, orderBy: { createdAt: 'asc' } })
  }

  /** Coach questions that tripped the safety layer (chest pain, injury, pregnancy…) from this trainer's members, last 30 days. */
  @Permit('plans.review') @Get('me/flags')
  async flags(@CurrentUser() u: AuthUser) {
    const members = await this.prisma.memberProfile.findMany({ where: u.role === 'TRAINER' ? { trainerId: u.trainerId } : branchScope(u), select: { userId: true, id: true, user: { select: { name: true } } } })
    const byUser = new Map(members.map((m) => [m.userId, m]))
    const rows = await this.prisma.aiCallLog.findMany({ where: { userId: { in: [...byUser.keys()] }, flags: { isEmpty: false }, createdAt: { gte: new Date(Date.now() - 30 * DAY) } }, orderBy: { createdAt: 'desc' }, take: 200 })
    return rows.map((r) => ({ at: r.createdAt, flags: r.flags, memberId: byUser.get(r.userId!)?.id, name: byUser.get(r.userId!)?.user.name }))
  }
}

@Module({ controllers: [TrainersController] })
export class TrainersModule {}
