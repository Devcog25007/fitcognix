import { Controller, ForbiddenException, Get, NotFoundException, Query, Req, Res } from '@nestjs/common'
import { ApiExcludeController } from '@nestjs/swagger'
import type { Request, Response } from 'express'
import { Public } from './auth.decorators'
import { StorageService } from './storage.service'

const MIME: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp', pdf: 'application/pdf' }

/** Serves locally stored private files behind an HMAC-signed, expiring URL (local storage driver only). */
@ApiExcludeController()
@Controller('files')
export class FilesController {
  constructor(private readonly storage: StorageService) {}

  @Public() @Get('*')
  async get(@Req() req: Request, @Res() res: Response, @Query('exp') exp: string, @Query('sig') sig: string) {
    if (this.storage.driver !== 'local') throw new NotFoundException()
    const key = decodeURIComponent(req.path.replace(/^.*?\/files\//, ''))
    if (!this.storage.verifyLocal(key, Number(exp), sig)) throw new ForbiddenException('Link expired or invalid')
    try {
      const buf = await this.storage.read(key)
      res.setHeader('Content-Type', MIME[key.split('.').pop() ?? ''] ?? 'application/octet-stream')
      res.setHeader('Cache-Control', 'private, max-age=300')
      res.send(buf)
    } catch {
      throw new NotFoundException()
    }
  }
}
