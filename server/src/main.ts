import 'reflect-metadata'
import { Logger } from '@nestjs/common'
import { createApp, mountDocs } from './app.factory'

async function bootstrap() {
  const app = await createApp()
  if (process.env.SWAGGER_ENABLED !== 'false') mountDocs(app)
  const port = Number(process.env.PORT ?? 3000)
  await app.listen(port)
  Logger.log(`FitCognix API on :${port} — docs at /api/docs`, 'Bootstrap')
}
bootstrap()
