// 백엔드 API(/api/products, /api/main)가 준비되기 전까지 화면에서 쓰는 샘플 데이터.
// 상품 값은 sampleCatalog.js(= database/dummy/dummy.sql 상품 91개)에서 가져온다. API가 붙으면 응답으로 바꾼다.
// imageUrl은 대표 이미지(관리자 상품 관리에서 첫 번째로 둔 사진)에 해당한다.
// soldOut = 판매 중이 아님(품절 포함), hidden = 판매 중지·삭제(목록·검색·상세에서 숨김)
import { catalog } from './sampleCatalog.js'

export const imageBase = (id) => `/images/products/${id}`
export const sampleProducts = catalog.map((p, i) => ({
  id: p.id, productNo: catalog.length - i, name: p.name, category: p.category, price: p.price, color: p.color, type: p.type,
  imageUrl: `${imageBase(p.id)}/main.jpg`, rating: p.rating, reviewCount: p.reviewCount,
  saleStatus: p.status, soldOut: p.status !== 'ON_SALE', hidden: p.status === 'STOPPED' || p.status === 'DELETED',
  tags: p.tags,
}))

export const findSample = (id) => sampleProducts.find((p) => p.id === id)

// 상품 상세는 실제 API를 쓰므로 주소에 DB 상품 번호가 들어간다.
// productNo = 더미 DB를 처음부터 넣었을 때의 상품 번호(등록순 1~91). 관리자 샘플에서 새로 만든 상품은 번호가 없어 샘플 id를 쓴다.
// 목록·장바구니 등이 API로 바뀌면 이 연결은 지운다.
export const productPath = (p) => `/products/${p.productNo ?? p.id}`
export const findSampleByNo = (no) => sampleProducts.find((p) => p.productNo === Number(no))
export const categoryName = { clothes: '의류', furniture: '가구', all: '전체 상품' }

// 하위 카테고리 = DB tblCategory (database/dummy/dummy.sql)와 같은 이름·순서. 상품의 type이 이 이름이다.
// 의류의 kind(TOP/BOTTOM)는 categoryType 값으로, 가상 피팅 모델에 상의·하의를 알려 줄 때 쓴다.
export const subCategories = {
  clothes: [
    { name: '티셔츠', kind: 'TOP' }, { name: '셔츠', kind: 'TOP' }, { name: '니트', kind: 'TOP' },
    { name: '아우터', kind: 'TOP' }, { name: '팬츠', kind: 'BOTTOM' }, { name: '데님', kind: 'BOTTOM' },
  ],
  furniture: [{ name: '소파' }, { name: '테이블' }, { name: '수납장' }, { name: '침대' }, { name: '의자' }],
}
// 사이즈 = DB tblSize. 상의·하의에 따라 고를 수 있는 값
export const sizesByKind = { TOP: ['S', 'M', 'L', 'XL', 'FREE'], BOTTOM: ['28', '30', '32', '34', 'FREE'] }
export const kindOf = (type) => subCategories.clothes.find((c) => c.name === type)?.kind ?? null
