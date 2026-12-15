import { afterEach, expect, it, vi } from 'vitest'
import {
  changeStock, createAdminProduct, deleteAdminProduct, fetchAdminProducts, fetchStockOptions, productFormErrors, setSaleStatus,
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
