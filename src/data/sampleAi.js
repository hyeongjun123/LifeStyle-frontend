// AI 자연어 검색(S-03) 샘플 엔진. 실제로는 서버가 LLM·임베딩으로 처리한다 (F-AIS-02~09).
// API: POST /api/ai/recommendations { query } → { searchId, conditions, items: [{ productId, reason }] }
//      GET  /api/ai/recommendations/{searchId}?sort=&page= → LLM을 다시 부르지 않고 정렬·페이지만
// 여기서는 문장에서 낱말을 찾아 조건을 뽑고, 태그와 겹치는 정도로 순위를 매긴다.
import { sampleAccountSummary } from './sampleAccount.js'
import { getSampleDetail } from './sampleProductDetail.js'
import { categoryName, sampleProducts, subCategories } from './sampleProducts.js'

export const AI_DAILY_LIMIT = 20 // 회원별 하루 AI 검색 한도 (F-COM-04), 한국 시각 자정에 초기화
export const aiExamples = [
  '출근할 때 입을 10만원 이하 셔츠',
  '주말에 편하게 입을 네이비 바지',
  '거실에 둘 따뜻한 느낌의 패브릭 의자',
  '폭 1000mm 이하 원목 수납장',
]

// 낱말 → 하위 카테고리(DB tblCategory 이름). '상의'·'바지'처럼 묶어 말하면 여러 하위 카테고리로 찾는다.
const typeWords = [
  [[/(?<!티)셔츠/, '와이셔츠'], ['셔츠']],
  [['티셔츠', '반팔', '맨투맨'], ['티셔츠']],
  [['니트', '스웨터'], ['니트']],
  [['재킷', '자켓', '코트', '아우터', '블레이저'], ['아우터']],
  [['상의'], ['티셔츠', '셔츠', '니트']],
  [['데님', '청바지'], ['데님']],
  [['팬츠', '바지', '슬랙스', '하의'], ['팬츠', '데님']],
  [['소파', '카우치'], ['소파']],
  [['의자', '체어', '암체어'], ['의자']],
  [['테이블', '식탁', '책상'], ['테이블']],
  [['선반', '수납', '책장'], ['수납장']],
  [['침대', '매트리스'], ['침대']],
]
const clothesTypes = subCategories.clothes.map((c) => c.name)
const categoryWords = [
  [['옷', '룩', '코디', '입을', '입기', '패션'], 'clothes'],
  [['가구', '인테리어', '원룸', '놓을', '둘 '], 'furniture'],
]
const colorWords = [
  [['블랙', '검정', '검은'], '블랙'],
  [['네이비', '남색'], '네이비'],
  [['아이보리', '크림'], '아이보리'],
  [['화이트', '흰'], '화이트'],
  [['브라운', '갈색'], '브라운'],
  [['그레이', '회색'], '그레이'],
  [['베이지'], '베이지'],
  [['블루', '파란', '하늘색'], '블루'],
  [['카키', '올리브'], '카키'],
  [['그린', '초록', '세이지'], '그린'],
]
// 분위기·상황 낱말 → 상품 태그 (비정형 조건, 실제로는 의미 검색)
const moodWords = [
  [['출근', '오피스', '회사', '하객', '면접'], '출근 복장', ['출근', '클래식']],
  [['편하게', '편한', '주말', '데일리', '캐주얼'], '편안한 데일리', ['데일리', '캐주얼']],
  [['데이트', '약속'], '데이트', ['데이트']],
  [['여행', '휴가'], '여행', ['여행']],
  [['운동', '러닝', '헬스'], '운동', ['운동']],
  [['따뜻', '포근', '겨울', '가을'], '따뜻한 느낌', ['따뜻한', '아늑한', '울', '가을', '겨울']],
  [['여름', '시원'], '여름', ['여름', '린넨']],
  [['우드', '내추럴'], '우드·내추럴', ['원목', '내추럴']],
  [['미니멀', '깔끔', '심플'], '미니멀', ['미니멀', '미니멀 인테리어', '깔끔한']],
  [['쉬', '휴식', '독서', '아늑'], '아늑함', ['아늑한']],
  [['거실'], '거실', ['거실']],
  [['침실', '안방'], '침실', ['침실']],
  [['서재', '공부', '작업'], '서재', ['서재']],
  [['원룸', '자취'], '원룸', ['원룸']],
  [['식사', '식탁', '다이닝', '주방'], '주방·식사', ['주방']],
]
// 소재 낱말 → 소재 이름(DB tblMaterial). 소재를 말하면 꼭 맞아야 하는 조건으로 본다.
// 가구 린넨은 DB에서 '패브릭'이다. '울'은 '겨울'·'어울리는'과 헷갈리지 않게 따로 떨어진 낱말만 본다.
const materialWords = [
  [['원목', '나무'], '원목', ['원목']],
  [['패브릭', '천 소재'], '패브릭', ['패브릭']],
  [['린넨', '리넨'], '린넨', ['린넨', '패브릭']],
  [['가죽', '레더'], '가죽', ['가죽']],
  [['메탈', '철재', '스틸'], '철재', ['철재']],
  [['유리'], '유리', ['유리']],
  [['코튼', '순면'], '면', ['면']],
  [[/(?<![가-힣])울(?![가-힣])/], '울', ['울']],
]
const has = (q, words) => words.some((w) => (w instanceof RegExp ? w.test(q) : q.includes(w)))
const manwon = (s) => Number(s.replace(/,/g, '')) * 10000

