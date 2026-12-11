import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { fetchAddresses, saveAddress } from './addressApi.js'

const sent = []
const server = { addressId: 3, addressName: '집', recipientName: '김', recipientPhone: '010-1234-5678', postalCode: '06236', address: '테헤란로 1', detailAddress: null, isDefault: true }
const screen = { addressId: 3, label: '집', recipient: '김', phone: '010-1234-5678', postalCode: '06236', address: '테헤란로 1', detailAddress: '', isDefault: true }

beforeEach(() => {
  sent.length = 0
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method = 'GET', body }) => {
    sent.push({ method, url, body: body && JSON.parse(body) })
    return new Response(JSON.stringify(method === 'GET' ? [server] : server), { headers: { 'Content-Type': 'application/json' } })
  })
})
afterEach(() => vi.unstubAllGlobals())

it('서버의 배송지를 화면이 쓰는 모양으로 바꾼다', async () => {
  expect(await fetchAddresses({})).toEqual([screen])
})

it('등록은 기본 여부까지 한 번에 보낸다', async () => {
  await saveAddress({ ...screen, addressId: undefined }, false)
  expect(sent).toHaveLength(1)
  expect(sent[0]).toMatchObject({ method: 'POST', url: '/api/addresses', body: { addressName: '집', detailAddress: '', isDefault: true } })
})

it('수정은 새로 기본으로 고른 때만 기본 지정을 한 번 더 부른다', async () => {
  await saveAddress(screen, true)
  expect(sent.map((s) => `${s.method} ${s.url}`)).toEqual(['PATCH /api/addresses/3'])
  expect(sent[0].body.detailAddress).toBe('') // 빈 값도 보내야 지워진다
  await saveAddress(screen, false)
  expect(sent.slice(1).map((s) => `${s.method} ${s.url}`)).toEqual(['PATCH /api/addresses/3', 'PUT /api/addresses/3/default'])
})
