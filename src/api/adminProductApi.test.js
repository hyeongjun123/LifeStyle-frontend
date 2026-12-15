import { afterEach, expect, it, vi } from 'vitest'
import {
  changeStock, createAdminProduct, deleteAdminProduct, fetchAdminProducts, fetchStockOptions, productFormErrors, setSaleStatus, updateAdminProduct,
} from './adminProductApi.js'

afterEach(() => vi.unstubAllGlobals())
let sent
function mockServer(body) {
  sent = []
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method, body: data }) => {
    sent.push([method, url, data && JSON.parse(data)])
    return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } })
  })
}

it('상품 목록은 상품군을 번호로 바꿔 보내고 재고 합계를 담는다', async () => {
  mockServer({ items: [{ productId: 7, productName: '의자', brandName: null, productGroup: '가구', categoryName: '의자', basePrice: 1000,
    saleStatus: 'SOLD_OUT', mainImageUrl: null, totalStock: 0, optionCount: 2, soldOutOptionCount: 2, updatedAt: '2026-12-11T10:00:00' }], totalPages: 1, totalElements: 1 })
  const page = await fetchAdminProducts({ status: 'SOLD_OUT', category: 'furniture', keyword: '' })
  expect(sent[0][1]).toBe('/api/admin/products?saleStatus=SOLD_OUT&categoryId=2&page=1&size=20')
  expect(page.items[0]).toEqual({ productId: 7, name: '의자', brand: null, group: '가구', type: '의자', price: 1000, saleStatus: 'SOLD_OUT',
    imageUrl: null, stock: 0, optionCount: 2, soldOutCount: 2, updatedAt: '2026-12-11' })
})

it('옵션 재고를 읽고, 고칠 때는 보던 재고를 함께 보낸다', async () => {
  mockServer([{ optionId: 3, optionName: '블랙 / M', price: 30000, stock: 4, optionStatus: 'ON_SALE' }])
  expect(await fetchStockOptions({ productId: 7 })).toEqual([{ optionId: 3, name: '블랙 / M', price: 30000, stock: 4, status: 'ON_SALE' }])
  mockServer({ optionId: 3, productId: 7, stock: 0, optionStatus: 'SOLD_OUT', productSaleStatus: 'SOLD_OUT' })
  expect(await changeStock(3, 0, 4)).toEqual({ stock: 0, status: 'SOLD_OUT', productStatus: 'SOLD_OUT' })
  expect(sent).toEqual([['PATCH', '/api/admin/options/3/stock', { stock: 0, expectedStock: 4 }]])
})

it('판매 상태 변경은 상태만 보내고, 서버가 정한 결과 상태(재고가 없으면 품절)를 돌려준다', async () => {
  let sent
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, options) => {
    sent = { url, method: options.method, body: JSON.parse(options.body) }
    return new Response(JSON.stringify({ productId: 7, saleStatus: 'SOLD_OUT' }), { headers: { 'Content-Type': 'application/json' } })
  })
  expect(await setSaleStatus(7, 'ON_SALE')).toEqual({ saleStatus: 'SOLD_OUT' })
  expect(sent).toEqual({ url: '/api/admin/products/7/status', method: 'PATCH', body: { saleStatus: 'ON_SALE' } })
})

it('상품 삭제는 DELETE를 보내고 204를 받는다', async () => {
  let sent
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, options) => { sent = { url, method: options.method }; return new Response(null, { status: 204 }) })
  await deleteAdminProduct(7)
  expect(sent).toEqual({ url: '/api/admin/products/7', method: 'DELETE' })
})

const lookups = {
  clothes: {
    brands: [{ brandId: 3, brandName: '모노웍스' }], sizes: [{ sizeId: 2, sizeName: 'M' }, { sizeId: 3, sizeName: 'L' }],
    materials: [{ materialId: 1, materialName: '면' }, { materialId: 8, materialName: '스판덱스' }], colors: ['블랙'],
  },
  furniture: { brands: [], sizes: [], materials: [{ materialId: 9, materialName: '원목' }], colors: ['오크'] },
  subs: { 셔츠: { categoryId: 5, required: [1, 2] }, 소파: { categoryId: 10, required: [5] } },
  tagGroups: [],
}
const file = (name) => new File(['x'], name, { type: 'image/png' })

