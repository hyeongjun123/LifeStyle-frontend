// 장바구니 샘플. 개발용 샘플 로그인이거나 백엔드가 꺼져 있을 때만 쓴다 (실제 장바구니는 src/cart/cartStore.js).
// 화면은 useSampleCart() 대신 useCart()를 쓴다. 새로고침하면 처음 값으로 돌아간다.
import { useSyncExternalStore } from 'react'
import { maxQuantity } from '../utils/quantity.js'
import { findSample } from './sampleProducts.js'

// 단가 = 상품 기본 가격 + 옵션 추가 금액 (F-CRT-02, 현재 DB 가격 기준)
const line = (cartItemId, productId, option, extraPrice, quantity, stock, soldOut = false) => ({
  cartItemId, product: findSample(productId), option, extraPrice, quantity, stock, soldOut, blockedLabel: soldOut ? '품절' : '',
})

let items = [
  line(11, 'a020', '네이비 / L', 0, 1, 19),
  line(12, 'a007', '화이트 / M', 0, 2, 4),
  line(13, 'f015', '오크 / 1500', 40000, 1, 3),
  line(14, 'a011', '그레이 / L', 0, 1, 0, true),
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

// 장바구니 담기 (F-CRT-01): 같은 옵션이 있으면 수량을 합친다. 재고를 넘기면 false.
export function addSampleItem({ productId, option, extraPrice, quantity, stock }) {
  const same = items.find((i) => i.product.id === productId && i.option === option)
  if (same) {
    if (same.quantity + quantity > maxQuantity(stock)) return false
    items = items.map((i) => (i === same ? { ...i, quantity: i.quantity + quantity, stock } : i))
  } else {
    const cartItemId = Math.max(0, ...items.map((i) => i.cartItemId)) + 1
    items = [line(cartItemId, productId, option, extraPrice, quantity, stock), ...items]
  }
  emit()
  return true
}
