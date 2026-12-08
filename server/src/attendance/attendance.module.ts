import { BadRequestException, Body, Controller, ForbiddenException, Get, Injectable, Module, Post, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { IsOptional, IsString, Matches } from 'class-validator'
import { createHmac } from 'crypto'
import { PrismaService } from '../common/prisma.service'
import { branchScope, CurrentUser, inBranchScope, Permit, requireMember, type AuthUser } from '../common/auth.decorators'
import { DAY, dateOnly, istToday } from '../common/util'
import { BadgesService } from '../community/community.module'

export class CheckinDto {
  /** Member card QR: FCX:<memberCode>:<validTill YYYY-MM-DD> */
  @IsString() @Matches(/^FCX:[A-Z0-9-]+:\d{4}-\d{2}-\d{2}$/) qr: string
  /** Branch where the scan happens (defaults to the staff member's branch). */
  @IsOptional() @IsString() branchId?: string
}
export class SelfCheckinDto {
  /** Branch door QR: FCXB:<branchCode>:<daily code> */
  @IsString() @Matches(/^FCXB:[A-Z0-9]+:[A-Za-z0-9_-]{8,}$/) code: string
}

const doorCode = (branchCode: string, day: string) =>
  createHmac('sha256', process.env.JWT_SECRET ?? 'change-me-in-env').update(`door:${branchCode}:${day}`).digest('base64url').slice(0, 12)

@Injectable()
export class AttendanceService {
  constructor(private readonly prisma: PrismaService, private readonly badges: BadgesService) {}

  async checkin(memberId: string, branchId: string, source: string) {
    const member = await this.prisma.memberProfile.findUnique({ where: { id: memberId }, include: { user: { select: { name: true } } } })
    if (!member) throw new BadRequestException('Unknown member')
    const m = await this.prisma.membership.findFirst({ where: { memberId, status: { in: ['ACTIVE', 'FROZEN'] }, endsOn: { gte: new Date() } }, orderBy: { endsOn: 'desc' } })
    if (!m) throw new ForbiddenException(`${member.user.name}: membership expired — renew at the desk or in the app`)
    if (m.status === 'FROZEN') throw new ForbiddenException(`${member.user.name}: membership is frozen — resume it first`)
    const since = new Date(Date.now() - 4 * 3600_000)
    const recent = await this.prisma.attendance.findFirst({ where: { memberId, checkedIn: { gte: since } } })
    if (recent) return { ok: true, duplicate: true, at: recent.checkedIn, name: member.user.name, memberCode: member.memberCode, doctorFlag: member.doctorFlag, endsOn: m.endsOn, newBadges: [] as string[] }
    const row = await this.prisma.attendance.create({ data: { memberId, branchId, source } })
    const newBadges = await this.badges.evaluate(memberId)
    const daysLeft = Math.ceil((m.endsOn.getTime() - Date.now()) / DAY)
    return { ok: true, duplicate: false, at: row.checkedIn, name: member.user.name, memberCode: member.memberCode, doctorFlag: member.doctorFlag, endsOn: m.endsOn, daysLeft, newBadges }
  }
}

@ApiTags('attendance')
@ApiBearerAuth()
@Controller('attendance')
export class AttendanceController {
  constructor(private readonly prisma: PrismaService, private readonly svc: AttendanceService) {}

  /** Front-desk scanner posts the member card QR. Duplicate scans within 4 h are ignored. */
  @Permit('attendance.checkin') @Post('checkin')
  async checkin(@CurrentUser() u: AuthUser, @Body() dto: CheckinDto) {
    const [, code] = dto.qr.split(':')
    const member = await this.prisma.memberProfile.findUnique({ where: { memberCode: code } })
    if (!member) throw new BadRequestException('Unknown member card')
    const branchId = dto.branchId ?? u.branchId
    if (!inBranchScope(u, branchId)) throw new ForbiddenException()
    return this.svc.checkin(member.id, branchId, 'qr')
  }

  /** Today's door QR for a branch (print or show on the desk tablet; rotates daily). */
  @Permit('attendance.checkin') @Get('door-code')
  async door(@CurrentUser() u: AuthUser, @Query('branch') branch?: string) {
    const b = await this.prisma.branch.findUniqueOrThrow({ where: { id: branch ?? u.branchId } })
    if (!inBranchScope(u, b.id)) throw new ForbiddenException()
    return { branch: b.name, code: `FCXB:${b.code}:${doorCode(b.code, istToday())}`, validFor: istToday() }
  }

  /** Member scans the branch door QR with the app. */
  @Post('self')
  async self(@CurrentUser() u: AuthUser, @Body() dto: SelfCheckinDto) {
    const memberId = requireMember(u)
    const [, branchCode, c] = dto.code.split(':')
    if (c !== doorCode(branchCode, istToday())) throw new BadRequestException('This code has expired — scan the one at the desk')
    const b = await this.prisma.branch.findUnique({ where: { code: branchCode } })
    if (!b) throw new BadRequestException('Unknown branch')
    return this.svc.checkin(memberId, b.id, 'door-qr')
  }

  @Get('mine')
  mine(@CurrentUser() u: AuthUser, @Query('days') days = '90') {
    return this.prisma.attendance.findMany({ where: { memberId: requireMember(u), checkedIn: { gte: new Date(Date.now() - Number(days) * DAY) } }, orderBy: { checkedIn: 'desc' } })
  }

  @Permit('attendance.read') @Get('today')
  today(@CurrentUser() u: AuthUser, @Query('branch') branch?: string) {
    return this.prisma.attendance.findMany({
      where: { ...branchScope(u, branch), checkedIn: { gte: new Date(dateOnly(istToday()).getTime() - 5.5 * 3600_000) } },
      include: { member: { select: { memberCode: true, doctorFlag: true, user: { select: { name: true } } } } },
      orderBy: { checkedIn: 'desc' },
    })
  }

  @Permit('attendance.read') @Get('daily')
  async daily(@CurrentUser() u: AuthUser, @Query('branch') branch?: string, @Query('days') days = '30') {
    const from = new Date(Date.now() - Number(days) * DAY)
    const rows = await this.prisma.attendance.findMany({ where: { ...branchScope(u, branch), checkedIn: { gte: from } }, select: { checkedIn: true } })
    const byDay: Record<string, number> = {}
    for (const r of rows) {
      const d = istToday(r.checkedIn)
      byDay[d] = (byDay[d] ?? 0) + 1
    }
    return byDay
  }
}

@Module({ controllers: [AttendanceController], providers: [AttendanceService] })
export class AttendanceModule {}
