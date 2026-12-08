import { Body, Controller, Delete, Get, Global, Injectable, Logger, Module, Param, Patch, Post, Query } from '@nestjs/common'
import { Cron } from '@nestjs/schedule'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, Length } from 'class-validator'
import type { NotifyChannel, Prisma } from '@prisma/client'
import { PrismaService } from '../common/prisma.service'
import { AuditService } from '../common/audit.service'
import { branchScope, CurrentUser, Permit, type AuthUser } from '../common/auth.decorators'
import { DAY, istToday, dateOnly } from '../common/util'
import { ConsoleChannel, FcmChannel, WhatsAppChannel, type Channel } from './channels'

export class DeviceDto {
  @IsString() @Length(10, 4096) token: string
  @IsIn(['android', 'ios', 'web']) platform: 'android' | 'ios' | 'web'
}
export class BroadcastDto {
  @IsString() @Length(2, 80) title: string
  @IsString() @Length(2, 500) body: string
  @IsOptional() @IsArray() @ArrayMaxSize(1000) @IsString({ each: true }) userIds?: string[]
  /** Branch id or "all"; ignored when userIds is given. */
  @IsOptional() @IsString() branch?: string
}

export interface NotifyInput {
  template: string
  title: string
  body: string
  params?: string[]
  data?: Record<string, string>
  /** Same key never sends twice per channel (used by scheduled jobs). */
  dedupeKey?: string
}

@Injectable()
export class NotificationsService {
  private readonly log = new Logger('Notify')
  private readonly all: Channel[] = [new FcmChannel(), new WhatsAppChannel(), new ConsoleChannel((s) => this.log.log(s))]
  constructor(private readonly prisma: PrismaService) {}

  /** Channels switched on in NOTIFY_CHANNELS and configured with credentials. */
  enabled(): Channel[] {
    const want = (process.env.NOTIFY_CHANNELS ?? 'console').split(',').map((s) => s.trim().toUpperCase().replace(/^FCM$/, 'PUSH'))
    return this.all.filter((c) => want.includes(c.id) && c.configured())
  }

  status() {
    return this.all.map((c) => ({ id: c.id, configured: c.configured(), enabled: this.enabled().includes(c) }))
  }

  async notify(userId: string, n: NotifyInput) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: { devices: true, consents: { where: { kind: 'WHATSAPP' }, orderBy: { createdAt: 'desc' }, take: 1 } } })
    if (!user) return []
    const results: { channel: string; status: string; error?: string }[] = []
    for (const ch of this.enabled()) {
      if (ch.id === 'WHATSAPP' && user.consents[0]?.granted !== true) {
        results.push({ channel: ch.id, status: 'SKIPPED', error: 'no WhatsApp opt-in' })
        continue
      }
      const dedupeKey = n.dedupeKey ? `${n.dedupeKey}:${ch.id}` : undefined
      let row
      try {
        row = await this.prisma.notification.create({
          data: { userId, channel: ch.id as NotifyChannel, template: n.template, title: n.title, body: n.body, data: (n.data ?? {}) as Prisma.InputJsonValue, dedupeKey },
        })
      } catch {
        results.push({ channel: ch.id, status: 'DUPLICATE' })
        continue
      }
      try {
        const r = await ch.send({ to: { phone: user.phone, email: user.email, tokens: user.devices.map((d) => d.token), lang: user.lang, name: user.name }, template: n.template, title: n.title, body: n.body, params: n.params, data: n.data })
        const status = r.ok ? 'SENT' : r.skipped ? 'SKIPPED' : 'FAILED'
        await this.prisma.notification.update({ where: { id: row.id }, data: { status, provider: r.provider, error: r.error ?? r.skipped, sentAt: r.ok ? new Date() : null } })
        results.push({ channel: ch.id, status, error: r.error ?? r.skipped })
      } catch (e) {
        await this.prisma.notification.update({ where: { id: row.id }, data: { status: 'FAILED', error: (e as Error).message.slice(0, 300) } })
        results.push({ channel: ch.id, status: 'FAILED', error: (e as Error).message })
      }
    }
    return results
  }

  /** Daily at 10:00 IST: reminders 7, 3, 1 and 0 days before expiry, and a win-back 3 days after. */
  @Cron('0 0 10 * * *', { name: 'renewal-reminders', timeZone: 'Asia/Kolkata', disabled: process.env.JOBS_ENABLED === 'false' })
  async renewalReminders(today = istToday()) {
    const base = dateOnly(today).getTime()
    let sent = 0
    for (const d of [7, 3, 1, 0, -3]) {
      const from = new Date(base + d * DAY)
      const to = new Date(from.getTime() + DAY)
      const due = await this.prisma.membership.findMany({
        where: { endsOn: { gte: from, lt: to }, status: d < 0 ? { in: ['ACTIVE', 'EXPIRED'] } : 'ACTIVE' },
        include: { plan: true, member: { include: { user: true } } },
      })
      for (const m of due) {
        // skip members who already renewed (a later membership exists)
        const later = await this.prisma.membership.count({ where: { memberId: m.memberId, startsOn: { gte: m.endsOn }, status: { in: ['ACTIVE', 'PENDING'] } } })
        if (later) continue
        const end = m.endsOn.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })
        const name = m.member.user.name.split(' ')[0]
        const body = d > 0 ? `Hi ${name}, your ${m.plan.name} membership ends on ${end} (${d} day${d > 1 ? 's' : ''}). Renew in the app to keep your streak going.`
          : d === 0 ? `Hi ${name}, your ${m.plan.name} membership ends today. Renew in the app to keep training without a break.`
          : `Hi ${name}, we miss you at FitCognix! Your membership ended on ${end}. Renew in the app — your plan and progress are waiting.`
        const r = await this.notify(m.member.userId, {
          template: d < 0 ? 'winback' : 'renewal_reminder', title: d < 0 ? 'Come back to FitCognix' : 'Membership renewal', body,
          params: [name, m.plan.name, end], data: { membershipId: m.id, daysLeft: String(d) }, dedupeKey: `renewal:${m.id}:${d}`,
        })
        if (r.some((x) => x.status === 'SENT')) sent++
      }
    }
    // flip lapsed memberships to EXPIRED
    const expired = await this.prisma.membership.updateMany({ where: { status: 'ACTIVE', endsOn: { lt: new Date(base) } }, data: { status: 'EXPIRED' } })
    this.log.log(`renewal job ${today}: ${sent} reminders, ${expired.count} memberships expired`)
    return { date: today, reminded: sent, expired: expired.count }
  }
}

