import { Controller, Get } from '@nestjs/common'
import { DataSource } from 'typeorm'
import { Public } from './auth/auth-context.js'

@Controller('health')
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}

  /** 서버와 데이터베이스 연결 확인 */
  @Public()
  @Get()
  async check() {
    await this.dataSource.query('SELECT 1')
    return { ok: true }
  }
}
