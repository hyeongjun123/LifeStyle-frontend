import axios from 'axios'

// API 목록 공통 규칙
// - 모든 주소는 /api로 시작, 세션 쿠키(JSESSIONID)로 인증
// - CSRF: 서버가 준 XSRF-TOKEN 쿠키를 X-XSRF-TOKEN 헤더로 돌려보냄
// - 오류 응답: { code, message, errors: [{ field, reason }] }
const client = axios.create({
  baseURL: '/api',
  withCredentials: true,
  withXSRFToken: true,
  xsrfCookieName: 'XSRF-TOKEN',
  xsrfHeaderName: 'X-XSRF-TOKEN',
})

/** 서버 오류를 화면에서 쓰기 쉬운 모양으로 바꾼다. */
export function toApiError(error) {
  const res = error?.response
  const data = res?.data ?? {}
  return {
    status: res?.status ?? 0,
    code: data.code ?? (res ? 'UNKNOWN' : 'NETWORK_ERROR'),
    message: data.message ?? (res ? '요청을 처리하지 못했습니다.' : '서버에 연결할 수 없습니다.'),
    errors: data.errors ?? [],
  }
}

client.interceptors.response.use(
  (response) => response,
  (error) => Promise.reject(toApiError(error)),
)

export default client
