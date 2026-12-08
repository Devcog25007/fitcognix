import { Injectable, Logger } from '@nestjs/common'
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto'
import { mkdir, readFile, unlink, writeFile } from 'fs/promises'
import { dirname, join, normalize, resolve } from 'path'

/**
 * Private object storage with signed, expiring URLs.
 *  - STORAGE_DRIVER=local (default): files under STORAGE_LOCAL_DIR, served by GET /api/files/:key?exp&sig
 *  - STORAGE_DRIVER=s3: any S3-compatible bucket (Cloudflare R2 free tier, Backblaze B2, MinIO, AWS S3),
 *    using SigV4 presigned URLs — no SDK needed.
 */
export interface StoredObject { key: string; bytes: number; mime: string }

const enc = (s: string) => encodeURIComponent(s).replace(/[!'()*]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())
const sha256 = (s: string | Buffer) => createHash('sha256').update(s).digest('hex')
const hmac = (k: Buffer | string, s: string) => createHmac('sha256', k).update(s).digest()

export interface S3Config { endpoint: string; region: string; bucket: string; accessKeyId: string; secretAccessKey: string; pathStyle: boolean }

/** SigV4 query-string presign (AWS docs "Authenticating Requests: Using Query Parameters"). */
export function presignS3(cfg: S3Config, method: 'GET' | 'PUT' | 'DELETE', key: string, expiresSec: number, now = new Date()) {
  const ep = new URL(cfg.endpoint)
  const host = cfg.pathStyle ? ep.host : `${cfg.bucket}.${ep.host}`
  const path = (cfg.pathStyle ? `/${cfg.bucket}/` : '/') + key.split('/').map(enc).join('/')
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, '')
  const day = amzDate.slice(0, 8)
  const scope = `${day}/${cfg.region}/s3/aws4_request`
  const q: Record<string, string> = {
    'X-Amz-Algorithm': 'AWS4-HMAC-SHA256',
    'X-Amz-Credential': `${cfg.accessKeyId}/${scope}`,
    'X-Amz-Date': amzDate,
    'X-Amz-Expires': String(expiresSec),
    'X-Amz-SignedHeaders': 'host',
  }
  const query = Object.keys(q).sort().map((k) => `${enc(k)}=${enc(q[k])}`).join('&')
  const canonical = [method, path, query, `host:${host}`, '', 'host', 'UNSIGNED-PAYLOAD'].join('\n')
  const toSign = ['AWS4-HMAC-SHA256', amzDate, scope, sha256(canonical)].join('\n')
  const kDate = hmac(`AWS4${cfg.secretAccessKey}`, day)
  const kSigning = hmac(hmac(hmac(kDate, cfg.region), 's3'), 'aws4_request')
  const signature = createHmac('sha256', kSigning).update(toSign).digest('hex')
  return `${ep.protocol}//${host}${path}?${query}&X-Amz-Signature=${signature}`
}

@Injectable()
export class StorageService {
  private readonly log = new Logger('Storage')
  readonly driver = (process.env.STORAGE_DRIVER ?? 'local').toLowerCase() === 's3' ? 's3' : 'local'
  private readonly root = resolve(process.env.STORAGE_LOCAL_DIR ?? './uploads')
  private readonly secret = process.env.STORAGE_SIGNING_SECRET || process.env.JWT_SECRET || 'change-me-in-env'
  readonly ttl = Number(process.env.STORAGE_URL_TTL ?? 600)

  private s3(): S3Config {
    const c = {
      endpoint: process.env.S3_ENDPOINT ?? '', region: process.env.S3_REGION || 'auto', bucket: process.env.S3_BUCKET ?? '',
      accessKeyId: process.env.S3_ACCESS_KEY_ID ?? '', secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? '', pathStyle: process.env.S3_FORCE_PATH_STYLE !== 'false',
    }
    if (!c.endpoint || !c.bucket || !c.accessKeyId || !c.secretAccessKey) throw new Error('STORAGE_DRIVER=s3 needs S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY_ID and S3_SECRET_ACCESS_KEY')
    return c
  }

  newKey(prefix: string, ext: string) {
    const d = new Date().toISOString().slice(0, 7)
    return `${prefix}/${d}/${randomBytes(12).toString('hex')}.${ext}`
  }

  private localPath(key: string) {
    const p = normalize(join(this.root, key))
    if (!p.startsWith(this.root)) throw new Error('bad key')
    return p
  }

  async put(key: string, body: Buffer, mime: string): Promise<StoredObject> {
    if (this.driver === 's3') {
      const res = await fetch(presignS3(this.s3(), 'PUT', key, 300), { method: 'PUT', body, headers: { 'Content-Type': mime } })
      if (!res.ok) throw new Error(`object storage PUT failed: ${res.status} ${(await res.text()).slice(0, 200)}`)
    } else {
      const p = this.localPath(key)
      await mkdir(dirname(p), { recursive: true })
      await writeFile(p, body)
    }
    return { key, bytes: body.length, mime }
  }

  async read(key: string) {
    return readFile(this.localPath(key))
  }

  async remove(key: string) {
    try {
      if (this.driver === 's3') await fetch(presignS3(this.s3(), 'DELETE', key, 120), { method: 'DELETE' })
      else await unlink(this.localPath(key))
    } catch (e) {
      this.log.warn(`delete ${key}: ${(e as Error).message}`)
    }
  }

  private localSig(key: string, exp: number) {
    return createHmac('sha256', this.secret).update(`${key}:${exp}`).digest('base64url')
  }

  verifyLocal(key: string, exp: number, sig: string) {
    if (!exp || exp * 1000 < Date.now()) return false
    const a = Buffer.from(this.localSig(key, exp))
    const b = Buffer.from(sig ?? '')
    return a.length === b.length && timingSafeEqual(a, b)
  }

  /** Short-lived URL for a private object. */
  signedUrl(key: string, ttlSec = this.ttl) {
    if (this.driver === 's3') return presignS3(this.s3(), 'GET', key, ttlSec)
    const exp = Math.floor(Date.now() / 1000) + ttlSec
    const base = (process.env.PUBLIC_API_URL ?? `http://localhost:${process.env.PORT ?? 3000}`).replace(/\/$/, '')
    return `${base}/api/files/${key.split('/').map(encodeURIComponent).join('/')}?exp=${exp}&sig=${this.localSig(key, exp)}`
  }
}
