import { afterEach, expect, it, vi } from 'vitest'
import { cachedServerSearch, searchAiServer, toAiSearchError } from './aiApi.js'

afterEach(() => vi.unstubAllGlobals())

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const categories = [{ categoryId: 1, categoryName: '의류', categoryType: 'CLOTHING', children: [{ categoryId: 11, categoryName: '셔츠', children: [] }] }]
const card = (productId, extra = {}) => ({
  productId, productName: `상품${productId}`, brandName: '모노웍스', categoryId: 11, basePrice: 39000,
  mainImageUrl: `/images/${productId}.jpg`, averageRating: 4.5, reviewCount: 2, soldOut: false, tags: ['출근'], ...extra,
})

it('문장을 보내고, 받은 상품 카드를 비슷한 순서 그대로 화면 결과로 바꾼다. 같은 문장은 다시 부르지 않는다', async () => {
  const sent = []
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=t1' })
  vi.stubGlobal('fetch', async (url, options) => {
    if (url === '/api/categories') return json(categories)
    sent.push({ url, method: options.method, body: JSON.parse(options.body), csrf: options.headers['X-XSRF-TOKEN'] })
    return json({ message: '출근용으로 골랐어요.', products: [card(7), card(3, { soldOut: true })], reasons: { 7: '단정해서 출근할 때 좋아요.' } })
  })
  const result = await searchAiServer('  출근용 셔츠  ')
  expect(sent).toEqual([{ url: '/api/ai/recommendations', method: 'POST', body: { question: '출근용 셔츠' }, csrf: 't1' }])
  expect(result).toMatchObject({ query: '출근용 셔츠', message: '출근용으로 골랐어요.', chips: [], fromServer: true, picked: true, conditions: { outOfScope: false } })
  expect(result.items.map((i) => [i.product.id, i.rank, i.reason])).toEqual([[7, 0, '단정해서 출근할 때 좋아요.'], [3, 1, null]])
  expect(result.items[0].product).toMatchObject({ name: '상품7', type: '셔츠', price: 39000, imageUrl: '/images/7.jpg', rating: 4.5 })

  expect(cachedServerSearch('출근용 셔츠')).toBe(result)
  await searchAiServer('출근용 셔츠')
  expect(sent).toHaveLength(1)
})

it('상품이 없으면 빈 목록과 서버의 안내 문구를 그대로 준다', async () => {
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url) => (url === '/api/categories'
    ? json(categories)
    : json({ message: '남성 의류와 가구만 판매중입니다. 다른 상품은 조금만 기다려 주세요.', products: [] })))
  const result = await searchAiServer('강아지 사료')
  expect(result.items).toEqual([])
  expect(result.message).toContain('남성 의류와 가구만')
})

it('실패하면 화면 오류로 바꾸고, 다음에 같은 문장으로 다시 시도할 수 있다', async () => {
  vi.stubGlobal('document', { cookie: '' })
  let fail = true
  vi.stubGlobal('fetch', async (url) => {
    if (url === '/api/categories') return json(categories)
    return fail ? json({ code: 'AI_SERVICE_UNAVAILABLE', message: 'AI 서비스 오류' }, 503) : json({ message: '상품 1개를 찾았어요.', products: [card(1)] })
  })
  await expect(searchAiServer('여름 반바지')).rejects.toMatchObject({ code: 'AI_UNAVAILABLE' })
  expect(cachedServerSearch('여름 반바지')).toBeNull()
  fail = false
  expect(await searchAiServer('여름 반바지')).toMatchObject({ items: [{ reason: null }], picked: false }) // reasons가 없는 응답
  expect(cachedServerSearch('여름 반바지')).toBeNull() // 이유 없는 결과는 기억하지 않는다
})

it('서버 오류 종류별 화면 오류', () => {
  expect(toAiSearchError({ status: 400, errors: [{ field: 'question', message: '300자까지 입력할 수 있습니다.' }] }))
    .toMatchObject({ code: 'INVALID', message: '300자까지 입력할 수 있습니다.' })
  expect(toAiSearchError({ status: 429 }).code).toBe('AI_LIMIT')
  expect(toAiSearchError({ status: 503 }).code).toBe('AI_UNAVAILABLE')
  expect(toAiSearchError({ status: 0 }).code).toBe('NETWORK')
  expect(toAiSearchError({ status: 500 }).code).toBe('FAILED')
})
