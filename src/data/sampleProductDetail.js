// 상품 상세(C-02 의류 / F-02 가구) 샘플 데이터. API가 붙으면 GET /api/products/{productId} 응답으로 바꾼다.
// 옵션은 상품마다 한 개 이상, 재고는 옵션별. 의류는 색상·사이즈와 사이즈별 실측, 가구는 옵션별 가로·깊이·높이(mm).
// 이미지는 화면 확인용이라 연출 컷을 함께 쓴다.
import editorialInterior from '../assets/images/editorial-interior.jpg'
import editorialMenswear from '../assets/images/editorial-menswear.jpg'
import furnitureCollection from '../assets/images/furniture-collection.jpg'
import fittingShot from '../assets/images/theme-e-fitting.jpg'
import { findSample } from './sampleProducts.js'

const clothesSizes = {
  top: ['S', 'M', 'L', 'XL'],
  bottom: ['30', '32', '34'],
}
// 사이즈별 실측(cm)
const topMeasures = (base) => clothesSizes.top.map((size, i) => ({
  size, items: [['총장', base[0] + i * 2], ['어깨너비', base[1] + i * 1.5], ['가슴단면', base[2] + i * 2.5], ['소매길이', base[3] + i * 1]],
}))
const bottomMeasures = clothesSizes.bottom.map((size, i) => ({
  size, items: [['허리단면', 39 + i * 2.5], ['엉덩이단면', 51 + i * 2], ['허벅지단면', 31 + i * 1], ['총장', 102 + i * 1]],
}))

const details = {
  jacket: {
    brand: 'FORM & ROOM', description: '울 혼방 원단으로 만든 싱글 브레스티드 재킷이에요. 어깨선을 자연스럽게 잡아 셔츠와 니트 위에 편하게 걸칠 수 있어요.',
    features: ['투 버튼 싱글 브레스티드', '안감 전체 배색', '안주머니 2개'],
    materials: [['울', 70], ['폴리에스터', 30]], color: '블랙', sizes: clothesSizes.top, stock: { S: 4, M: 8, L: 8, XL: 2 },
    measures: topMeasures([72, 45, 54, 62]), fitting: true, gallery: [fittingShot, editorialMenswear],
  },
  shirt: {
    brand: 'FORM & ROOM', description: '촘촘한 코튼 원단의 레귤러핏 셔츠예요. 단독으로도, 재킷 안에 받쳐 입기에도 좋아요.',
    features: ['버튼다운 칼라', '단추 여밈 소매', '구김이 적은 가공'],
    materials: [['면', 100]], color: '아이보리', sizes: clothesSizes.top, stock: { S: 6, M: 3, L: 0, XL: 5 },
    measures: topMeasures([74, 46, 55, 61]), fitting: true, gallery: [editorialMenswear],
  },
  knit: {
    brand: 'FORM & ROOM', description: '도톰한 골지 조직의 크루넥 니트예요. 몸에 가볍게 붙는 슬림핏이에요.',
    features: ['골지 조직', '목·소매 밴딩'],
    materials: [['울', 50], ['아크릴', 50]], color: '아이보리', sizes: clothesSizes.top, stock: { S: 0, M: 0, L: 0, XL: 0 },
    measures: topMeasures([66, 43, 50, 60]), fitting: true, gallery: [editorialMenswear],
  },
  denim: {
    brand: 'FORM & ROOM', description: '인디고 원단을 한 번 워싱한 스트레이트 데님이에요. 어디에나 맞추기 쉬운 기본 핏이에요.',
    features: ['스트레이트 핏', '5포켓', '지퍼 여밈'],
    materials: [['면', 98], ['폴리우레탄', 2]], color: '네이비', sizes: clothesSizes.bottom, stock: { 30: 7, 32: 9, 34: 4 },
    measures: bottomMeasures, fitting: false, gallery: [editorialMenswear],
  },
  chair: {
    brand: 'FORM & ROOM', description: '두꺼운 캔버스 시트와 원목 프레임의 라운지 체어예요. 거실 창가에 두기 좋아요.',
    features: ['분리 가능한 캔버스 시트', '오일 마감 원목 프레임'],
    materials: [['원목(애쉬)', null], ['면 캔버스', null]],
    options: [{ label: '브라운', w: 640, d: 780, h: 760, extra: 0, stock: 5 }], placement: true, gallery: [editorialInterior],
  },
  table: {
    brand: 'FORM & ROOM', description: '오크 원목 상판을 오일로 마감한 다이닝 테이블이에요. 4인 기준 1600mm, 6인 기준 1800mm 중에서 고를 수 있어요.',
    features: ['오크 원목 상판', '오일 마감', '다리 분리형(간단 조립)'],
    materials: [['오크 원목', null]],
    options: [
      { label: '오크 / 1600mm', w: 1600, d: 850, h: 740, extra: 0, stock: 4 },
      { label: '오크 / 1800mm', w: 1800, d: 900, h: 740, extra: 40000, stock: 2 },
    ], placement: true, gallery: [furnitureCollection, editorialInterior],
  },
  shelf: {
    brand: 'FORM & ROOM', description: '월넛 원목으로 짠 5단 오픈 선반이에요. 책과 오브제를 함께 두기 좋아요.',
    features: ['5단 고정 선반', '벽 고정 철물 포함'],
    materials: [['월넛 원목', null]],
    options: [{ label: '월넛', w: 900, d: 350, h: 1800, extra: 0, stock: 6 }], placement: false, gallery: [editorialInterior],
  },
  lounge: {
    brand: 'FORM & ROOM', description: '린넨 커버를 씌운 낮은 암체어예요. 등받이가 깊어 오래 앉아 있어도 편해요.',
    features: ['커버 분리 세탁', '고밀도 폼 쿠션'],
    materials: [['린넨', 55], ['면', 45]],
    options: [{ label: '아이보리', w: 780, d: 820, h: 720, extra: 0, stock: 3 }], placement: true, gallery: [furnitureCollection],
  },
}

