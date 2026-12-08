import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { Type } from 'class-transformer'
import { ArrayMaxSize, ArrayMinSize, IsArray, IsDateString, IsInt, IsNumber, IsOptional, IsString, Length, Max, Min, ValidateNested } from 'class-validator'
import type { Prisma } from '@prisma/client'
import { PrismaService } from '../common/prisma.service'
import { CurrentUser, Public, requireMember, type AuthUser } from '../common/auth.decorators'
import { DAY, e1rm } from '../common/util'
import { BadgesService } from '../community/community.module'
import { assertCanAccessMember } from '../members/access'

export class SetDto {
  @IsInt() @Min(0) @Max(200) reps: number
  @IsNumber() @Min(0) @Max(500) kg: number
}
export class EntryDto {
  @IsString() ex: string
  @IsArray() @ArrayMaxSize(30) @ValidateNested({ each: true }) @Type(() => SetDto) sets: SetDto[]
}
export class LogWorkoutDto {
  @IsDateString() date: string
  @IsOptional() @IsString() programmeId?: string
  @IsOptional() @IsString() @Length(1, 60) dayName?: string
  @IsInt() @Min(1) @Max(300) minutes: number
  @IsArray() @ArrayMinSize(1) @ArrayMaxSize(40) @ValidateNested({ each: true }) @Type(() => EntryDto) entries: EntryDto[]
  /** Client id for idempotent offline sync. */
  @IsOptional() @IsString() @Length(1, 64) clientRef?: string
}

@Injectable()
export class WorkoutsService {
  constructor(private readonly prisma: PrismaService, private readonly badges: BadgesService) {}

  async log(u: AuthUser, dto: LogWorkoutDto) {
    const memberId = requireMember(u)
    if (dto.clientRef) {
      const existing = await this.prisma.workoutLog.findUnique({ where: { memberId_clientRef: { memberId, clientRef: dto.clientRef } } })
      if (existing) return { workout: existing, newPRs: [], newBadges: [], duplicate: true }
    }
    const date = new Date(dto.date)
    const workout = await this.prisma.workoutLog.create({
      data: { memberId, branchId: u.branchId, date, programmeId: dto.programmeId, dayName: dto.dayName, minutes: dto.minutes, entries: dto.entries as unknown as Prisma.InputJsonValue, clientRef: dto.clientRef },
    })
    const newPRs: { exerciseId: string; kg: number; reps: number; e1rm: number; previous: number | null }[] = []
    for (const e of dto.entries) {
      const best = e.sets.reduce((b, s) => (e1rm(s.kg, s.reps) > e1rm(b.kg, b.reps) ? s : b), { kg: 0, reps: 0 })
      const est = e1rm(best.kg, best.reps)
      if (!est) continue
      const pr = await this.prisma.personalRecord.findUnique({ where: { memberId_exerciseId: { memberId, exerciseId: e.ex } } })
      if (!pr || est > pr.e1rm) {
        await this.prisma.personalRecord.upsert({
          where: { memberId_exerciseId: { memberId, exerciseId: e.ex } },
          create: { memberId, exerciseId: e.ex, kg: best.kg, reps: best.reps, e1rm: est, date },
          update: { kg: best.kg, reps: best.reps, e1rm: est, date },
        })
        newPRs.push({ exerciseId: e.ex, kg: best.kg, reps: best.reps, e1rm: est, previous: pr?.e1rm ?? null })
      }
    }
    const newBadges = await this.badges.evaluate(memberId)
    return { workout, newPRs, newBadges, duplicate: false }
  }

  /** Weekly tonnage (kg × reps) and session count. */
  async stats(memberId: string, weeks: number) {
    const since = new Date(Date.now() - weeks * 7 * DAY)
    const logs = await this.prisma.workoutLog.findMany({ where: { memberId, date: { gte: since } }, orderBy: { date: 'asc' } })
    const byWeek = new Map<string, { sessions: number; volume: number; minutes: number }>()
    for (const l of logs) {
      const d = new Date(l.date)
      const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - ((d.getUTCDay() + 6) % 7)))
      const k = monday.toISOString().slice(0, 10)
      const w = byWeek.get(k) ?? { sessions: 0, volume: 0, minutes: 0 }
      w.sessions++
      w.minutes += l.minutes
      for (const e of l.entries as unknown as EntryDto[]) for (const s of e.sets) w.volume += s.kg * s.reps
      byWeek.set(k, w)
    }
    return [...byWeek.entries()].map(([week, v]) => ({ week, ...v, volume: Math.round(v.volume) }))
  }
}

