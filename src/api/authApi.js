import { api } from './client.js'

/** F-MEM-04 로그인 상태 조회. 비로그인도 200 { loggedIn: false } */
export function fetchMe() {
  return api.get('/auth/me')
}

/** F-MEM-03 로그아웃 (204) */
export function logout() {
  return api.post('/auth/logout')
}

/** F-MEM-02 회원가입(추가 정보 입력) */
export function signup(form) {
  return api.post('/auth/signup', form)
}

/** F-MEM-01 소셜 로그인 시작 주소 (SPA 밖으로 이동) */
export const oauthUrl = (provider) => `/oauth2/authorization/${provider}`
