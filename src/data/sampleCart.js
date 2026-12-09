// 장바구니 샘플 데이터와 작은 상태 저장소 (API 연결 전).
// 헤더 배지와 장바구니 화면이 같은 값을 보도록 useSampleCart()로 구독한다. 새로고침하면 처음 값으로 돌아간다.
// API가 붙으면 바꿀 곳: GET /api/cart, PATCH /api/cart/items/{id}, DELETE /api/cart/items?ids=
import { useSyncExternalStore } from 'react'
import { findSample } from './sampleProducts.js'

export const MAX_QUANTITY = 99

// 단가 = 상품 기본 가격 + 옵션 추가 금액 (F-CRT-02, 현재 DB 가격 기준)
const line = (cartItemId, productId, option, extraPrice, quantity, stock, soldOut = false) => ({
  cartItemId, product: findSample(productId), option, extraPrice, quantity, stock, soldOut,
})

let items = [
  line(11, 'jacket', '블랙 / L', 0, 1, 8),
  line(12, 'shirt', '아이보리 / M', 0, 2, 20),
  line(13, 'table', '오크 / 1800mm', 40000, 1, 2),
  line(14, 'knit', '아이보리 / L', 0, 1, 0, true),
]

const listeners = new Set()
const emit = () => listeners.forEach((l) => l())
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }

export const unitPrice = (i) => i.product.price + i.extraPrice
// 헤더 배지는 담긴 상품의 총수량 (화면 순서도)
export const totalQuantity = (list) => list.reduce((sum, i) => sum + i.quantity, 0)

export function useSampleCart() {
  return useSyncExternalStore(subscribe, () => items)
}
export function setSampleQuantity(cartItemId, quantity) {
  items = items.map((i) => (i.cartItemId === cartItemId ? { ...i, quantity } : i))
  emit()
}
export function removeSampleItems(ids) {
  items = items.filter((i) => !ids.includes(i.cartItemId))
  emit()
}
