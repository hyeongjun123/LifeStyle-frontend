// 상품 상세(C-02 의류 / F-02 가구) 샘플 데이터. API가 붙으면 GET /api/products/{productId} 응답으로 바꾼다.
// 값은 sampleCatalog.js(= DB 더미 상품). 옵션은 상품마다 한 개 이상, 재고는 옵션별.
// 의류는 색상 하나 × 사이즈와 사이즈별 실측, 가구는 옵션별 가로·깊이·높이(mm).
// 사진: 대표(main) + 상세 2장(의류는 착용·소재, 가구는 공간 연출·소재). 의류는 대표 사진이 피팅용 옷 사진이다.
import { catalog } from './sampleCatalog.js'
import { findSample, imageBase } from './sampleProducts.js'

const details = Object.fromEntries(catalog.map((p) => [p.id, {
  brand: p.brand, description: p.description, features: [], materials: p.materials,
  gallery: [`${imageBase(p.id)}/detail-1.jpg`, `${imageBase(p.id)}/detail-2.jpg`],
  ...(p.category === 'clothes'
    ? { color: p.color, sizes: p.sizes, stock: p.stock, measures: p.measures, fitting: true }
    : { options: p.options, placement: false }), // 가구 배치용 이미지는 아직 없다 (추가 기능)
}]))

const reviewPool = {
  clothes: [
    { author: '김*호', rating: 5, size: 'L', date: '2026-12-02', content: '평소 L 입는데 딱 맞아요. 소재가 생각보다 좋아서 출근할 때 자주 입게 되네요.' },
    { author: '이*준', rating: 4, size: 'M', date: '2026-11-25', content: '색이 사진과 거의 같아요. 어깨가 살짝 넉넉한 편이라 한 치수 작게 가도 될 것 같아요.' },
    { author: '박*우', rating: 5, size: 'XL', date: '2026-11-18', content: '가상 피팅으로 먼저 보고 샀는데 실제로도 비슷한 느낌이라 만족합니다.' },
    { author: '정*민', rating: 3, size: 'M', date: '2026-11-09', content: '전체적으로 괜찮은데 세탁 후 살짝 줄었어요. 찬물 세탁 추천해요.' },
  ],
  furniture: [
    { author: '최*석', rating: 5, size: null, date: '2026-12-01', content: '원목 결이 사진보다 더 예뻐요. 흔들림 없이 튼튼하고 마감도 깔끔합니다.' },
    { author: '한*결', rating: 4, size: null, date: '2026-11-22', content: '규격을 재 보고 샀는데 크기가 예상과 같았어요. 마감도 깔끔하고 튼튼해요.' },
    { author: '윤*재', rating: 5, size: null, date: '2026-11-15', content: '색감이 방 분위기와 잘 어울려요. 배송도 꼼꼼하게 포장돼 왔어요.' },
  ],
}

// 처음 들어 있던 상세 값 (관리자 저장 전)
export const staticDetail = (id) => details[id]

// 관리자에서 저장한 상품은 base.detail을 쓴다. 판매 중지·삭제 상품은 찾을 수 없는 상품으로 본다.
export function getSampleDetail(id, { withHidden = false } = {}) {
  const base = findSample(id)
  const d = base?.detail ?? details[id]
  if (!base || !d || (base.hidden && !withHidden)) return null
  const clothes = base.category === 'clothes'
  // 옵션: 의류는 사이즈마다 하나(색상은 상품당 하나), 가구는 규격·색상 조합마다 하나
  const options = clothes
    ? d.sizes.map((size, i) => ({ optionId: `${id}-${i}`, label: `${d.color} / ${size}`, color: d.color, size, extraPrice: d.extra?.[size] ?? 0, stock: d.stock[size] ?? 0 }))
    : d.options.map((o, i) => ({ optionId: `${id}-${i}`, label: o.label, extraPrice: o.extra, stock: o.stock, widthMm: o.w, depthMm: o.d, heightMm: o.h }))
  const pool = reviewPool[base.category]
  const reviews = base.reviewCount > 0 ? pool.slice(0, Math.min(pool.length, base.reviewCount)).map(({ size, ...r }, i) => ({ reviewId: i + 1, option: size && `${d.color} / ${size}`, ...r })) : []
  return {
    ...base, ...d, options, reviews,
    images: [base.imageUrl, ...d.gallery],
    canTry: clothes ? d.fitting : d.placement,
  }
}