it('상품 등록은 입력을 서버 모양으로 보내고, 사진을 대표·상세·피팅 순서로 한 장씩 올린다', async () => {
  const sent = []
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method, body }) => {
    sent.push([method, url, body instanceof FormData ? Object.fromEntries([...body.entries()].map(([k, x]) => [k, x instanceof File ? x.name : x])) : JSON.parse(body)])
    if (url === '/api/admin/products') {
      return new Response(JSON.stringify({ productId: 300, saleStatus: 'ON_SALE', colors: [{ productColorId: 77, colorName: '블랙' }], options: [] }), { status: 201, headers: { 'Content-Type': 'application/json' } })
    }
    if (body.get('imageType') === 'DETAIL') return new Response(JSON.stringify({ code: 'INVALID_INPUT', errors: [] }), { status: 400, headers: { 'Content-Type': 'application/json' } })
    return new Response('{}', { status: 201, headers: { 'Content-Type': 'application/json' } })
  })
  const v = {
    category: 'clothes', type: '셔츠', name: ' 옥스퍼드 셔츠 ', brand: '3', price: '59000', color: '블랙', description: '데일리 셔츠',
    materials: [{ name: '면', ratio: '95' }, { name: '스판덱스', ratio: '5' }, { name: '', ratio: '' }], tagIds: [1, 6],
    options: [{ size: 'M', extraPrice: 0, stock: '3' }, { size: 'L', extraPrice: '1000', stock: 0 }],
    images: [{ file: file('main.png') }, { file: file('detail.png') }], fittingImage: { file: file('fit.png') },
  }
  expect(await createAdminProduct(v, lookups)).toEqual({ productId: 300, saleStatus: 'ON_SALE', failedImages: 1 })
  expect(sent[0]).toEqual(['POST', '/api/admin/products', {
    categoryId: 5, brandId: 3, productName: '옥스퍼드 셔츠', description: '데일리 셔츠', basePrice: 59000, colors: ['블랙'],
    materials: [{ materialId: 1, ratio: 95 }, { materialId: 8, ratio: 5 }], tagIds: [1, 6],
    options: [{ priceAdjustment: 0, stock: 3, sizeId: 2 }, { priceAdjustment: 1000, stock: 0, sizeId: 3 }],
  }])
  expect(sent.slice(1)).toEqual([
    ['POST', '/api/admin/products/300/images', { image: 'main.png', imageType: 'MAIN' }],
    ['POST', '/api/admin/products/300/images', { image: 'detail.png', imageType: 'DETAIL', sortOrder: '1' }],
    ['POST', '/api/admin/products/300/images', { image: 'fit.png', imageType: 'FITTING', productColorId: '77' }],
  ])
})

it('가구 등록은 혼용률·사이즈 없이 옵션마다 치수를 보낸다', async () => {
  let body
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, options) => {
    if (url === '/api/admin/products') body = JSON.parse(options.body)
    return new Response(JSON.stringify({ productId: 301, saleStatus: 'SOLD_OUT', colors: [], options: [] }), { status: 201, headers: { 'Content-Type': 'application/json' } })
  })
  const v = {
    category: 'furniture', type: '소파', name: '소파', brand: 'FORM & ROOM', price: '500000', color: '', description: '3인용',
    materials: [{ name: '원목', ratio: '' }], tagIds: [20], images: [{ file: file('a.png') }], fittingImage: null,
    options: [{ name: '기본', widthMm: '2000', depthMm: '900', heightMm: '800', extraPrice: 0, stock: 0 }],
  }
  expect(await createAdminProduct(v, lookups)).toEqual({ productId: 301, saleStatus: 'SOLD_OUT', failedImages: 0 })
  expect(body).toMatchObject({
    categoryId: 10, brandId: null, colors: [], materials: [{ materialId: 9 }],
    options: [{ priceAdjustment: 0, stock: 0, optionName: '기본', furnitureSpec: { widthMm: 2000, depthMm: 900, heightMm: 800 } }],
  })
})

