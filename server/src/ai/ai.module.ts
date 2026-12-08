import { Body, Controller, ForbiddenException, Get, Module, Param, Patch, Post, Req } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import type { Request } from 'express'
import { IsArray, IsIn, IsInt, IsNumber, IsOptional, IsString, Max, Min, MinLength } from 'class-validator'
import { PrismaService } from '../common/prisma.service'
import { CurrentUser, Public, Roles, type AuthUser } from '../common/auth.decorators'
import { AiService, type Msg } from './ai.service'

class CompleteDto {
  @IsIn(['chat', 'plan', 'vision']) task: 'chat' | 'plan' | 'vision'
  @IsArray() messages: Msg[]
  @IsOptional() @IsInt() @Min(16) @Max(4000) maxTokens?: number
  @IsOptional() @IsNumber() @Min(0) @Max(1.5) temperature?: number
}
class SavePlanDto {
  @IsIn(['workout', 'diet']) kind: 'workout' | 'diet'
  @IsString() title: string
  @IsString() @MinLength(20) content: string
  @IsString() provider: string
  @IsString() model: string
}
class ReviewDto {
  @IsIn(['APPROVED', 'CHANGES_REQUESTED']) review: 'APPROVED' | 'CHANGES_REQUESTED'
  @IsOptional() @IsString() note?: string
}

@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService, private readonly prisma: PrismaService, private readonly jwt: JwtService) {}

  /** Public only when AI_GATEWAY_PUBLIC=true (demo); otherwise a member token is required. */
  @Public() @Post('complete')
  async complete(@Req() req: Request, @Body() dto: CompleteDto) {
    let user: AuthUser | undefined
    const token = String(req.headers.authorization ?? '').replace(/^Bearer /, '')
    if (token) user = await this.jwt.verifyAsync<AuthUser>(token).catch(() => undefined)
    if (!user && process.env.AI_GATEWAY_PUBLIC !== 'true') throw new ForbiddenException('Sign in required')
    return this.ai.complete(dto.task, dto.messages, { maxTokens: dto.maxTokens, temperature: dto.temperature, userId: user?.sub, branchId: user?.branchId })
  }

  @Roles('ADMIN') @Get('providers')
  providers() {
    return this.ai.status()
  }

  @Post('plans')
  save(@CurrentUser() u: AuthUser, @Body() dto: SavePlanDto) {
    return this.prisma.aiPlan.create({ data: { ...dto, memberId: u.memberId!, review: 'PENDING' } })
  }

  @Roles('TRAINER') @Patch('plans/:id/review')
  review(@CurrentUser() u: AuthUser, @Param('id') id: string, @Body() dto: ReviewDto) {
    return this.prisma.aiPlan.update({ where: { id }, data: { review: dto.review, reviewNote: dto.note, reviewerId: u.trainerId, reviewedAt: new Date() } })
  }
}

@Module({ controllers: [AiController], providers: [AiService] })
export class AiModule {}
