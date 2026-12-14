import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname, resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// 백엔드(Spring Boot)는 localhost:8080 기준.
// /api, 소셜 로그인 주소를 같은 출처로 프록시해서 세션 쿠키·CSRF 쿠키가 그대로 오가게 한다.
// changeOrigin을 끄면 백엔드가 원래 주소(localhost:5173)를 알아서, 소셜 로그인이 끝난 뒤 프론트로 돌아온다.
// 구글 콘솔의 승인된 리디렉션 URI에 http://localhost:5173/login/oauth2/code/google, 카카오 콘솔의 Redirect URI에 http://localhost:5173/login/oauth2/code/kakao 가 있어야 한다.
const backend = { target: 'http://localhost:8080', changeOrigin: false }

// 개발 서버 전용: /images/** 중 샘플 상품 사진은 바로 응답한다.
// 프론트 저장소만 받았으면 sample-images, 통합 폴더에서는 ../database/dummy/uploads를 쓴다 (같은 사진).
// 백엔드를 켜지 않아도 샘플 상품 사진이 보이고, 없는 파일(관리자가 새로 올린 사진 등)은 아래 프록시로 백엔드에 묻는다.
const dummyUploads = ['sample-images', '../database/dummy/uploads']
  .map((dir) => resolve(import.meta.dirname, dir)).find(existsSync) ?? resolve(import.meta.dirname, 'sample-images')
const types = { '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' }
const dummyImages = {
  name: 'dummy-images',
  configureServer(server) {
    server.middlewares.use('/images', (req, res, next) => {
      const file = resolve(dummyUploads, '.' + decodeURIComponent(req.url.split('?')[0]))
      if (!file.startsWith(dummyUploads) || !existsSync(file) || !statSync(file).isFile()) return next()
      res.setHeader('Content-Type', types[extname(file).toLowerCase()] ?? 'application/octet-stream')
      res.setHeader('Cache-Control', 'no-cache')
      createReadStream(file).pipe(res)
    })
  },
}

export default defineConfig({
  plugins: [react(), dummyImages],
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