@ApiTags('notifications')
@ApiBearerAuth()
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly prisma: PrismaService, private readonly svc: NotificationsService, private readonly audit: AuditService) {}

  @Get()
  mine(@CurrentUser() u: AuthUser, @Query('limit') limit = '50') {
    return this.prisma.notification.findMany({ where: { userId: u.sub }, orderBy: { createdAt: 'desc' }, take: Math.min(200, Number(limit) || 50) })
  }

  @Patch(':id/read')
  read(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.prisma.notification.updateMany({ where: { id, userId: u.sub }, data: { readAt: new Date() } })
  }

  /** Registers an FCM device token from the mobile or web app. */
  @Post('devices')
  device(@CurrentUser() u: AuthUser, @Body() dto: DeviceDto) {
    return this.prisma.deviceToken.upsert({ where: { token: dto.token }, create: { ...dto, userId: u.sub }, update: { userId: u.sub, platform: dto.platform } })
  }

  @Delete('devices/:token')
  removeDevice(@CurrentUser() u: AuthUser, @Param('token') token: string) {
    return this.prisma.deviceToken.deleteMany({ where: { token, userId: u.sub } })
  }

  @Permit('notifications.send') @Get('channels')
  channels() {
    return this.svc.status()
  }

  @Permit('notifications.send') @Post('broadcast')
  async broadcast(@CurrentUser() u: AuthUser, @Body() dto: BroadcastDto) {
    const users = dto.userIds?.length
      ? await this.prisma.user.findMany({ where: { id: { in: dto.userIds }, ...branchScope(u) }, select: { id: true } })
      : await this.prisma.user.findMany({ where: { role: 'MEMBER', active: true, ...branchScope(u, dto.branch) }, select: { id: true } })
    for (const x of users) await this.svc.notify(x.id, { template: 'announcement', title: dto.title, body: dto.body, params: [dto.body] })
    await this.audit.record(u, 'notifications.broadcast', undefined, undefined, { count: users.length, title: dto.title })
    return { queued: users.length }
  }

  @Permit('notifications.send') @Post('jobs/renewals/run')
  run() {
    return this.svc.renewalReminders()
  }
}

@Global()
@Module({ controllers: [NotificationsController], providers: [NotificationsService], exports: [NotificationsService] })
export class NotificationsModule {}
