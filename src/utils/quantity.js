// 한 옵션은 재고 안에서 99개까지 담을 수 있다 (F-CRT-03)
export const MAX_QUANTITY = 99

export const maxQuantity = (stock = MAX_QUANTITY) => Math.min(MAX_QUANTITY, stock)
export const quantityLimitMessage = (stock = Infinity) => (stock > MAX_QUANTITY
  ? `한 번에 ${MAX_QUANTITY}개까지 담을 수 있어요.`
  : `재고가 ${stock}개 남아 있어요.`)

/** 수량 칸에 적은 글자를 읽는다. 비었거나 1보다 작으면 value가 null, 최대를 넘으면 over */
export function readQuantity(text, max) {
  const n = /^\d+$/.test(text.trim()) ? Number(text) : 0
  if (n < 1) return { value: null, over: false }
  return n > max ? { value: max, over: true } : { value: n, over: false }
}
