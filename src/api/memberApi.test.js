import { afterEach, expect, it, vi } from 'vitest'
import { fetchMyInfo, updateMyInfo } from './memberApi.js'

afterEach(() => vi.unstubAllGlobals())

const server = {
  memberId: 2, email: 'a@example.com', name: '김민준', nickname: '도시남자', phone: null, birthDate: '1995-03-12',
  marketingAgreed: true, provider: 'KAKAO', joinedAt: '2026-11-02T10:20:30',
}
const reply = (body) => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })

it('비어 있는 값은 입력칸에 쓸 수 있게 빈 글자로 바꾼다', async () => {
  vi.stubGlobal('fetch', async () => reply(server))
  expect(await fetchMyInfo({})).toEqual({
    email: 'a@example.com', name: '김민준', nickname: '도시남자', phone: '', birthDate: '1995-03-12',
    marketingAgreed: true, provider: 'KAKAO', joinedAt: '2026-11-02',
  })
})

it('수정할 때 바꿀 수 있는 값만 보낸다', async () => {
  let sent
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method, body }) => { sent = { url, method, body: JSON.parse(body) }; return reply(server) })
  const info = { email: 'a@example.com', name: '김민준', nickname: '새이름', phone: '010-1234-5678', birthDate: '1995-03-12', marketingAgreed: false }
  await updateMyInfo({ ...info, provider: 'KAKAO', joinedAt: '2026-11-02' })
  expect(sent).toEqual({ url: '/api/members/me', method: 'PATCH', body: info })
})