it('등록 오류를 입력칸별 첫 메시지로 바꾸고, 붙일 곳이 없으면 form에 둔다', () => {
  expect(productFormErrors({
    status: 400, errors: [
      { field: 'materials', message: '혼용률 합계가 100%여야 합니다.' }, { field: 'materials[0].ratio', message: '두 번째' },
      { field: 'options[1].sizeId', message: '사이즈를 골라 주세요.' }, { field: 'tagIds', message: '필수 분류: 계절' }, { field: 'productName', message: '상품명' },
    ],
  })).toEqual({ materials: '혼용률 합계가 100%여야 합니다.', options: '사이즈를 골라 주세요.', tagIds: '필수 분류: 계절', name: '상품명' })
  expect(productFormErrors({ status: 0, message: '서버에 연결할 수 없습니다.', errors: [] })).toEqual({ form: '서버에 연결할 수 없습니다.' })
})

it('상품 수정은 이미 있는 옵션을 번호·보던 재고로 보내고, 사진은 바뀐 자리부터 다시 올린 뒤 이전 대표를 지운다', async () => {
  const sent = []
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, init = {}) => {
    const { method = 'GET', body } = init
    if (method === 'GET') return new Response(new Blob(['img'], { type: 'image/jpeg' }))
    sent.push([method, url, body instanceof FormData ? Object.fromEntries([...body.entries()].map(([k, x]) => [k, x instanceof File ? x.name : x])) : body && JSON.parse(body)])
    if (method === 'PUT') return new Response(JSON.stringify({ productId: 40, saleStatus: 'ON_SALE', colors: [{ productColorId: 7, colorName: '블랙' }], options: [] }), { headers: { 'Content-Type': 'application/json' } })
    return new Response(method === 'DELETE' ? null : '{}', { status: method === 'DELETE' ? 204 : 201, headers: { 'Content-Type': 'application/json' } })
  })
  const before = [{ imageId: 1, url: '/images/a/main.jpg' }, { imageId: 2, url: '/images/a/d1.jpg' }, { imageId: 3, url: '/images/a/d2.jpg' }]
  const v = {
    category: 'clothes', type: '셔츠', name: '셔츠', brand: '', price: '59000', color: '블랙', colors: ['블랙'], description: '설명',
    materials: [{ name: '면', ratio: '100' }], tagIds: [1, 6],
    options: [{ optionId: 11, color: '블랙', size: 'M', extraPrice: 0, stock: '4', originalStock: 3 }, { size: 'L', extraPrice: '1000', stock: '2' }],
    originalImages: before, images: [before[2], { file: file('new.png') }],
    originalFitting: { imageId: 9, url: '/images/a/fit.png' }, fittingImage: null,
  }
  expect(await updateAdminProduct(40, v, lookups)).toEqual({ productId: 40, saleStatus: 'ON_SALE', failedImages: 0 })
  expect(sent[0]).toEqual(['PUT', '/api/admin/products/40', {
    categoryId: 5, brandId: null, productName: '셔츠', description: '설명', basePrice: 59000, colors: ['블랙'],
    materials: [{ materialId: 1, ratio: 100 }], tagIds: [1, 6],
    options: [{ optionId: 11, color: '블랙', priceAdjustment: 0, stock: 4, expectedStock: 3, sizeId: 2 }, { priceAdjustment: 1000, stock: 2, color: '블랙', sizeId: 3 }],
  }])
  expect(sent.slice(1)).toEqual([
    ['DELETE', '/api/admin/products/40/images/2', undefined],
    ['DELETE', '/api/admin/products/40/images/3', undefined],
    ['POST', '/api/admin/products/40/images', { image: 'd2.jpg', imageType: 'MAIN' }],
    ['DELETE', '/api/admin/products/40/images/1', undefined],
    ['POST', '/api/admin/products/40/images', { image: 'new.png', imageType: 'DETAIL', sortOrder: '1' }],
    ['DELETE', '/api/admin/products/40/images/9', undefined],
  ])
})

