import { Body, Controller, Delete, Get, Injectable, Module, NotFoundException, Param, Patch, Post, Put, Query } from '@nestjs/common'
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger'
import { IsDateString, IsIn, IsInt, IsNumber, IsOptional, IsString, Length, Max, Min } from 'class-validator'
import type { Diet, MealSlot, Prisma } from '@prisma/client'
import { PrismaService } from '../common/prisma.service'
import { CurrentUser, Public, requireMember, type AuthUser } from '../common/auth.decorators'
import { DAY, dateOnly, istToday, isoDay } from '../common/util'
import { assertCanAccessMember } from '../members/access'
import { buildWeekPlan, groceryList, type FoodLite } from './mealplan'

const SLOTS = ['BREAKFAST', 'LUNCH', 'SNACK', 'DINNER'] as const

export class MealDto {
  @IsDateString() date: string
  @IsIn(SLOTS) slot: MealSlot
  @IsString() foodId: string
  @IsNumber() @Min(0.25) @Max(20) qty: number
  @IsOptional() @IsString() @Length(1, 64) clientRef?: string
}
export class MealQtyDto {
  @IsNumber() @Min(0.25) @Max(20) qty: number
}
export class WaterDto {
  @IsDateString() date: string
  @IsInt() @Min(0) @Max(30) glasses: number
}

const dietIn = (diet?: string): Diet[] | undefined =>
  diet === 'VEGAN' ? ['VEGAN'] : diet === 'VEG' ? ['VEGAN', 'VEG'] : diet === 'EGG' ? ['VEGAN', 'VEG', 'EGG'] : undefined

@Injectable()
export class NutritionService {
  private foodCache?: { at: number; map: Record<string, FoodLite> }
  constructor(private readonly prisma: PrismaService) {}

  async foods() {
    if (this.foodCache && Date.now() - this.foodCache.at < 10 * 60_000) return this.foodCache.map
    const rows = await this.prisma.food.findMany()
    this.foodCache = { at: Date.now(), map: Object.fromEntries(rows.map((f) => [f.id, f])) }
    return this.foodCache.map
  }

  async day(memberId: string, date: string) {
    const d = dateOnly(date)
    const [meals, water, m, food] = await Promise.all([
      this.prisma.mealLog.findMany({ where: { memberId, date: d }, orderBy: { id: 'asc' } }),
      this.prisma.waterLog.findUnique({ where: { memberId_date: { memberId, date: d } } }),
      this.prisma.memberProfile.findUniqueOrThrow({ where: { id: memberId }, select: { targetKcal: true, targetProtein: true, waterGoal: true } }),
      this.foods(),
    ])
    const totals = { kcal: 0, protein: 0, carbs: 0, fat: 0 }
    const rows = meals.map((x) => {
      const f = food[x.foodId]
      if (f) {
        totals.kcal += f.kcal * x.qty
        totals.protein += f.protein * x.qty
        totals.carbs += f.carbs * x.qty
        totals.fat += f.fat * x.qty
      }
      return { ...x, food: f ?? null }
    })
    const r = (n: number) => Math.round(n * 10) / 10
    return { date: isoDay(d), meals: rows, totals: { kcal: Math.round(totals.kcal), protein: r(totals.protein), carbs: r(totals.carbs), fat: r(totals.fat) }, water: water?.glasses ?? 0, targets: m }
  }

  async history(memberId: string, days: number) {
    const since = dateOnly(isoDay(new Date(Date.now() - (days - 1) * DAY)))
    const [meals, water, food] = await Promise.all([
      this.prisma.mealLog.findMany({ where: { memberId, date: { gte: since } } }),
      this.prisma.waterLog.findMany({ where: { memberId, date: { gte: since } } }),
      this.foods(),
    ])
    const out: Record<string, { date: string; kcal: number; protein: number; water: number }> = {}
    for (let i = 0; i < days; i++) {
      const k = isoDay(new Date(since.getTime() + i * DAY))
      out[k] = { date: k, kcal: 0, protein: 0, water: 0 }
    }
    for (const m of meals) {
      const k = isoDay(m.date)
      const f = food[m.foodId]
      if (out[k] && f) {
        out[k].kcal += Math.round(f.kcal * m.qty)
        out[k].protein += Math.round(f.protein * m.qty)
      }
    }
    for (const w of water) if (out[isoDay(w.date)]) out[isoDay(w.date)].water = w.glasses
    return Object.values(out)
  }

  async weekPlan(memberId: string) {
    const m = await this.prisma.memberProfile.findUniqueOrThrow({ where: { id: memberId } })
    const food = await this.foods()
    const plan = buildWeekPlan(food, m.diet, m.targetKcal ?? 2000, m.targetProtein ?? 100)
    return { diet: m.diet, targetKcal: m.targetKcal, targetProtein: m.targetProtein, days: plan, grocery: groceryList(food, plan) }
  }
}

