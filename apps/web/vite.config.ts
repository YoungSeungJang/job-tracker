import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    // 라우터 플러그인은 React 플러그인보다 앞에 둔다.
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
  server: {
    // API는 같은 출처로 부른다. 세션 쿠키(SameSite=Lax)와 변경 요청의 Origin 검사가 그대로 맞는다.
    // 브라우저에서는 http://localhost:5173으로 열어야 한다(127.0.0.1은 출처가 달라 변경 요청이 거부된다).
    proxy: {
      '/api': { target: 'http://127.0.0.1:4000', changeOrigin: false },
    },
  },
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
})
