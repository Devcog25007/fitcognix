import { Body, Controller, Get, Module, Post, Query } from '@nestjs/common'
import { Type } from 'class-transformer'
import { ArrayMinSize, IsArray, IsDateString, IsInt, IsNumber, IsOptional, IsString, Max, Min, ValidateNested } from 'class-validator'
import { PrismaService } from '../common/prisma.service'
import { CurrentUser, type AuthUser } from '../common/auth.decorators'

class SetDto {
  @IsInt() @Min(0) @Max(100) reps: number
  @IsNumber() @Min(0) @Max(500) kg: number
}
class EntryDto {
  @IsString() ex: string
  @IsArray() @ValidateNested({ each: true }) @Type(() => SetDto) sets: SetDto[]
}
class LogDto {
  @IsDateString() date: string
  @IsOptional() @IsString() programmeId?: string
  @IsOptional() @IsString() dayName?: string
  @IsInt() @Min(1) @Max(300) minutes: number
  @IsArray() @ArrayMinSize(1) @ValidateNested({ each: true }) @Type(() => EntryDto) entries: EntryDto[]
}

@Controller()
export class WorkoutsController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('exercises')
  exercises(@Query('muscle') muscle?: string) {
    return this.prisma.exercise.findMany({ where: muscle ? { muscle } : {}, orderBy: { name: 'asc' } })
  }

  @Get('programmes')
  programmes() {
    return this.prisma.programme.findMany()
  }

  @Get('workouts')
  history(@CurrentUser() u: AuthUser, @Query('limit') limit = '30') {
    return this.prisma.workoutLog.findMany({ where: { memberId: u.memberId }, orderBy: { date: 'desc' }, take: Math.min(200, Number(limit)) })
  }

  @Post('workouts')
  log(@CurrentUser() u: AuthUser, @Body() dto: LogDto) {
    return this.prisma.workoutLog.create({
      data: { memberId: u.memberId!, branchId: u.branchId, date: new Date(dto.date), programmeId: dto.programmeId, dayName: dto.dayName, minutes: dto.minutes, entries: dto.entries as unknown as object },
    })
  }
}

@Module({ controllers: [WorkoutsController] })
export class WorkoutsModule {}