@ApiTags('nutrition')
@Controller()
export class NutritionController {
  constructor(private readonly prisma: PrismaService, private readonly svc: NutritionService) {}

  /** Indian food database (134 items). diet=VEG returns vegan+veg, EGG adds egg, NONVEG returns everything. */
  @Public() @Get('foods')
  foods(@Query('diet') diet?: string, @Query('q') q?: string, @Query('category') category?: string) {
    const d = dietIn(diet)
    return this.prisma.food.findMany({
      where: {
        ...(d ? { diet: { in: d } } : {}),
        ...(category ? { category } : {}),
        ...(q ? { OR: [{ name: { contains: q, mode: 'insensitive' } }, { nameHi: { contains: q } }, { nameKn: { contains: q } }] } : {}),
      },
      orderBy: { name: 'asc' },
    })
  }

  @Public() @Get('foods/:id')
  async food(@Param('id') id: string) {
    const f = await this.prisma.food.findUnique({ where: { id } })
    if (!f) throw new NotFoundException()
    return f
  }

  /** Raw meal rows for a day (YYYY-MM-DD, IST). */
  @ApiBearerAuth() @Get('meals')
  meals(@CurrentUser() u: AuthUser, @Query('date') date = istToday()) {
    return this.prisma.mealLog.findMany({ where: { memberId: requireMember(u), date: dateOnly(date) } })
  }

  @ApiBearerAuth() @Post('meals')
  async add(@CurrentUser() u: AuthUser, @Body() dto: MealDto) {
    const memberId = requireMember(u)
    if (!(await this.svc.foods())[dto.foodId]) throw new NotFoundException('Unknown food')
    if (dto.clientRef) {
      const dup = await this.prisma.mealLog.findUnique({ where: { memberId_clientRef: { memberId, clientRef: dto.clientRef } } })
      if (dup) return dup
    }
    return this.prisma.mealLog.create({ data: { ...dto, date: dateOnly(dto.date), memberId } })
  }

  @ApiBearerAuth() @Patch('meals/:id')
  qty(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: MealQtyDto) {
    return this.prisma.mealLog.updateMany({ where: { id, memberId: requireMember(u) }, data: { qty: dto.qty } })
  }

  /** Accepts the server id or the clientRef used when it was logged. */
  @ApiBearerAuth() @Delete('meals/:id')
  remove(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    return this.prisma.mealLog.deleteMany({ where: { memberId: requireMember(u), OR: [{ id }, { clientRef: id }] } })
  }

  @ApiBearerAuth() @Put('water')
  water(@CurrentUser() u: AuthUser, @Body() dto: WaterDto) {
    const key = { memberId: requireMember(u), date: dateOnly(dto.date) }
    return this.prisma.waterLog.upsert({ where: { memberId_date: key }, create: { ...key, glasses: dto.glasses }, update: { glasses: dto.glasses } })
  }

  /** Day summary: meals with food values, totals, water and targets. Staff may pass memberId. */
  @ApiBearerAuth() @Get('nutrition/day')
  async day(@CurrentUser() u: AuthUser, @Query('date') date = istToday(), @Query('memberId') memberId?: string) {
    const id = memberId ? (await assertCanAccessMember(this.prisma, u, memberId)).id : requireMember(u)
    return this.svc.day(id, date)
  }

  @ApiBearerAuth() @Get('nutrition/history')
  async history(@CurrentUser() u: AuthUser, @Query('days') days = '7', @Query('memberId') memberId?: string) {
    const id = memberId ? (await assertCanAccessMember(this.prisma, u, memberId)).id : requireMember(u)
    return this.svc.history(id, Math.min(90, Math.max(1, Number(days) || 7)))
  }

  /** 7-day plan built from the food database for your diet and targets, with a grocery list. */
  @ApiBearerAuth() @Get('nutrition/week-plan')
  weekPlan(@CurrentUser() u: AuthUser) {
    return this.svc.weekPlan(requireMember(u))
  }

  /** Meal plans assigned by your trainer (or approved AI plans). */
  @ApiBearerAuth() @Get('meal-plans')
  async plans(@CurrentUser() u: AuthUser, @Query('memberId') memberId?: string) {
    const id = memberId ? (await assertCanAccessMember(this.prisma, u, memberId)).id : requireMember(u)
    return this.prisma.mealPlan.findMany({ where: { memberId: id, active: true } as Prisma.MealPlanWhereInput, orderBy: { createdAt: 'desc' } })
  }
}

@Module({ controllers: [NutritionController], providers: [NutritionService], exports: [NutritionService] })
export class NutritionModule {}
