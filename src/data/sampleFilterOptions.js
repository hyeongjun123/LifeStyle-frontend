// 개발 중 백엔드가 꺼져 있을 때 쓰는 필터 선택지. GET /api/filters와 같은 조건을 받고 같은 모양으로 돌려준다.
// 번호와 이름은 DB 더미(database/dummy/dummy.sql)의 브랜드·사이즈·소재와 같다.
import { PRODUCT_COLORS } from '../utils/productColors.js'

const brands = [
  [4, '그레이랩', 'clothes'], [1, '노스라인', 'clothes'], [3, '모노웍스', 'clothes'], [7, '소프트룸', 'furniture'],
  [6, '스틸하우스', 'furniture'], [2, '어반데일리', 'clothes'], [5, '우드앤코', 'furniture'],
]
const sizes = ['S', 'M', 'L', 'XL', '28', '30', '32', '34', 'FREE'].map((name, i) => [i + 1, name])
const materials = [
  '면', '폴리에스터', '울', '캐시미어', '린넨', '나일론', '레이온', '스판덱스', '원목', 'MDF',
  '철재', '유리', '대리석', '아크릴', '석재', '라탄', '페이퍼코드', '가죽', '패브릭', '플라스틱',
].map((name, i) => [i + 1, name])
const materialIds = { clothes: [1, 2, 3, 4, 5, 6, 7, 8, 14, 18, 19], furniture: [9, 10, 11, 12, 13, 15, 16, 17, 18, 19, 20] }

const toOptions = (rows) => rows.map(([value, label]) => ({ value: String(value), label }))

export function sampleFilterOptions({ category }) {
  return {
    brands: toOptions(brands.filter(([, , c]) => category === 'all' || c === category)),
    sizes: category === 'furniture' ? [] : toOptions(sizes),
    materials: toOptions(category === 'all' ? materials : materials.filter(([id]) => materialIds[category].includes(id))),
    colors: PRODUCT_COLORS,
  }
}

const nameOf = (rows) => (id) => rows.find(([value]) => String(value) === String(id))?.[1]
export const sampleBrandName = nameOf(brands)
export const sampleSizeName = nameOf(sizes)
export const sampleMaterialName = nameOf(materials)
