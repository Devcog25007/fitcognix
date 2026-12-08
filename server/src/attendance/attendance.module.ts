import { BadRequestException, Body, Controller, ForbiddenException, Get, Module, Post, Query } from '@nestjs/common'
import { IsString, Matches } from 'class-validator'
import { PrismaService } from '../common/prisma.service'
import { branchScope, CurrentUser, Roles, type AuthUser } from '../common/auth.decorators'

class CheckinDto {
  @IsString() @Matches(/^FCX:[A-Z0-9-]+:\d{4}-\d{2}-\d{2}$/) qr: string
}

@Controller('attendance')
export class AttendanceController {
  constructor(private readonly prisma: PrismaService) {}

  /** Front-desk scanner posts the member card QR (FCX:<memberCode>:<validTill>). */
  @Roles('TRAINER') @Post('checkin')
  async checkin(@CurrentUser() u: AuthUser, @Body() dto: CheckinDto) {
    const [, code] = dto.qr.split(':')
    const member = await this.prisma.memberProfile.findUnique({ where: { memberCode: code }, include: { user: { select: { name: true } } } })
    if (!member) throw new BadRequestException('Unknown member card')
    const active = await this.prisma.membership.findFirst({ where: { memberId: member.id, status: 'ACTIVE', endsOn: { gte: new Date() } } })
    if (!active) throw new ForbiddenException(`${member.user.name}: membership expired or frozen`)
    const since = new Date(Date.now() - 4 * 3600000)
    const recent = await this.prisma.attendance.findFirst({ where: { memberId: member.id, checkedIn: { gte: since } } })
    if (recent) return { duplicate: true, at: recent.checkedIn, name: member.user.name }
    const row = await this.prisma.attendance.create({ data: { memberId: member.id, branchId: u.branchId } })
    return { ok: true, at: row.checkedIn, name: member.user.name, doctorFlag: member.doctorFlag }
  }

  @Roles('ADMIN') @Get('daily')
  async daily(@CurrentUser() u: AuthUser, @Query('branch') branch?: string, @Query('days') days = '30') {
    const from = new Date(Date.now() - Number(days) * 86400000)
    const rows = await this.prisma.attendance.findMany({ where: { ...branchScope(u, branch), checkedIn: { gte: from } }, select: { checkedIn: true } })
    const byDay: Record<string, number> = {}
    for (const r of rows) {
      const d = r.checkedIn.toISOString().slice(0, 10)
      byDay[d] = (byDay[d] ?? 0) + 1
    }
    return byDay
  }
}

@Module({ controllers: [AttendanceController] })
export class AttendanceModule {}
