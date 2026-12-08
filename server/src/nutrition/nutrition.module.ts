import { Body, Controller, Delete, Get, Module, Param, Post, Put, Query } from '@nestjs/common'
import { IsDateString, IsIn, IsInt, IsNumber, IsString, Max, Min } from 'class-validator'
import { PrismaService } from '../common/prisma.service'
import { CurrentUser, type AuthUser } from '../common/auth.decorators'

class MealDto {
  @IsDateString() date: string
  @IsIn(['BREAKFAST', 'LUNCH', 'SNACK', 'DINNER']) slot: 'BREAKFAST' | 'LUNCH' | 'SNACK' | 'DINNER'
  @IsString() foodId: string
  @IsNumber() @Min(0.25) @Max(20) qty: number
}
class WaterDto {
  @IsDateString() date: string
  @IsInt() @Min(0) @Max(30) glasses: number
}

@Controller()
export class NutritionController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('foods')
  foods(@Query('diet') diet?: 'VEGAN' | 'VEG' | 'EGG' | 'NONVEG', @Query('q') q?: string) {
    const dietIn = diet === 'VEGAN' ? ['VEGAN'] : diet === 'VEG' ? ['VEGAN', 'VEG'] : diet === 'EGG' ? ['VEGAN', 'VEG', 'EGG'] : undefined
    return this.prisma.food.findMany({
      where: { ...(dietIn ? { diet: { in: dietIn as ('VEGAN' | 'VEG' | 'EGG')[] } } : {}), ...(q ? { name: { contains: q, mode: 'insensitive' } } : {}) },
      orderBy: { name: 'asc' },
    })
  }

  @Get('meals')
  day(@CurrentUser() u: AuthUser, @Query('date') date: string) {
    return this.prisma.mealLog.findMany({ where: { memberId: u.memberId, date: new Date(date) } })
  }

  @Post('meals')
  add(@CurrentUser() u: AuthUser, @Body() dto: MealDto) {
    return this.prisma.mealLog.create({ data: { ...dto, date: new Date(dto.date), memberId: u.memberId! } })
  }

  @Delete('meals/:id')
  remove(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.prisma.mealLog.deleteMany({ where: { id, memberId: u.memberId } })
  }

  @Put('water')
  water(@CurrentUser() u: AuthUser, @Body() dto: WaterDto) {
    const key = { memberId: u.memberId!, date: new Date(dto.date) }
    return this.prisma.waterLog.upsert({ where: { memberId_date: key }, create: { ...key, glasses: dto.glasses }, update: { glasses: dto.glasses } })
  }
}

@Module({ controllers: [NutritionController] })
export class NutritionModule {}
