import { Body, Controller, Get, Module, Post } from '@nestjs/common'
import { IsDateString, IsNumber, IsOptional, Max, Min } from 'class-validator'
import { PrismaService } from '../common/prisma.service'
import { CurrentUser, type AuthUser } from '../common/auth.decorators'

class MetricDto {
  @IsDateString() date: string
  @IsNumber() @Min(25) @Max(300) weightKg: number
  @IsOptional() @IsNumber() waistCm?: number
  @IsOptional() @IsNumber() neckCm?: number
  @IsOptional() @IsNumber() hipCm?: number
  @IsOptional() @IsNumber() chestCm?: number
  @IsOptional() @IsNumber() armCm?: number
  @IsOptional() @IsNumber() thighCm?: number
}

/** US Navy body-fat estimate, centimetres. */
export function navyBodyFat(gender: string, heightCm: number, waist: number, neck: number, hip?: number) {
  if (gender === 'female') {
    if (!hip) return null
    return 495 / (1.29579 - 0.35004 * Math.log10(waist + hip - neck) + 0.221 * Math.log10(heightCm)) - 450
  }
  return 495 / (1.0324 - 0.19077 * Math.log10(waist - neck) + 0.15456 * Math.log10(heightCm)) - 450
}

@Controller('progress')
export class ProgressController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(@CurrentUser() u: AuthUser) {
    return this.prisma.bodyMetric.findMany({ where: { memberId: u.memberId }, orderBy: { date: 'asc' } })
  }

  @Post()
  async add(@CurrentUser() u: AuthUser, @Body() dto: MetricDto) {
    const m = await this.prisma.memberProfile.findUniqueOrThrow({ where: { id: u.memberId } })
    const bf = dto.waistCm && dto.neckCm ? navyBodyFat(m.gender, m.heightCm, dto.waistCm, dto.neckCm, dto.hipCm) : null
    const date = new Date(dto.date)
    const data = { ...dto, date, bodyFatPct: bf ? Math.round(bf * 10) / 10 : null }
    return this.prisma.bodyMetric.upsert({ where: { memberId_date: { memberId: m.id, date } }, create: { ...data, memberId: m.id }, update: data })
  }
}

@Module({ controllers: [ProgressController] })
export class ProgressModule {}