const reviewPool = {
  clothes: [
    { author: '김*호', rating: 5, size: 'L', date: '2026-12-02', content: '평소 L 입는데 딱 맞아요. 소재가 생각보다 좋아서 출근할 때 자주 입게 되네요.' },
    { author: '이*준', rating: 4, size: 'M', date: '2026-11-25', content: '색이 사진과 거의 같아요. 어깨가 살짝 넉넉한 편이라 한 치수 작게 가도 될 것 같아요.' },
    { author: '박*우', rating: 5, size: 'XL', date: '2026-11-18', content: '가상 피팅으로 먼저 보고 샀는데 실제로도 비슷한 느낌이라 만족합니다.' },
    { author: '정*민', rating: 3, size: 'M', date: '2026-11-09', content: '전체적으로 괜찮은데 세탁 후 살짝 줄었어요. 찬물 세탁 추천해요.' },
  ],
  furniture: [
    { author: '최*석', rating: 5, size: null, date: '2026-12-01', content: '원목 결이 사진보다 더 예뻐요. 흔들림 없이 튼튼하고 마감도 깔끔합니다.' },
    { author: '한*결', rating: 4, size: null, date: '2026-11-22', content: '가구 배치로 거실에 먼저 놓아 보고 샀는데 크기가 예상과 같았어요. 조립은 20분 정도 걸렸어요.' },
    { author: '윤*재', rating: 5, size: null, date: '2026-11-15', content: '색감이 방 분위기와 잘 어울려요. 배송도 꼼꼼하게 포장돼 왔어요.' },
  ],
}

// 처음 들어 있던 상세 값 (관리자 저장 전)
export const staticDetail = (id) => details[id]

// 관리자에서 저장한 상품은 base.detail을 쓴다. 판매 중지·삭제 상품은 찾을 수 없는 상품으로 본다.
export function getSampleDetail(id) {
  const base = findSample(id)
  const d = base?.detail ?? details[id]
  if (!base || !d || base.hidden) return null
  const clothes = base.category === 'clothes'
  // 옵션: 의류는 사이즈마다 하나(색상은 상품당 하나), 가구는 규격·색상 조합마다 하나
  const options = clothes
    ? d.sizes.map((size, i) => ({ optionId: `${id}-${i}`, label: `${d.color} / ${size}`, color: d.color, size, extraPrice: d.extra?.[size] ?? 0, stock: d.stock[size] ?? 0 }))
    : d.options.map((o, i) => ({ optionId: `${id}-${i}`, label: o.label, extraPrice: o.extra, stock: o.stock, widthMm: o.w, depthMm: o.d, heightMm: o.h }))
  const pool = reviewPool[base.category]
  const reviews = base.reviewCount > 0 ? pool.slice(0, Math.min(pool.length, base.reviewCount)).map((r, i) => ({ reviewId: i + 1, ...r })) : []
  return {
    ...base, ...d, options, reviews,
    images: [base.imageUrl, ...d.gallery],
    canTry: clothes ? d.fitting : d.placement,
  }
}
