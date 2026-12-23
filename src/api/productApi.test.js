import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// 백엔드 대신 정해 둔 응답을 준다. 테스트할 때 서버를 켜지 않아도 된다.
// answers: { '/api/products/1': 응답 본문 } 또는 { '/api/products/1': [상태 코드, 응답 본문] }
let requested
function mockServer(answers) {
  requested = []
  vi.stubGlobal('fetch', async (url) => {
    requested.push(url)
    const answer = answers[url.split('?')[0]]
    const [status, body] = Array.isArray(answer) && typeof answer[0] === 'number' ? answer : [200, answer]
    return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
  })
}

// 카테고리는 한 번 불러오면 기억하므로 테스트마다 파일을 새로 불러온다
let productApi
beforeEach(async () => {
  vi.resetModules()
  productApi = await import('./productApi.js')
})
afterEach(() => vi.unstubAllGlobals())

const option = { optionId: 1, optionName: '블루 / S', sizeName: 'S', price: 29000, stock: 5, selectable: true, widthMm: null, depthMm: null, heightMm: null }
const detail = {
  productId: 1, productName: '긴팔 티셔츠', description: null, basePrice: 29000, saleStatus: 'ON_SALE',
  category: { categoryType: 'TOP', categoryName: '티셔츠' }, brand: { brandName: '어반데일리' },
  colors: [{ colorName: '블루' }], tagGroups: [{ tags: [{ tagName: '봄' }] }, { tags: [{ tagName: '데일리' }] }],
  averageRating: 5, reviewCount: 1, materials: [{ name: '면', ratio: 100 }],
  measures: [{ sizeName: 'S', items: [{ measureCode: 'LENGTH', measureValue: 71 }] }],
  options: [option], images: [], fittingAvailable: true, placementAvailable: false, wished: false,
}

describe('상품 상세 응답 변환', () => {
  const load = (changes) => {
    mockServer({ '/api/products/1': { ...detail, ...changes } })
    return productApi.fetchProduct(1)
  }

  it('고를 수 없는 옵션은 재고가 있어도 0으로 바꾼다', async () => {
    const product = await load({ options: [option, { ...option, optionId: 2, selectable: false }] })
    expect(product.options.map((o) => o.stock)).toEqual([5, 0])
  })

  it('옵션 가격에서 기본 가격을 빼 추가 금액을 구한다', async () => {
    const product = await load({ options: [option, { ...option, optionId: 2, price: 32000 }] })
    expect(product.options.map((o) => o.extraPrice)).toEqual([0, 3000])
  })

  it('대표·상세 사진만 쓰고 피팅용 사진은 뺀다', async () => {
    const product = await load({ images: [
      { imageType: 'MAIN', imageUrl: '/main.jpg' }, { imageType: 'DETAIL', imageUrl: '/d1.jpg' }, { imageType: 'FITTING', imageUrl: '/fit.jpg' },
    ] })
    expect(product.images).toEqual(['/main.jpg', '/d1.jpg'])
  })

  it('색상마다 사진을 이어 주고, 겹치는 사진은 한 번만 보여 준다', async () => {
    const product = await load({
      colors: [{ productColorId: 7, colorName: '블루' }, { productColorId: 8, colorName: '레드' }, { productColorId: 9, colorName: '블랙' }],
      images: [
        { imageType: 'MAIN', imageUrl: '/blue.jpg', productColorId: null }, { imageType: 'DETAIL', imageUrl: '/blue.jpg', productColorId: 7 },
        { imageType: 'DETAIL', imageUrl: '/red.jpg', productColorId: 8 },
      ],
    })
    expect(product.images).toEqual(['/blue.jpg', '/red.jpg'])
    expect(product.colorImages).toEqual({ 블루: '/blue.jpg', 레드: '/red.jpg' })
  })

  it('태그를 한 줄로 모으고 실측 코드를 한글로 바꾼다', async () => {
    const product = await load()
    expect(product.tags).toEqual(['봄', '데일리'])
    expect(product.measures[0].items).toEqual([['총장', 71]])
  })

  it('없는 상품은 서버가 준 상태 코드와 메시지로 오류를 던진다', async () => {
    mockServer({ '/api/products/1': [404, { code: 'PRODUCT_NOT_FOUND', message: '상품을 찾을 수 없습니다.', errors: [] }] })
    await expect(productApi.fetchProduct(1)).rejects.toMatchObject({ status: 404, code: 'PRODUCT_NOT_FOUND' })
  })
})

