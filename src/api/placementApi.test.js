import { afterEach, expect, it, vi } from 'vitest'
import { checkPlacementSize, groupPlacementOptions, sizeCheckErrors } from './placementApi.js'
import { samplePlacementCatalog, samplePlacementProduct, sampleSizeCheck } from '../data/samplePlacement.js'

afterEach(() => vi.unstubAllGlobals())

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

const row = (productId, optionId, extra = {}) => ({
  productId, brandName: '우드앤코', productName: `가구${productId}`, categoryName: '소파', optionId, optionName: `옵션${optionId}`,
  price: 500000, widthMm: 2000.0, depthMm: 900.5, heightMm: 800, soldOut: false, placementImageUrl: `/images/p${optionId}.jpg`, ...extra,
})

it('옵션 한 줄씩 오는 목록을 서버 순서대로 상품별로 묶는다', () => {
  const products = groupPlacementOptions([
    row(7, 71, { price: 620000, soldOut: true }), row(7, 72, { price: 590000, placementImageUrl: null }), row(3, 31, { soldOut: true }),
  ])
  expect(products.map((p) => p.id)).toEqual([7, 3])
  expect(products[0]).toMatchObject({ detailPath: '/products/7', type: '소파', price: 590000, soldOut: false, imageUrl: '/images/p71.jpg' })
  expect(products[0].options[1]).toMatchObject({ optionId: 72, label: '옵션72', widthMm: 2000, depthMm: 900.5, imageUrl: null, modelUrl: null })
  expect(products[1].soldOut).toBe(true)
})

it('규격 비교는 mm 숫자로 보내고 여유를 항목별로 돌려준다', async () => {
  let sent
  vi.stubGlobal('document', { cookie: 'XSRF-TOKEN=t1' })
  vi.stubGlobal('fetch', async (url, options) => {
    sent = { url, method: options.method, body: JSON.parse(options.body) }
    return json({ result: 'OVER', furnitureWidth: 2121.0, furnitureDepth: 889, furnitureHeight: 864, widthMargin: -121.0, depthMargin: 111, heightMargin: 1536 })
  })
  const check = await checkPlacementSize({ optionId: 5, space: { width: '2000', depth: '1000', height: '2400' } })
  expect(sent).toEqual({ url: '/api/placements/size-check', method: 'POST', body: { optionId: 5, spaceWidth: 2000, spaceDepth: 1000, spaceHeight: 2400 } })
  expect(check).toEqual({ result: 'OVER', furniture: { width: 2121, depth: 889, height: 864 }, margin: { width: -121, depth: 111, height: 1536 } })
})

it('400 오류는 입력칸별 문구로, 나머지는 안내 문구로 바꾼다', () => {
  expect(sizeCheckErrors({ status: 400, errors: [{ field: 'spaceDepth', message: '0보다 커야 합니다.' }] }))
    .toEqual({ fields: { depth: '0보다 커야 합니다.' }, form: '' })
  expect(sizeCheckErrors({ status: 400, message: '잘못된 입력', errors: [{ field: 'optionId', message: '가구 옵션을 선택해 주세요.' }] }))
    .toEqual({ fields: {}, form: '가구 옵션을 선택해 주세요.' })
  expect(sizeCheckErrors({ status: 0 }).form).toMatch('다시 시도')
})

it('샘플 규격 비교도 서버와 같은 규칙으로 계산한다', async () => {
  const product = samplePlacementCatalog()[0]
  const o = product.options[0]
  expect(samplePlacementProduct({ productId: product.productNo })?.id).toBe(product.id)
  const fit = await sampleSizeCheck({ optionId: o.optionId, space: { width: String(o.widthMm), depth: '9999', height: '9999' } })
  expect(fit).toMatchObject({ result: 'FIT', margin: { width: 0 } })
  const over = await sampleSizeCheck({ optionId: o.optionId, space: { width: '10', depth: '9999', height: '9999' } })
  expect(over).toMatchObject({ result: 'OVER', margin: { width: 10 - o.widthMm } })
  expect((await sampleSizeCheck({ optionId: 'none', space: {} })).result).toBe('UNKNOWN')
})
