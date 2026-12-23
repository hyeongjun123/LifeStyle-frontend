// 옵션(색상 × 사이즈·규격) 고르기. 옵션마다 색상 이름(color)이 들어 있다. 색상 정보가 없는 옵션은 색상을 고르지 않는다

/** 고를 수 있는 색상들 (옵션 순서대로). 모든 옵션이 품절인 색상은 soldOut */
export function colorsOf(options) {
  const names = [...new Set(options.map((o) => o.color).filter(Boolean))]
  return names.map((name) => ({ name, soldOut: options.every((o) => o.color !== name || o.stock === 0) }))
}

/** 고른 색상의 옵션만. 색상이 하나뿐이면 전부 */
export function optionsOfColor(options, color) {
  return colorsOf(options).length > 1 ? options.filter((o) => o.color === color) : options
}

/** 색상을 고른 뒤의 { color, optionId }. 고를 옵션이 하나면 바로 고르고, 전에 고른 사이즈가 그 색상에도 있으면 이어 간다 */
export function pickColor(options, color, optionId = '') {
  const shown = optionsOfColor(options, color)
  if (shown.length === 1) return { color, optionId: shown[0].optionId }
  const size = options.find((o) => o.optionId === optionId)?.size
  const same = size && shown.find((o) => o.size === size && o.stock > 0)
  return { color, optionId: same ? same.optionId : '' }
}

/** 처음 고른 상태. 목록에서 고른 색상(wanted, 예: 레드 → 다크 레드)이 있으면 그 색상부터, 없으면 살 수 있는 첫 색상 */
export function firstPick(options, wanted = []) {
  const colors = colorsOf(options)
  const onSale = colors.filter((c) => !c.soldOut)
  const color = onSale.find((c) => wanted.includes(c.name)) ?? onSale.find((c) => wanted.some((w) => c.name.includes(w))) ?? onSale[0] ?? colors[0]
  return pickColor(options, color?.name ?? '')
}

/** 색상마다 반복되는 사이즈를 한 번씩만 */
export const sizesOf = (options) => [...new Set(options.map((o) => o.size).filter(Boolean))]
