import { Global, Module, type DynamicModule } from '@nestjs/common'
import { APP_GUARD } from '@nestjs/core'
import { TypeOrmModule } from '@nestjs/typeorm'
import { AuthModule } from './auth/auth.module.js'
import { OriginGuard, SessionGuard } from './auth/guards.js'
import { APP_CONFIG, type AppConfig } from './config.js'
import { dataSourceOptions } from './database/data-source.js'
import { HealthController } from './health.controller.js'
import { PostingsModule } from './postings/postings.module.js'

@Global()
@Module({})
class ConfigModule {
  static forRoot(config: AppConfig): DynamicModule {
    return { module: ConfigModule, providers: [{ provide: APP_CONFIG, useValue: config }], exports: [APP_CONFIG] }
  }
}

/** 설정을 인자로 받아 테스트가 다른 데이터베이스·설정으로 같은 앱을 띄울 수 있게 한다. */
@Module({})
export class AppModule {
  static forRoot(config: AppConfig): DynamicModule {
    return {
      module: AppModule,
      imports: [ConfigModule.forRoot(config), TypeOrmModule.forRoot(dataSourceOptions(config.databaseUrl)), AuthModule, PostingsModule],
      controllers: [HealthController],
      providers: [
        // 출처 검사를 먼저 하고, 그다음 세션을 확인한다.
        { provide: APP_GUARD, useClass: OriginGuard },
        { provide: APP_GUARD, useClass: SessionGuard },
      ],
    }
  }
}
