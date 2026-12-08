import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common'
import { PrismaClient } from '@prisma/client'

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit() {
    try {
      await this.$connect()
    } catch (e) {
      if (process.env.NODE_ENV === 'production') throw e
      new Logger('Prisma').warn(`Database not reachable, continuing without it: ${(e as Error).message.split('\n')[0]}`)
    }
  }

  async onModuleDestroy() {
    await this.$disconnect()
  }
}
