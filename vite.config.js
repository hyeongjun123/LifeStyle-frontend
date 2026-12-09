import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 백엔드(Spring Boot)는 localhost:8080 기준.
// /api, 소셜 로그인 주소를 같은 출처로 프록시해서 세션 쿠키·CSRF 쿠키가 그대로 오가게 한다.
const backend = 'http://localhost:8080'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': backend,
      '/oauth2': backend,
      '/login/oauth2': backend,
      '/images': backend, // 상품·리뷰 이미지 (백엔드 WebConfig가 업로드 폴더에서 응답)
    },
  },
})