@ApiTags('workouts')
@Controller()
export class WorkoutsController {
  constructor(private readonly prisma: PrismaService, private readonly svc: WorkoutsService) {}

  @Public() @Get('exercises')
  exercises(@Query('muscle') muscle?: string, @Query('q') q?: string) {
    return this.prisma.exercise.findMany({ where: { ...(muscle ? { muscle } : {}), ...(q ? { name: { contains: q, mode: 'insensitive' } } : {}) }, orderBy: { name: 'asc' } })
  }

  @Public() @Get('exercises/:id')
  async exercise(@Param('id') id: string) {
    const e = await this.prisma.exercise.findUnique({ where: { id } })
    if (!e) throw new NotFoundException()
    return e
  }

  @Public() @Get('programmes')
  programmes() {
    return this.prisma.programme.findMany({ orderBy: { perWeek: 'asc' } })
  }

  @Public() @Get('programmes/:id')
  async programme(@Param('id') id: string) {
    const p = await this.prisma.programme.findUnique({ where: { id } })
    if (!p) throw new NotFoundException()
    return p
  }

  /** Your workout history (staff: ?memberId=). */
  @ApiBearerAuth() @Get('workouts')
  async history(@CurrentUser() u: AuthUser, @Query('limit') limit = '30', @Query('memberId') memberId?: string) {
    const id = memberId ? (await assertCanAccessMember(this.prisma, u, memberId)).id : requireMember(u)
    return this.prisma.workoutLog.findMany({ where: { memberId: id }, orderBy: { date: 'desc' }, take: Math.min(500, Number(limit) || 30) })
  }

  /** Logs a session; returns any new personal records (Epley e1RM) and badges. */
  @ApiBearerAuth() @Post('workouts')
  log(@CurrentUser() u: AuthUser, @Body() dto: LogWorkoutDto) {
    return this.svc.log(u, dto)
  }

  @ApiBearerAuth() @Delete('workouts/:id')
  remove(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.prisma.workoutLog.deleteMany({ where: { id, memberId: requireMember(u) } })
  }

  @ApiBearerAuth() @Get('workouts/prs')
  async prs(@CurrentUser() u: AuthUser, @Query('memberId') memberId?: string) {
    const id = memberId ? (await assertCanAccessMember(this.prisma, u, memberId)).id : requireMember(u)
    return this.prisma.personalRecord.findMany({ where: { memberId: id }, orderBy: { e1rm: 'desc' } })
  }

  /** Last logged sets for an exercise, to pre-fill the logger. */
  @ApiBearerAuth() @Get('workouts/last/:exerciseId')
  async last(@CurrentUser() u: AuthUser, @Param('exerciseId') ex: string) {
    const logs = await this.prisma.workoutLog.findMany({ where: { memberId: requireMember(u) }, orderBy: { date: 'desc' }, take: 30 })
    for (const l of logs) {
      const e = (l.entries as unknown as EntryDto[]).find((x) => x.ex === ex)
      if (e) return { date: l.date, sets: e.sets }
    }
    return null
  }

  @ApiBearerAuth() @Get('workouts/stats')
  async stats(@CurrentUser() u: AuthUser, @Query('weeks') weeks = '8', @Query('memberId') memberId?: string) {
    const id = memberId ? (await assertCanAccessMember(this.prisma, u, memberId)).id : requireMember(u)
    return this.svc.stats(id, Math.min(52, Number(weeks) || 8))
  }
}

@Module({ controllers: [WorkoutsController], providers: [WorkoutsService] })
export class WorkoutsModule {}
