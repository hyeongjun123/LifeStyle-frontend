import { afterEach, expect, it, vi } from 'vitest'
import { fetchOutfit, fittingErrorOf, fittingResult, fittingStatus, requestFitting } from './fittingApi.js'

afterEach(() => vi.unstubAllGlobals())

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const detail = (productId, categoryName, extra = {}) => ({
  productId, productName: `상품${productId}`, basePrice: 30000, saleStatus: 'ON_SALE',
  category: { categoryType: 'TOP', categoryName }, colors: [{ colorName: '블랙' }], tagGroups: [], materials: [], measures: [],
  options: [{ optionId: productId * 10, optionName: '블랙 / M', sizeName: 'M', price: 30000, stock: 3, selectable: true }],
  images: [{ imageType: 'MAIN', imageUrl: `/images/${productId}.jpg` }], fittingAvailable: true, ...extra,
})

it('주소의 상품 번호로 상세를 불러와 종류마다 한 벌만 남기고, 없는 상품은 뺀다', async () => {
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url) => {
    if (url === '/api/products/3') return json(detail(3, '셔츠'))
    if (url === '/api/products/5') return json(detail(5, '티셔츠', { saleStatus: 'SOLD_OUT' }))
    if (url === '/api/products/8') return json(detail(8, '팬츠'))
    return json({ code: 'PRODUCT_NOT_FOUND' }, 404)
  })
  const outfit = await fetchOutfit({ ids: '3,5,8,99,a01' })
  expect(outfit.map((p) => p.id)).toEqual([5, 8]) // 셔츠·티셔츠는 같은 상의라 뒤에 고른 티셔츠만
  expect(outfit[0]).toMatchObject({ imageUrl: '/images/5.jpg', soldOut: true, options: [{ optionId: 50 }] })
})

it('피팅 요청은 사진과 옵션 번호를 multipart로 보낸다', async () => {
  let sent
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=t1' })
  vi.stubGlobal('fetch', async (url, options) => {
    sent = { url, method: options.method, body: options.body, csrf: options.headers['X-XSRF-TOKEN'] }
    return json({ requestKey: 'k1', status: 'PENDING' }, 202)
  })
  const file = new File(['x'], 'me.png', { type: 'image/png' })
  expect(await requestFitting({ optionIds: [11, 22], file })).toEqual({ requestKey: 'k1' })
  expect(sent).toMatchObject({ url: '/api/fittings', method: 'POST', csrf: 't1' })
  expect(sent.body.getAll('optionIds')).toEqual(['11', '22'])
  expect(sent.body.get('personImage').name).toBe('me.png')
})

it('상태는 그대로, 결과는 이미지를 받아 브라우저 안 주소로 만든다', async () => {
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('URL', { ...URL, createObjectURL: () => 'blob:result' })
  vi.stubGlobal('fetch', async (url) => (url.endsWith('/result')
    ? new Response(new Blob(['png']), { headers: { 'Content-Type': 'image/png' } })
    : json({ requestKey: 'k1', status: 'PROCESSING', imageUrl: null })))
  expect(await fittingStatus('k1')).toEqual({ status: 'PROCESSING', errorCode: null })
  expect(await fittingResult('k1')).toEqual({ imageUrl: 'blob:result', position: 'center', local: true })
})

it('서버 오류를 화면의 오류 종류로 바꾼다', () => {
  expect(fittingErrorOf({ status: 429, code: 'AI_USAGE_LIMIT_EXCEEDED' })).toEqual({ code: 'LIMIT' })
  expect(fittingErrorOf({ status: 413, code: 'FILE_TOO_LARGE' })).toEqual({ code: 'TOO_LARGE' })
  expect(fittingErrorOf({ status: 409, code: 'AI_REQUEST_IN_PROGRESS' })).toEqual({ code: 'BUSY' })
  expect(fittingErrorOf({ status: 400, code: 'INVALID_INPUT', errors: [{ field: 'optionIds', message: '같은 착용 분류는 하나만' }] }))
    .toEqual({ code: 'INVALID', message: '같은 착용 분류는 하나만' })
  expect(fittingErrorOf({ status: 500 })).toEqual({ code: 'MODEL_FAILED' })
})

it('옷 고르기 목록은 피팅 상품 API에서 받아 카드 모양으로 바꾼다', async () => {
  const { fetchFittingCatalog } = await import('./fittingApi.js')
  vi.stubGlobal('fetch', async (url) => {
    expect(url).toBe('/api/fittings/products')
    return json([
      { productId: 7, brandName: '모노웍스', productName: '옥스퍼드 셔츠', basePrice: 59000, categoryType: 'TOP', categoryName: '셔츠', saleStatus: 'SOLD_OUT', mainImageUrl: '/images/a.jpg' },
      { productId: 9, brandName: null, productName: '로퍼', basePrice: 99000, categoryType: 'SHOES', categoryName: '구두', saleStatus: 'ON_SALE', mainImageUrl: null },
    ])
  })
  expect(await fetchFittingCatalog()).toEqual([{
    id: 7, name: '옥스퍼드 셔츠', brand: '모노웍스', type: '셔츠', price: 59000,
    imageUrl: '/images/a.jpg', soldOut: true, category: 'clothes', canTry: true,
  }])
})