// F-AIS-02 의도·조건 분석
export function analyze(query) {
  const q = query.replace(/\s+/g, ' ').trim()
  const types = [...new Set(typeWords.filter(([w]) => has(q, w)).flatMap(([, t]) => t))]
  const typeCategory = types.map((t) => (clothesTypes.includes(t) ? 'clothes' : 'furniture'))
  const categories = [...new Set([...typeCategory, ...categoryWords.filter(([w]) => has(q, w)).map(([, c]) => c)])]
  const color = colorWords.find(([w]) => has(q, w))?.[1] ?? null
  const moods = moodWords.filter(([w]) => has(q, w)).map(([, label, tags]) => ({ label, tags }))

  const materials = materialWords.filter(([w]) => has(q, w)).map(([, label, names]) => ({ label, names }))

  let minPrice = null
  let maxPrice = null
  const band = q.match(/(\d[\d,]*)\s*만\s*원\s*대/)
  const upper = q.match(/(\d[\d,]*)\s*만\s*원\s*(이하|까지|안쪽|미만|아래)/)
  const lower = q.match(/(\d[\d,]*)\s*만\s*원\s*(이상|넘는|부터)/)
  if (band) { minPrice = manwon(band[1]); maxPrice = minPrice + 10 ** band[1].replace(/,/g, '').length * 10000 - 1 }
  if (upper) maxPrice = manwon(upper[1]) - (upper[2] === '미만' ? 1 : 0)
  if (lower) minPrice = manwon(lower[1])
  const width = q.match(/(폭|가로|너비)\s*(\d[\d,]*)\s*(mm|cm|밀리|센티)?\s*(이하|까지|안쪽|미만)/)
  const priceLabel = [band && `${band[1]}만원대`, lower && `${lower[1]}만원 이상`,
    upper && `${upper[1]}만원 ${upper[2] === '미만' || upper[2] === '아래' ? '미만' : '이하'}`].filter(Boolean).join(' · ') || null
  const maxWidth = width ? Number(width[2].replace(/,/g, '')) * (/cm|센티/.test(width[3] ?? '') ? 10 : 1) : null

  const nothing = !categories.length && !types.length && !color && !moods.length && !materials.length && minPrice === null && maxPrice === null && maxWidth === null
  return { outOfScope: nothing, categories, types, color, minPrice, maxPrice, priceLabel, maxWidth, moods, materials }
}

// 화면에 보여 줄 '이해한 조건' 칩
export function conditionChips(c) {
  const chips = []
  if (c.categories.length) chips.push(['분류', c.categories.map((x) => categoryName[x]).join('·')])
  if (c.types.length) chips.push(['종류', c.types.join('·')])
  if (c.priceLabel) chips.push(['가격', c.priceLabel])
  if (c.color) chips.push(['색상', c.color])
  if (c.maxWidth !== null) chips.push(['가로', `${c.maxWidth.toLocaleString('ko-KR')}mm 이하`])
  c.materials.forEach((m) => chips.push(['소재', m.label]))
  c.moods.forEach((m) => chips.push(['분위기', m.label]))
  return chips
}

