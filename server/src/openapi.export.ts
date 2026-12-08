/** Writes server/openapi.json (consumed by the Flutter client generator). Runs without a database. */
import 'reflect-metadata'
import { writeFileSync } from 'fs'
import { join } from 'path'

async function main() {
  process.env.JOBS_ENABLED = 'false'
  process.env.REDIS_URL = ''
  const { createApp, buildOpenApi } = await import('./app.factory')
  const app = await createApp({ logger: ['error'] })
  await app.init()
  const doc = buildOpenApi(app)
  const out = join(process.cwd(), 'openapi.json')
  writeFileSync(out, JSON.stringify(doc, null, 2) + '\n')
  console.log(`openapi.json: ${Object.keys(doc.paths).length} paths, ${Object.keys(doc.components?.schemas ?? {}).length} schemas`)
  await app.close()
  process.exit(0)
}
main().catch((e) => {
  console.error(e)
  process.exit(1)
})
