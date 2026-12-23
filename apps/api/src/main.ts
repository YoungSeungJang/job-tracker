import 'reflect-metadata'
import { createApp } from './app.factory.js'
import { loadConfig } from './config.js'

const config = loadConfig()
const app = await createApp(config)
// 개발 중에는 Vite 서버가 /api를 이 주소로 프록시한다. 외부에 직접 열지 않는다.
await app.listen(config.port, '127.0.0.1')
console.log(`API 서버: http://127.0.0.1:${config.port}/api (화면 ${config.appOrigin})`)