it('사진 순서가 그대로면 새 사진만 뒤에 올린다', async () => {
  const sent = []
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method }) => {
    sent.push([method, url])
    return new Response(JSON.stringify({ productId: 41, saleStatus: 'SOLD_OUT', colors: [], options: [] }), { headers: { 'Content-Type': 'application/json' } })
  })
  const before = [{ imageId: 1, url: '/m.jpg' }, { imageId: 2, url: '/d.jpg' }]
  const v = {
    category: 'furniture', type: '소파', name: '소파', brand: '', price: '1', color: '', colors: [], description: 'x', materials: [{ name: '원목', ratio: '' }], tagIds: [],
    options: [{ optionId: 5, name: '기본', widthMm: '1', depthMm: '2', heightMm: '3', extraPrice: 0, stock: 0, originalStock: 0 }],
    originalImages: before, images: [...before, { file: file('n.png') }], originalFitting: null, fittingImage: null,
  }
  expect((await updateAdminProduct(41, v, lookups)).failedImages).toBe(0)
  expect(sent.map(([m, u]) => `${m} ${u}`)).toEqual(['PUT /api/admin/products/41', 'POST /api/admin/products/41/images'])
})

it('가구 배치 사진은 옵션마다 PLACEMENT로 올리고, 빠진 옵션·바뀐 사진의 이전 사진은 먼저 지운다', async () => {
  const sent = []
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method, body }) => {
    sent.push([method, url, body instanceof FormData ? `${body.get('imageType')} ${body.get('productOptionId')} ${body.get('image').name}` : undefined])
    const options = [{ optionId: 5, optionName: '기본' }, { optionId: 6, optionName: '라지' }, { optionId: 8, optionName: '미니' }]
    return new Response(JSON.stringify({ productId: 42, saleStatus: 'ON_SALE', colors: [], options }), { headers: { 'Content-Type': 'application/json' } })
  })
  const photos = [{ imageId: 1, url: '/m.jpg' }]
  const opt = (extra) => ({ widthMm: '1', depthMm: '2', heightMm: '3', extraPrice: 0, stock: 1, originalStock: 1, ...extra })
  const v = {
    category: 'furniture', type: '소파', name: '소파', brand: '', price: '1', color: '', colors: [], description: 'x', materials: [{ name: '원목', ratio: '' }], tagIds: [],
    options: [
      opt({ optionId: 5, name: '기본', placementImage: { imageId: 30, url: '/p5.jpg' } }), // 그대로
      opt({ optionId: 6, name: '라지', placementImage: { file: file('large.png'), url: 'blob:1' } }), // 바꿈
      opt({ name: ' 미니 ', placementImage: { file: file('mini.png'), url: 'blob:2' } }), // 새 옵션
    ],
    originalImages: photos, images: photos, originalFitting: null, fittingImage: null,
    originalPlacements: [{ optionId: 5, imageId: 30 }, { optionId: 6, imageId: 31 }, { optionId: 7, imageId: 32 }], // 7번 옵션은 뺐다
  }
  expect((await updateAdminProduct(42, v, lookups)).failedImages).toBe(0)
  expect(sent.slice(1).map((s) => s.filter(Boolean).join(' '))).toEqual([
    'DELETE /api/admin/products/42/images/31',
    'DELETE /api/admin/products/42/images/32',
    'POST /api/admin/products/42/images PLACEMENT 6 large.png',
    'POST /api/admin/products/42/images PLACEMENT 8 mini.png',
  ])
})
