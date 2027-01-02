import react from '@vitejs/plugin-react'
import { loadEnv } from 'vite'
import { defineConfig } from 'vitest/config'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backend = env.BACKEND_URL || 'http://127.0.0.1:8000'

  return {
    plugins: [react()],
    server: {
      // 개발 중에는 Vite가 API 요청을 백엔드로 넘기므로 CORS 설정이 필요 없다.
      proxy: { '/admin': backend, '/v1': backend },
    },
    test: {
      environment: 'jsdom',
      setupFiles: './src/test/setup.ts',
      env: { VITE_USE_MOCK: 'true', VITE_API_BASE_URL: '' },
    },
  }
})
