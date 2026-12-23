import 'reflect-metadata'
import { DataSource, type DataSourceOptions } from 'typeorm'
import { ENTITIES } from './entities/index.js'
import { InitialSchema1766361600000 } from './migrations/1766361600000-InitialSchema.js'

/** 마이그레이션은 파일 목록을 읽지 않고 클래스로 직접 등록한다(ESM 빌드에서 경로 패턴이 깨지지 않게). */
export const MIGRATIONS = [InitialSchema1766361600000]

/** 앱과 마이그레이션 스크립트가 같은 설정을 쓴다. 스키마 자동 동기화는 어떤 환경에서도 쓰지 않는다. */
export function dataSourceOptions(url: string): DataSourceOptions {
  return {
    type: 'postgres',
    url,
    entities: ENTITIES,
    migrations: MIGRATIONS,
    synchronize: false,
    migrationsRun: false,
  }
}

export function createDataSource(url: string): DataSource {
  return new DataSource(dataSourceOptions(url))
}
