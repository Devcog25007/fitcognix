import { Body, Controller, ForbiddenException, Get, Module, NotFoundException, Param, Patch, Query } from '@nestjs/common'
import { IsIn, IsInt, IsOptional, IsString, Max, Min } from 'class-validator'
import { PrismaService } from '../common/prisma.service'
import { branchScope, CurrentUser, Roles, type AuthUser } from '../common/auth.decorators'

class UpdateMemberDto {
  @IsOptional() @IsIn(['FAT_LOSS', 'WEIGHT_GAIN', 'STRENGTH', 'BODYBUILDING', 'TRANSFORMATION', 'GENERAL']) goal?: 'FAT_LOSS' | 'WEIGHT_GAIN' | 'STRENGTH' | 'BODYBUILDING' | 'TRANSFORMATION' | 'GENERAL'
  @IsOptional() @IsInt() @Min(1200) @Max(5000) targetKcal?: number
  @IsOptional() @IsInt() @Min(30) @Max(300) targetProtein?: number
  @IsOptional() @IsString() trainerId?: string
  @IsOptional() @IsString() programmeId?: string
}

@Controller('members')
export class MembersController {
  constructor(private readonly prisma: PrismaService) {}

  @Roles('TRAINER') @Get()
  async list(@CurrentUser() u: AuthUser, @Query('branch') branch?: string, @Query('inactiveDays') inactiveDays?: string) {
    const where: Record<string, unknown> = { ...branchScope(u, branch) }
    if (u.role === 'TRAINER') where.trainerId = u.trainerId
    const members = await this.prisma.memberProfile.findMany({
      where,
      include: { user: { select: { name: true, phone: true } }, memberships: { orderBy: { endsOn: 'desc' }, take: 1 }, attendance: { orderBy: { checkedIn: 'desc' }, take: 1 } },
      orderBy: { user: { name: 'asc' } },
    })
    if (!inactiveDays) return members
    const cutoff = Date.now() - Number(inactiveDays) * 86400000
    return members.filter((m) => !m.attendance[0] || m.attendance[0].checkedIn.getTime() < cutoff)
  }

  @Get('me')
  me(@CurrentUser() u: AuthUser) {
    return this.get(u, u.memberId ?? '')
  }

  @Get(':id')
  async get(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    const m = await this.prisma.memberProfile.findUnique({ where: { id }, include: { user: true, memberships: { include: { plan: true } }, body: { orderBy: { date: 'asc' } } } })
    if (!m) throw new NotFoundException()
    if (u.role === 'MEMBER' && u.memberId !== id) throw new ForbiddenException()
    if (u.role === 'TRAINER' && m.trainerId !== u.trainerId) throw new ForbiddenException()
    return m
  }

  @Roles('TRAINER') @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateMemberDto) {
    return this.prisma.memberProfile.update({ where: { id }, data: dto })
  }
}

@Module({ controllers: [MembersController] })
export class MembersModule {}
