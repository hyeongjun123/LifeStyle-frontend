import { api } from './client.js'

// 살 수 없는 상태일 때 사진 위에 보여 줄 말. 재고 부족(NOT_ENOUGH_STOCK)은 수량을 줄이면 살 수 있어서 넣지 않는다
const blockedLabels = { SOLD_OUT: '품절', STOPPED: '판매 중지', DELETED: '판매 종료' }
const MAX_DELETE = 100 // 서버가 한 번에 지우는 최대 개수

/** 서버의 장바구니 한 줄(주문서도 같은 모양)을 화면이 쓰는 모양으로 바꾼다 */
export const toLine = (i) => ({
  cartItemId: i.cartItemId,
  optionId: i.optionId,
  product: { id: i.productId, name: i.productName, type: i.brandName ?? '', imageUrl: i.imageUrl, price: i.basePrice },
  option: i.optionName,
  extraPrice: i.priceAdjustment,
  quantity: i.quantity,
  stock: i.stock,
  soldOut: i.status in blockedLabels,
  blockedLabel: blockedLabels[i.status] ?? '',
})

/** F-CRT-02 내 장바구니 (최근 담은 순) */
export async function fetchCart(options) {
  return (await api.get('/cart', options)).items.map(toLine)
}

/** F-CRT-01 담기. 같은 옵션이 있으면 서버가 수량을 합친다. 재고를 넘으면 409 */
export async function addCartItem(optionId, quantity) {
  return toLine(await api.post('/cart/items', { optionId, quantity }))
}

/** F-CRT-03 수량 변경 (1~99, 재고까지) */
export async function changeCartQuantity(cartItemId, quantity) {
  return toLine(await api.patch(`/cart/items/${cartItemId}`, { quantity }))
}

/** F-CRT-04 여러 항목 삭제 */
export async function deleteCartItems(ids) {
  for (let start = 0; start < ids.length; start += MAX_DELETE) {
    await api.delete('/cart/items', { params: { ids: ids.slice(start, start + MAX_DELETE).join(',') } })
  }
}
