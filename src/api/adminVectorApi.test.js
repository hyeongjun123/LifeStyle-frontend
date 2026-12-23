import { afterEach, expect, it, vi } from 'vitest'
import { fetchVectorStatus, registerMissingVectors, retryVector, vectorErrorText } from './adminVectorApi.js'

afterEach(() => vi.unstubAllGlobals())
const reply = (body) => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })

it('상태별 개수와 상품 목록을 화면 모양으로 바꾼다', async () => {
  let asked
  vi.stubGlobal('fetch', async (url) => {
    asked = url
    return reply({
      pending: 3, done: 480, failed: 1, notRegistered: 223,
      products: {
        items: [{ productId: 7, productName: '셔츠', operationType: 'UPDATE', syncStatus: 'FAILED', retryCount: 2, errorMessage: 'ClientException: 429', nextRetryAt: null, updatedAt: '2026-12-23T15:20:30.123' }],
        page: 2, size: 20, totalElements: 21, totalPages: 2,
      },
    })
  })
  expect(await fetchVectorStatus({ status: 'FAILED', page: 2 })).toEqual({
    counts: { NONE: 223, PENDING: 3, DONE: 480, FAILED: 1 }, totalPages: 2,
    items: [{ productId: 7, productName: '셔츠', type: 'UPDATE', status: 'FAILED', retryCount: 2, error: 'Gemini 이용 한도를 넘었어요', errorDetail: 'ClientException: 429', updatedAt: '2026-12-23 15:20', nextRetryAt: null }],
  })
  expect(asked).toBe('/api/admin/vectors/sync-status?status=FAILED&page=2&size=20')
})

it('긴 오류 원문을 짧은 이유로 바꾼다', () => {
  expect(vectorErrorText(null)).toBeNull()
  expect(vectorErrorText('ClientException: 400 INVALID_ARGUMENT. API key not valid.\nDetails: {}')).toBe('Gemini API 키가 올바르지 않아요')
  expect(vectorErrorText('IOException: 연결 끊김\nDetails: {}')).toBe('IOException: 연결 끊김')
  expect(vectorErrorText('x'.repeat(300))).toHaveLength(81)
})

it('일괄 등록과 다시 하기를 보낸다', async () => {
  const sent = []
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method }) => {
    sent.push([method, url])
    return url.endsWith('/bulk') ? reply({ alreadySaved: 483, queued: 223 }) : new Response(null, { status: 204 })
  })
  expect(await registerMissingVectors()).toEqual({ alreadySaved: 483, queued: 223 })
  await retryVector(7)
  expect(sent).toEqual([['POST', '/api/admin/vectors/bulk'], ['POST', '/api/admin/vectors/7/retry']])
})
