import swc from 'unplugin-swc'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

// Nest의 의존성 주입은 데코레이터 메타데이터가 필요해 SWC로 변환한다(esbuild는 내보내지 않는다).
export default defineConfig(({ mode }) => ({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  test: {
    include: ['test/**/*.test.ts'],
    // 모든 테스트가 같은 테스트 데이터베이스를 지우고 다시 만들므로 파일을 차례로 실행한다.
    fileParallelism: false,
    testTimeout: 20_000,
    hookTimeout: 60_000,
    env: loadEnv(mode, process.cwd(), ''),
  },
}))
