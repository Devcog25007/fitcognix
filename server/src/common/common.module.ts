import { Global, Module } from '@nestjs/common'
import { JwtModule } from '@nestjs/jwt'
import { PrismaService } from './prisma.service'
import { RedisService } from './redis.service'
import { AuditService } from './audit.service'
import { SettingsService } from './settings.service'
import { StorageService } from './storage.service'
import { FilesController } from './files.controller'

@Global()
@Module({
  imports: [
    JwtModule.register({
      global: true,
      secret: process.env.JWT_SECRET ?? 'change-me-in-env',
      signOptions: { expiresIn: process.env.JWT_TTL ?? '30d' },
    }),
  ],
  controllers: [FilesController],
  providers: [PrismaService, RedisService, AuditService, SettingsService, StorageService],
  exports: [PrismaService, RedisService, AuditService, SettingsService, StorageService],
})
export class CommonModule {}
