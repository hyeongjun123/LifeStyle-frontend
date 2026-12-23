import { getSampleDetail } from './sampleProductDetail.js'
import { colorsOf } from '../utils/productOptions.js'

// 가상 피팅에서 한 번에 입어 보는 옷의 종류(자리). 한 벌로 시작해 피팅 화면에서 다른 자리의 옷을 더한다.
// 종류를 늘릴 때(예: 신발, 모자)는 여기에 한 줄만 추가하면 고르기·피팅·담기 화면에 모두 반영된다.
//   { key: 'shoes', label: '신발', types: ['스니커즈', '구두'] }
// types는 하위 카테고리 이름(tblCategory)이다. 어느 자리에도 없는 종류는 피팅 목록에 나오지 않는다.
export const fittingSlots = [
  { key: 'top', label: '상의', types: ['티셔츠', '셔츠', '니트'] },
  { key: 'outer', label: '아우터', types: ['아우터'] },
  { key: 'bottom', label: '하의', types: ['팬츠', '데님'] },
]

// 피팅 모델이 한 번에 받는 최대 벌 수
export const FITTING_MAX_ITEMS = 5

export const slotOf = (type) => fittingSlots.find((s) => s.types.includes(type)) ?? null
export const canFit = (product) => Boolean(product && product.category === 'clothes' && product.canTry && slotOf(product.type))

// 주소에는 'a048,a030'처럼 상품 id를 쉼표로 잇는다. 그래서 새로고침이나 뒤로 가기에도 고른 옷이 남는다.
// 입어 볼 수 없는 상품은 빼고, 같은 자리에 두 벌이 있으면 뒤에 고른 것만 남긴다.
export const outfitIds = (text) => (text ?? '').split(',').filter(Boolean)
export function pickOutfit(products) {
  const bySlot = new Map()
  for (const product of products) {
    if (canFit(product)) bySlot.set(slotOf(product.type).key, product)
  }
  return fittingSlots.map((s) => bySlot.get(s.key)).filter(Boolean).slice(0, FITTING_MAX_ITEMS)
}
export const parseOutfit = (text) => pickOutfit(outfitIds(text).map(getSampleDetail))
export const outfitText = (products) => products.map((p) => p.id).join(',')

// 입어 볼 색상도 주소에 남긴다: /fitting/1057,30?color=1057:네이비 (색상이 하나뿐인 옷은 적지 않는다)
export function fittingPath(products) {
  const colors = products.filter((p) => p.wearColor && colorsOf(p.options).length > 1).map((p) => ['color', `${p.id}:${p.wearColor}`])
  return `/fitting/${outfitText(products)}${colors.length ? `?${new URLSearchParams(colors)}` : ''}`
}

/** 옷마다 입어 볼 색상(wearColor)과 그 색상의 사진을 정한다. 주소에 없거나 틀린 색상이면 첫 색상 */
export function wearColors(products, values) {
  const wanted = new Map(values.map((v) => [v.slice(0, v.indexOf(':')), v.slice(v.indexOf(':') + 1)]))
  return products.map((p) => {
    const names = colorsOf(p.options).map((c) => c.name)
    const wearColor = names.find((n) => n === wanted.get(String(p.id))) ?? names[0]
    return wearColor ? { ...p, wearColor, color: wearColor, imageUrl: p.colorImages?.[wearColor] ?? p.imageUrl } : p
  })
}

/** 피팅 요청에 보낼 옵션 번호. 같은 색상이면 어떤 사이즈든 같은 피팅 이미지를 쓰므로 그 색상의 첫 옵션을 보낸다 */
export const wearOptionId = (p) => (p.options.find((o) => o.color === p.wearColor) ?? p.options[0]).optionId
