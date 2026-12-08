import { BadRequestException, Body, Controller, ForbiddenException, Get, Headers, HttpCode, Injectable, Logger, Module, NotFoundException, Param, Post, Req, UnauthorizedException } from '@nestjs/common'
import type { RawBodyRequest } from '@nestjs/common'
import type { Request } from 'express'
import { IsInt, IsString, Max, Min } from 'class-validator'
import { PrismaService } from '../common/prisma.service'
import { CurrentUser, Public, type AuthUser } from '../common/auth.decorators'
import { createOrder, gstSplit, verifyCheckoutSignature, verifyWebhookSignature } from './razorpay'

class CreateOrderDto { @IsString() planId: string }
class VerifyDto {
  @IsString() razorpay_order_id: string
  @IsString() razorpay_payment_id: string
  @IsString() razorpay_signature: string
}
class FreezeDto { @IsInt() @Min(3) @Max(30) days: number }

@Injectable()
export class PaymentsService {
  private readonly log = new Logger('Payments')
  constructor(private readonly prisma: PrismaService) {}

  async createOrder(u: AuthUser, planId: string) {
    const plan = await this.prisma.plan.findUnique({ where: { id: planId } })
    if (!plan || !plan.active) throw new NotFoundException('Plan not found')
    const member = await this.prisma.memberProfile.findUnique({ where: { id: u.memberId } })
    if (!member) throw new ForbiddenException()
    const order = await createOrder(plan.pricePaise, `fcx_${member.memberCode}_${Date.now()}`, { memberId: member.id, planId })
    await this.prisma.payment.create({
      data: { branchId: member.branchId, memberId: member.id, planId: plan.id, amountPaise: plan.pricePaise, razorpayOrderId: order.id, ...gstSplit(plan.pricePaise) },
    })
    return { orderId: order.id, amount: plan.pricePaise, currency: 'INR', keyId: process.env.RAZORPAY_KEY_ID ?? 'rzp_test_demo', stub: 'stub' in order }
  }

  async capture(orderId: string, paymentId: string, method?: string) {
    return this.prisma.$transaction(async (tx) => {
      const pay = await tx.payment.findUnique({ where: { razorpayOrderId: orderId }, include: { plan: true, branch: true } })
      if (!pay) throw new NotFoundException('Order not found')
      if (pay.status === 'CAPTURED') return pay
      const now = new Date()
      const fyStart = now.getMonth() >= 3 ? now.getFullYear() : now.getFullYear() - 1
      const seq = (await tx.payment.count({ where: { branchId: pay.branchId, status: 'CAPTURED' } })) + 1
      const invoiceNo = `FCX/${pay.branch.code}/${String(fyStart).slice(2)}-${String(fyStart + 1).slice(2)}/${String(seq).padStart(4, '0')}`

      let membershipId: string | undefined
      if (pay.plan) {
        const latest = await tx.membership.findFirst({ where: { memberId: pay.memberId, status: { in: ['ACTIVE', 'FROZEN'] } }, orderBy: { endsOn: 'desc' } })
        if (pay.plan.kind === 'PT' && latest) {
          await tx.membership.update({ where: { id: latest.id }, data: { ptLeft: { increment: pay.plan.sessions ?? 0 } } })
          membershipId = latest.id
        } else {
          const startsOn = latest && latest.endsOn > now ? latest.endsOn : now
          const created = await tx.membership.create({
            data: {
              branchId: pay.branchId, memberId: pay.memberId, planId: pay.plan.id, startsOn, status: 'ACTIVE',
              endsOn: new Date(startsOn.getTime() + pay.plan.months * 30 * 86400000), ptLeft: pay.plan.kind === 'PT' ? pay.plan.sessions ?? 0 : 0,
            },
          })
          membershipId = created.id
        }
      }
      this.log.log(`Captured ${orderId} → ${invoiceNo}`)
      return tx.payment.update({ where: { id: pay.id }, data: { status: 'CAPTURED', razorpayPaymentId: paymentId, method, capturedAt: now, invoiceNo, membershipId } })
    })
  }

