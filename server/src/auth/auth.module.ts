import { Body, Controller, Get, HttpException, Injectable, Logger, Module, Post, UnauthorizedException } from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { IsOptional, IsString, Length, Matches } from 'class-validator'
import { createHash, randomInt, timingSafeEqual } from 'crypto'
import { PrismaService } from '../common/prisma.service'
import { RedisService } from '../common/redis.service'
import { CurrentUser, Public, type AuthUser } from '../common/auth.decorators'

class RequestOtpDto {
  @Matches(/^\+91[6-9]\d{9}$/, { message: 'Use an Indian mobile number like +919845012345' })
  phone: string
}

class VerifyOtpDto extends RequestOtpDto {
  @IsString() @Length(6, 6) code: string
  @IsOptional() @IsString() name?: string
  @IsOptional() @IsString() branchCode?: string
}

const hash = (phone: string, code: string) => createHash('sha256').update(`${phone}:${code}:${process.env.JWT_SECRET ?? ''}`).digest()

@Injectable()
export class AuthService {
  private readonly log = new Logger('Auth')
  constructor(private readonly prisma: PrismaService, private readonly redis: RedisService, private readonly jwt: JwtService) {}

  async requestOtp(phone: string) {
    const sent = await this.redis.incr(`otp:rate:${phone}`, 600)
    if (sent > 5) throw new HttpException('Too many OTP requests. Try again in 10 minutes.', 429)
    const code = String(randomInt(0, 1_000_000)).padStart(6, '0')
    await this.redis.set(`otp:${phone}`, hash(phone, code).toString('hex'), 300)
    await this.sendSms(phone, `${code} is your FitCognix login code. Valid for 5 minutes.`)
    return { sent: true, ...(process.env.OTP_DEV_ECHO === 'true' ? { devCode: code } : {}) }
  }

  /** SMS gateway hook (MSG91 / Twilio / Gupshup). Logs only until a DLT-registered template is configured. */
  private async sendSms(phone: string, text: string) {
    if (!process.env.SMS_PROVIDER) {
      this.log.debug(`SMS to ${phone.slice(0, 5)}*****: ${text}`)
      return
    }
    this.log.warn(`SMS_PROVIDER=${process.env.SMS_PROVIDER} configured but not implemented in this build`)
  }

  async verifyOtp(dto: VerifyOtpDto) {
    const stored = await this.redis.get(`otp:${dto.phone}`)
    const tries = await this.redis.incr(`otp:tries:${dto.phone}`, 300)
    if (!stored || tries > 5) throw new UnauthorizedException('Code expired. Request a new one.')
    if (!timingSafeEqual(Buffer.from(stored, 'hex'), hash(dto.phone, dto.code))) throw new UnauthorizedException('Wrong code')
    await this.redis.del(`otp:${dto.phone}`)
    await this.redis.del(`otp:tries:${dto.phone}`)

    let user = await this.prisma.user.findUnique({ where: { phone: dto.phone }, include: { member: true, trainer: true } })
    if (!user) {
      const branch = await this.prisma.branch.findFirst({ where: dto.branchCode ? { code: dto.branchCode } : {}, orderBy: { createdAt: 'asc' } })
      if (!branch) throw new HttpException('No branch configured', 500)
      user = await this.prisma.user.create({ data: { phone: dto.phone, name: dto.name ?? 'New member', branchId: branch.id }, include: { member: true, trainer: true } })
    }
    const payload: AuthUser = { sub: user.id, role: user.role, branchId: user.branchId, memberId: user.member?.id, trainerId: user.trainer?.id }
    return { token: await this.jwt.signAsync(payload), user: { id: user.id, name: user.name, role: user.role, branchId: user.branchId } }
  }
}

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Public() @Post('otp/request')
  request(@Body() dto: RequestOtpDto) {
    return this.auth.requestOtp(dto.phone)
  }

  @Public() @Post('otp/verify')
  verify(@Body() dto: VerifyOtpDto) {
    return this.auth.verifyOtp(dto)
  }

  @Get('me')
  me(@CurrentUser() user: AuthUser) {
    return user
  }
}

@Module({ controllers: [AuthController], providers: [AuthService] })
export class AuthModule {}
