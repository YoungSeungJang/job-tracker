import { NestFactory } from '@nestjs/core'
import type { NestExpressApplication } from '@nestjs/platform-express'
import cookieParser from 'cookie-parser'
import { AppModule } from './app.module.js'
import type { AppConfig } from './config.js'

/** 서버와 통합 테스트가 같은 설정(접두사, 쿠키, 본문 크기)으로 앱을 만든다. */
export async function createApp(config: AppConfig): Promise<NestExpressApplication> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.forRoot(config), { logger: ['error', 'warn', 'log'] })
  app.disable('x-powered-by')
  app.setGlobalPrefix('api')
  app.use(cookieParser())
  // 요건·질문 메모가 긴 공고도 한 번에 저장할 수 있도록 기본값(100kb)보다 넉넉하게 둔다.
  app.useBodyParser('json', { limit: '2mb' })
  app.enableShutdownHooks()
  return app
}
