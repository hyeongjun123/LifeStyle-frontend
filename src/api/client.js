// API명세서 0. 공통 규칙
// - 모든 주소는 /api로 시작, 세션 쿠키(JSESSIONID)로 인증 → credentials: 'include'
// - CSRF: 서버가 준 XSRF-TOKEN 쿠키 값을 POST·PUT·PATCH·DELETE 때 X-XSRF-TOKEN 헤더로 보냄
// - 성공: 본문을 그대로 반환 (data 래퍼 없음). 204는 본문이 없으므로 null
// - 오류: { code, message, errors: [{ field, message }] } → ApiError로 던짐

const BASE_URL = '/api'
const CSRF_COOKIE = 'XSRF-TOKEN'
const CSRF_HEADER = 'X-XSRF-TOKEN'
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS']

/** 서버 오류를 화면에서 쓰기 쉬운 모양으로 담는다. 네트워크 오류는 status 0, code NETWORK_ERROR. */
export class ApiError extends Error {
  constructor({ status, code, message, errors }) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.errors = errors
  }

  /** 입력칸 옆에 보여 줄 필드별 메시지 { fieldName: message } */
  get fieldErrors() {
    return Object.fromEntries(this.errors.map(({ field, message }) => [field, message]))
  }
}

// 세션 만료(401) 알림. 회원 전용 요청이 401을 받으면 AuthContext가 로그인 상태를 비우고 다시 로그인하게 한다.
const expiredListeners = new Set()
export function onSessionExpired(listener) {
  expiredListeners.add(listener)
  return () => { expiredListeners.delete(listener) }
}

// 서버가 메시지를 주지 않았을 때 보여 줄 문구
const statusMessages = { 401: '로그인이 필요합니다.', 403: '이 작업을 할 권한이 없습니다.' }

/** 개발 중 백엔드가 꺼져 있는지 (502 = 개발 서버 프록시가 백엔드에 연결하지 못함). 배포본에서는 항상 false */
export const isBackendOff = (error) => import.meta.env.DEV && (error.status === 0 || error.status === 502)

function readCookie(name) {
  const found = document.cookie.split('; ').find((row) => row.startsWith(`${name}=`))
  return found ? decodeURIComponent(found.slice(name.length + 1)) : null
}

/** { page: 1, keyword: '' } → '?page=1' (빈 값은 보내지 않음, 배열은 같은 이름으로 반복) */
function toQuery(params) {
  if (!params) return ''
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    for (const v of Array.isArray(value) ? value : [value]) search.append(key, v)
  }
  const text = search.toString()
  return text ? `?${text}` : ''
}

async function readBody(res) {
  if (res.status === 204) return null
  const text = await res.text()
  if (!text) return null
  const type = res.headers.get('Content-Type') ?? ''
  return type.includes('json') ? JSON.parse(text) : text
}

/**
 * 공통 요청 함수.
 * @param {string} method GET | POST | PUT | PATCH | DELETE
 * @param {string} path '/products'처럼 /api 뒤 경로
 * @param {{ params?: object, body?: object|FormData, signal?: AbortSignal, blob?: boolean }} [options] blob: 성공 본문을 Blob(이미지 등)으로 받는다
 */
export async function request(method, path, { params, body, signal, blob } = {}) {
  const headers = { Accept: 'application/json' }
  const upper = method.toUpperCase()

  if (!SAFE_METHODS.includes(upper)) {
    const token = readCookie(CSRF_COOKIE)
    if (token) headers[CSRF_HEADER] = token
  }

  let payload
  if (body instanceof FormData) {
    payload = body // multipart 경계(boundary)는 브라우저가 Content-Type에 넣는다
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json'
    payload = JSON.stringify(body)
  }

  let res
  try {
    res = await fetch(BASE_URL + path + toQuery(params), {
      method: upper,
      headers,
      body: payload,
      credentials: 'include',
      signal,
    })
  } catch (cause) {
    if (cause?.name === 'AbortError') throw cause
    throw new ApiError({ status: 0, code: 'NETWORK_ERROR', message: '서버에 연결할 수 없습니다.', errors: [] })
  }

  if (blob && res.ok) return res.blob()

  let data = null
  try {
    data = await readBody(res)
  } catch {
    // 본문이 JSON이 아니면 아래에서 상태 코드만으로 처리
  }

  if (!res.ok) {
    // 로그아웃 중의 401은 이미 끝난 세션이므로 만료 안내를 하지 않는다
    if (res.status === 401 && path !== '/auth/logout') expiredListeners.forEach((listener) => listener())
    const info = data && typeof data === 'object' ? data : {}
    throw new ApiError({
      status: res.status,
      code: info.code ?? 'UNKNOWN',
      message: info.message ?? statusMessages[res.status] ?? '요청을 처리하지 못했습니다.',
      errors: Array.isArray(info.errors) ? info.errors : [],
    })
  }
  return data
}

export const api = {
  get: (path, options) => request('GET', path, options),
  post: (path, body, options) => request('POST', path, { ...options, body }),
  put: (path, body, options) => request('PUT', path, { ...options, body }),
  patch: (path, body, options) => request('PATCH', path, { ...options, body }),
  delete: (path, options) => request('DELETE', path, options),
}
