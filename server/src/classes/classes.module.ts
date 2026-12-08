import { BadRequestException, Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, Post, Query } from '@nestjs/common'
import { IsDateString, IsInt, IsString, Max, Min } from 'class-validator'
import { PrismaService } from '../common/prisma.service'
import { branchScope, CurrentUser, Roles, type AuthUser } from '../common/auth.decorators'

class CreateSessionDto {
  @IsString() trainerId: string
  @IsString() type: string
  @IsString() title: string
  @IsString() room: string
  @IsDateString() startsAt: string
  @IsInt() @Min(15) @Max(180) minutes: number
  @IsInt() @Min(1) @Max(100) capacity: number
}

@Injectable()
export class BookingService {
  constructor(private readonly prisma: PrismaService) {}

  book(sessionId: string, memberId: string) {
    return this.prisma.$transaction(async (tx) => {
      const s = await tx.classSession.findUnique({ where: { id: sessionId } })
      if (!s || s.cancelled) throw new NotFoundException('Class not found')
      if (s.startsAt.getTime() < Date.now()) throw new BadRequestException('Class already started')
      const existing = await tx.booking.findUnique({ where: { sessionId_memberId: { sessionId, memberId } } })
      if (existing && existing.status !== 'CANCELLED') return existing
      const booked = await tx.booking.count({ where: { sessionId, status: 'BOOKED' } })
      const waitlisted = await tx.booking.count({ where: { sessionId, status: 'WAITLISTED' } })
      const data = booked < s.capacity ? { status: 'BOOKED' as const, waitlistPos: null } : { status: 'WAITLISTED' as const, waitlistPos: waitlisted + 1 }
      return tx.booking.upsert({ where: { sessionId_memberId: { sessionId, memberId } }, create: { sessionId, memberId, ...data }, update: data })
    }, { isolationLevel: 'Serializable' })
  }

  /** Cancels and promotes the first waitlisted member into the freed seat. */
  cancel(sessionId: string, memberId: string) {
    return this.prisma.$transaction(async (tx) => {
      const b = await tx.booking.findUnique({ where: { sessionId_memberId: { sessionId, memberId } } })
      if (!b || b.status === 'CANCELLED') throw new NotFoundException('No booking')
      await tx.booking.update({ where: { id: b.id }, data: { status: 'CANCELLED', waitlistPos: null } })
      if (b.status !== 'BOOKED') return { cancelled: true, promoted: null }
      const next = await tx.booking.findFirst({ where: { sessionId, status: 'WAITLISTED' }, orderBy: { waitlistPos: 'asc' } })
      if (next) {
        await tx.booking.update({ where: { id: next.id }, data: { status: 'BOOKED', waitlistPos: null } })
        await tx.booking.updateMany({ where: { sessionId, status: 'WAITLISTED' }, data: { waitlistPos: { decrement: 1 } } })
      }
      return { cancelled: true, promoted: next?.memberId ?? null }
    }, { isolationLevel: 'Serializable' })
  }
}

@Controller('classes')
export class ClassesController {
  constructor(private readonly prisma: PrismaService, private readonly bookings: BookingService) {}

  @Get()
  week(@CurrentUser() u: AuthUser, @Query('from') from?: string, @Query('branch') branch?: string) {
    const start = from ? new Date(from) : new Date()
    const end = new Date(start.getTime() + 7 * 86400000)
    return this.prisma.classSession.findMany({
      where: { ...branchScope(u, branch), startsAt: { gte: start, lt: end }, cancelled: false },
      include: { trainer: { include: { user: { select: { name: true } } } }, _count: { select: { bookings: { where: { status: 'BOOKED' } } } } },
      orderBy: { startsAt: 'asc' },
    })
  }

  @Roles('ADMIN') @Post()
  create(@CurrentUser() u: AuthUser, @Body() dto: CreateSessionDto) {
    return this.prisma.classSession.create({ data: { ...dto, startsAt: new Date(dto.startsAt), branchId: u.branchId } })
  }

  @Post(':id/book')
  book(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.bookings.book(id, u.memberId!)
  }

  @Delete(':id/book')
  cancel(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.bookings.cancel(id, u.memberId!)
  }
}

@Module({ controllers: [ClassesController], providers: [BookingService] })
export class ClassesModule {}
