import { afterEach, expect, it, vi } from 'vitest'
import { changeStock, deleteAdminProduct, fetchAdminProducts, fetchStockOptions, setSaleStatus } from './adminProductApi.js'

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