// F-AIS-04~09: 조건 검색 → 분위기 점수 → 추천 이유. 품절·판매 중지 상품은 추천하지 않는다.
function recommend(c) {
  const picked = []
  sampleProducts.forEach((p, order) => {
    if (p.soldOut) return
    const d = getSampleDetail(p.id)
    const options = d.options.filter((o) => o.stock > 0)
    if (!options.length) return
    if (c.categories.length && !c.categories.includes(p.category)) return
    if (c.types.length && !c.types.includes(p.type)) return
    if (c.color && p.color !== c.color) return
    if (c.minPrice !== null && p.price < c.minPrice) return
    if (c.maxPrice !== null && p.price > c.maxPrice) return
    const fit = c.maxWidth === null ? null : options.find((o) => o.widthMm !== undefined && o.widthMm <= c.maxWidth)
    if (c.maxWidth !== null && !fit) return
    const productMaterials = d.materials.map(([m]) => m)
    if (!c.materials.every((m) => m.names.some((n) => productMaterials.includes(n)))) return
    const words = [...p.tags, ...productMaterials]
    const moodHits = c.moods.filter((m) => m.tags.some((t) => words.includes(t)))
    // 분위기만 말한 요청은 그 분위기와 맞는 상품만 (억지 추천 금지, F-AIS-11)
    if (c.moods.length && !moodHits.length && !c.types.length) return

    const reasons = []
    if (c.minPrice !== null || c.maxPrice !== null) reasons.push(`${p.price.toLocaleString('ko-KR')}원으로 원하는 가격대에 맞아요`)
    if (c.color) reasons.push(`${p.color} 색상이에요`)
    if (fit) reasons.push(`가로 ${fit.widthMm.toLocaleString('ko-KR')}mm라 공간 조건에 들어가요`)
    if (c.materials.length) reasons.push(`${c.materials.map((m) => m.label).join('·')} 소재예요`)
    if (moodHits.length) {
      const tags = [...new Set(moodHits.flatMap((m) => m.tags.filter((t) => words.includes(t))))]
      reasons.push(`${tags.map((t) => `'${t}'`).join('·')} 특징이 요청한 분위기(${moodHits.map((m) => m.label).join('·')})와 맞아요`)
    }
    if (!reasons.length) reasons.push(`${p.type} 중 평점이 높은 상품이에요`)
    if (p.reviewCount >= 10) reasons.push(`리뷰 ${p.reviewCount}개, 평균 ${p.rating.toFixed(1)}점이에요`)
    picked.push({ product: p, order, moodCount: moodHits.length, score: moodHits.length * 10 + (p.rating ?? 0), reason: reasons.join('. ') + '.' })
  })
  // 분위기가 맞는 상품이 하나라도 있으면 안 맞는 상품은 빼고 추천한다
  const matched = picked.some((r) => r.moodCount) ? picked.filter((r) => r.moodCount) : picked
  return matched.sort((a, b) => b.score - a.score).map((r, i) => ({ ...r, rank: i }))
}

// 검색 세션: 같은 문장은 다시 계산하지 않고 횟수도 쓰지 않는다 (F-COM-04 결과 재사용)
const sessions = new Map()
export const cachedSearch = (query) => sessions.get(query.trim()) ?? null

export class AiError extends Error {
  constructor(code, message) { super(message); this.code = code }
}

const pending = new Map() // 진행 중인 같은 문장 요청은 하나로 묶는다 (중복 호출 방지)
// limited: 샘플 횟수를 세고 막을지. 실제 회원은 횟수를 서버가 세므로 false (서버 API가 붙기 전까지 이 샘플 엔진을 같이 쓴다)
export function searchAi(query, { limited = true } = {}) {
  const q = query.trim()
  if (sessions.has(q)) return Promise.resolve(sessions.get(q))
  if (pending.has(q)) return pending.get(q)
  const request = new Promise((resolve, reject) => {
    if (limited && sampleAccountSummary.aiRemaining <= 0) { reject(new AiError('AI_LIMIT', '오늘 AI 검색 횟수를 모두 썼어요.')); return }
    setTimeout(() => {
      // 화면 확인용: 문장에 '오류 테스트'를 넣으면 AI 응답 실패를 흉내 낸다 (실패는 횟수에서 빼지 않는다)
      if (q.includes('오류 테스트')) { reject(new AiError('AI_TIMEOUT', 'AI 응답이 늦어져 요청을 멈췄어요.')); return }
      if (limited) sampleAccountSummary.aiRemaining -= 1
      const conditions = analyze(q)
      const result = {
        searchId: `s-${sessions.size + 1}`, query: q, conditions,
        chips: conditionChips(conditions),
        items: conditions.outOfScope ? [] : recommend(conditions),
      }
      sessions.set(q, result)
      resolve(result)
    }, 1600)
  }).finally(() => pending.delete(q))
  pending.set(q, request)
  return request
}