  async verify(u: AuthUser, dto: VerifyDto) {
    const secret = process.env.RAZORPAY_KEY_SECRET
    if (!secret) throw new BadRequestException('Razorpay is not configured (test-mode stub)')
    if (!verifyCheckoutSignature(dto.razorpay_order_id, dto.razorpay_payment_id, dto.razorpay_signature, secret)) throw new UnauthorizedException('Bad signature')
    const pay = await this.prisma.payment.findUnique({ where: { razorpayOrderId: dto.razorpay_order_id } })
    if (!pay || pay.memberId !== u.memberId) throw new ForbiddenException()
    return this.capture(dto.razorpay_order_id, dto.razorpay_payment_id)
  }

  async webhook(raw: Buffer | undefined, signature: string | undefined) {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET
    if (!secret || !raw || !signature || !verifyWebhookSignature(raw, signature, secret)) throw new UnauthorizedException('Invalid webhook signature')
    const event = JSON.parse(raw.toString('utf8'))
    if (event.event === 'payment.captured' || event.event === 'order.paid') {
      const p = event.payload?.payment?.entity
      if (p?.order_id) await this.capture(p.order_id, p.id, p.method)
    }
    if (event.event === 'payment.failed') {
      const p = event.payload?.payment?.entity
      if (p?.order_id) await this.prisma.payment.updateMany({ where: { razorpayOrderId: p.order_id, status: 'CREATED' }, data: { status: 'FAILED' } })
    }
    return { ok: true }
  }

  async freeze(u: AuthUser, days: number) {
    const m = await this.prisma.membership.findFirst({ where: { memberId: u.memberId, status: 'ACTIVE' }, include: { plan: true }, orderBy: { endsOn: 'desc' } })
    if (!m) throw new NotFoundException('No active membership')
    if (days > m.plan.freezeDays) throw new BadRequestException(`This plan allows up to ${m.plan.freezeDays} freeze days`)
    return this.prisma.membership.update({ where: { id: m.id }, data: { status: 'FROZEN', frozenFrom: new Date(), frozenDays: days, endsOn: new Date(m.endsOn.getTime() + days * 86400000) } })
  }
}

@Controller()
export class PaymentsController {
  constructor(private readonly prisma: PrismaService, private readonly payments: PaymentsService) {}

  @Public() @Get('plans')
  plans() {
    return this.prisma.plan.findMany({ where: { active: true }, orderBy: [{ kind: 'asc' }, { months: 'asc' }] })
  }

  @Post('payments/order')
  order(@CurrentUser() u: AuthUser, @Body() dto: CreateOrderDto) {
    return this.payments.createOrder(u, dto.planId)
  }

  @Post('payments/verify')
  verify(@CurrentUser() u: AuthUser, @Body() dto: VerifyDto) {
    return this.payments.verify(u, dto)
  }

  @Public() @Post('payments/webhook') @HttpCode(200)
  webhook(@Req() req: RawBodyRequest<Request>, @Headers('x-razorpay-signature') sig?: string) {
    return this.payments.webhook(req.rawBody, sig)
  }

  @Get('payments/mine')
  mine(@CurrentUser() u: AuthUser) {
    return this.prisma.payment.findMany({ where: { memberId: u.memberId, status: 'CAPTURED' }, orderBy: { createdAt: 'desc' } })
  }

  @Get('payments/:id/invoice')
  async invoice(@CurrentUser() u: AuthUser, @Param('id') id: string) {
    const p = await this.prisma.payment.findUnique({ where: { id }, include: { branch: true, member: { include: { user: true } } } })
    if (!p || (u.role === 'MEMBER' && p.memberId !== u.memberId)) throw new NotFoundException()
    return {
      invoiceNo: p.invoiceNo, date: p.capturedAt, seller: { name: 'FitCognix Fitness LLP', gstin: p.branch.gstin, address: p.branch.address },
      buyer: { name: p.member.user.name, phone: p.member.user.phone, memberCode: p.member.memberCode }, sac: '999723', placeOfSupply: 'Karnataka (29)',
      taxable: p.taxablePaise / 100, cgst: p.cgstPaise / 100, sgst: p.sgstPaise / 100, igst: p.igstPaise / 100, total: p.amountPaise / 100, ref: p.razorpayPaymentId,
    }
  }

  @Post('memberships/freeze')
  freeze(@CurrentUser() u: AuthUser, @Body() dto: FreezeDto) {
    return this.payments.freeze(u, dto.days)
  }
}

@Module({ controllers: [PaymentsController], providers: [PaymentsService] })
export class PaymentsModule {}
