import { Body, Controller, Get, Module, Param, Post, Query } from '@nestjs/common'
import { IsDateString, IsString, MinLength } from 'class-validator'
import { PrismaService } from '../common/prisma.service'
import { branchScope, CurrentUser, Roles, type AuthUser } from '../common/auth.decorators'

class SessionNoteDto {
  @IsString() memberId: string
  @IsDateString() date: string
  @IsString() kind: string
  @IsString() @MinLength(3) notes: string
}

@Controller('trainers')
export class TrainersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(@CurrentUser() u: AuthUser, @Query('branch') branch?: string) {
    return this.prisma.trainerProfile.findMany({ where: branchScope(u, branch), include: { user: { select: { name: true } }, _count: { select: { members: true } } } })
  }

  @Roles('TRAINER') @Get(':id/members')
  members(@Param('id') id: string) {
    return this.prisma.memberProfile.findMany({ where: { trainerId: id }, include: { user: { select: { name: true, phone: true } }, body: { orderBy: { date: 'desc' }, take: 2 } } })
  }

  @Roles('TRAINER') @Post('sessions')
  logSession(@CurrentUser() u: AuthUser, @Body() dto: SessionNoteDto) {
    return this.prisma.trainerSession.create({ data: { ...dto, date: new Date(dto.date), trainerId: u.trainerId! } })
  }

  @Roles('TRAINER') @Get('me/reviews')
  pendingReviews(@CurrentUser() u: AuthUser) {
    return this.prisma.aiPlan.findMany({ where: { review: 'PENDING', member: { trainerId: u.trainerId } }, include: { member: { include: { user: { select: { name: true } } } } }, orderBy: { createdAt: 'asc' } })
  }
}

@Module({ controllers: [TrainersController] })
export class TrainersModule {}