const categories = [
  { categoryId: 1, categoryName: '의류', categoryType: 'CLOTHING', children: [{ categoryId: 5, categoryName: '셔츠' }] },
  { categoryId: 2, categoryName: '가구', categoryType: 'FURNITURE', children: [{ categoryId: 10, categoryName: '소파' }] },
]

describe('상품 목록 요청', () => {
  const requestOf = async (conditions) => {
    mockServer({ '/api/categories': categories, '/api/products': { items: [], totalElements: 0, totalPages: 0 } })
    const result = await productApi.fetchProducts(conditions)
    return { result, params: new URL(requested.at(-1), 'http://test').searchParams }
  }

  it('고른 종류의 이름을 카테고리 번호로 바꿔 보낸다', async () => {
    const { result, params } = await requestOf({ category: 'clothes', type: ['셔츠'] })
    expect(params.get('categoryId')).toBe('5')
    expect(result.types).toEqual(['셔츠'])
  })

  it('종류를 고르지 않으면 의류나 가구 전체를 찾는다', async () => {
    const { params } = await requestOf({ category: 'furniture', type: [] })
    expect(params.get('categoryId')).toBe('2')
  })

  it('비어 있는 조건은 보내지 않는다', async () => {
    const { params } = await requestOf({ category: 'all', type: [], keyword: '', color: ['블랙'], brandId: [], page: 1 })
    expect(Object.fromEntries(params)).toEqual({ color: '블랙', page: '1' })
  })

  it('여러 개 고른 조건은 같은 이름으로 반복해 보낸다', async () => {
    const { params } = await requestOf({ category: 'all', type: ['셔츠'], color: ['블랙', '베이지'], brandId: ['1', '4'] })
    expect(params.getAll('color')).toEqual(['블랙', '베이지'])
    expect(params.getAll('brandId')).toEqual(['1', '4'])
    expect(params.getAll('categoryId')).toEqual(['5'])
  })
})

describe('메인 응답 변환', () => {
  it('신상품과 인기 상품을 카드 모양으로 바꾸고 종류 이름을 붙인다', async () => {
    const item = { productId: 7, productName: '코튼 셔츠', brandName: '모노웍스', categoryId: 5, basePrice: 39000, mainImageUrl: '/m.jpg', averageRating: 4.5, reviewCount: 2, soldOut: false, tags: ['캐주얼'] }
    mockServer({ '/api/main': { categories, newProducts: [item], popularProducts: [] } })
    const main = await productApi.fetchMain({})
    expect(main.newProducts).toEqual([
      { id: 7, name: '코튼 셔츠', brand: '모노웍스', type: '셔츠', price: 39000, imageUrl: '/m.jpg', rating: 4.5, reviewCount: 2, soldOut: false, tags: ['캐주얼'] },
    ])
    expect(main.popularProducts).toEqual([])
  })
})

describe('필터 선택지', () => {
  const answer = {
    brands: [{ brandId: 3, brandName: '모노웍스' }], sizes: [{ sizeId: 2, sizeName: 'M' }],
    materials: [{ materialId: 1, materialName: '면' }], colors: ['블랙'],
  }
  const optionsOf = async (category) => {
    mockServer({ '/api/categories': categories, '/api/filters': answer })
    return productApi.fetchFilterOptions({ category })
  }

  it('번호를 주소에 담을 글자로 바꾼다', async () => {
    expect(await optionsOf('all')).toEqual({
      brands: [{ value: '3', label: '모노웍스' }], sizes: [{ value: '2', label: 'M' }],
      materials: [{ value: '1', label: '면' }], colors: ['블랙'],
    })
    expect(requested).toEqual(['/api/filters'])
  })

  it('가구 목록에서는 가구 카테고리의 선택지를 부른다', async () => {
    await optionsOf('furniture')
    expect(requested.at(-1)).toBe('/api/filters?categoryId=2')
  })
})
