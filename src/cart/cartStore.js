// 장바구니 상태. 헤더 배지, 장바구니, 주문서, 마이페이지가 useCart()로 같은 값을 본다.
// 실제 회원은 서버 장바구니(source: server)를 쓰고, 개발용 샘플 로그인이거나 백엔드가 꺼져 있으면 샘플(source: sample)을 쓴다.
import { useSyncExternalStore } from 'react'
import { addCartItem, changeCartQuantity, deleteCartItems, fetchCart } from '../api/cartApi.js'
import { isBackendOff } from '../api/client.js'
import { fetchProduct } from '../api/productApi.js'
import { addSampleItem, removeSampleItems, setSampleQuantity, useSampleCart } from '../data/sampleCart.js'
import { findSample } from '../data/sampleProducts.js'

const closed = { source: 'none', status: 'loading', offline: false, items: [] } // status: loading | ready | error
let state = closed
let session = 0 // 로그인한 회원이 바뀌면 늘어난다. 이전 회원의 늦은 응답을 버리는 데 쓴다
let opened = Promise.resolve()
const wanted = new Map() // 저장 중인 수량 { 장바구니 번호: 마지막으로 고른 수량 }

const listeners = new Set()
const subscribe = (l) => { listeners.add(l); return () => listeners.delete(l) }
const set = (patch) => { state = { ...state, ...patch }; listeners.forEach((l) => l()) }
const replaceLine = (id, patch) => set({ items: state.items.map((i) => (i.cartItemId === id ? { ...i, ...patch } : i)) })

async function load() {
  const mine = session
  try {
    const items = await fetchCart()
    if (mine !== session) return
    // 저장 중인 수량은 화면에서 고른 값을 지킨다
    set({ source: 'server', status: 'ready', items: items.map((i) => (wanted.has(i.cartItemId) ? { ...i, quantity: wanted.get(i.cartItemId) } : i)) })
  } catch (error) {
    if (mine !== session) return
    if (state.source === 'none' && isBackendOff(error)) set({ source: 'sample', status: 'ready', offline: true })
    else set({ source: 'server', status: 'error' })
  }
}

/** 로그인 상태가 정해지거나 바뀔 때 부른다 */
export function openCart({ loggedIn, memberId }) {
  session += 1
  wanted.clear()
  set(closed)
  if (!loggedIn) opened = Promise.resolve()
  else if (memberId === 0) set({ source: 'sample', status: 'ready' }) // 개발용 샘플 로그인
  else opened = load()
}

/** 지금 가격·재고·판매 상태로 다시 불러온다 */
export async function refreshCart() {
  if (state.source === 'server') await load()
}

/** 장바구니 { source, status, offline, items } */
export function useCart() {
  const sampleItems = useSampleCart()
  const cart = useSyncExternalStore(subscribe, () => state)
  return cart.source === 'sample' ? { ...cart, items: sampleItems } : cart
}

// 아직 샘플인 화면(AI 검색, 가상 피팅)의 상품을 실제 옵션 번호로 바꾼다. 이름과 옵션이 모두 같아야 같은 상품으로 본다
export async function findOptionId({ productId, option }) {
  const sample = findSample(productId)
  const product = sample?.productNo ? await fetchProduct(sample.productNo) : null
  const found = product?.name === sample?.name ? product?.options.find((o) => o.label === option) : null
  if (!found) throw new Error('실제 상품과 연결되지 않아 담거나 살 수 없어요. 상품 화면에서 골라 주세요.')
  return found.optionId
}

/**
 * 담기. 담지 못하면 이유가 담긴 오류를 던진다 (화면에는 cartErrorMessage로 보여 준다).
 * optionId는 실제 옵션 번호, sample은 샘플 장바구니에 담을 값 { productId, option, extraPrice, stock }
 */
export async function addToCart({ optionId, quantity, sample }) {
  await opened
  if (state.source === 'sample') {
    if (!sample?.productId) throw new Error('샘플 로그인으로는 담을 수 없는 상품이에요.')
    if (!addSampleItem({ ...sample, quantity })) throw new Error(`장바구니에 담긴 수량까지 합치면 재고(${sample.stock}개)를 넘어요.`)
    return
  }
  await addCartItem(optionId ?? await findOptionId(sample), quantity)
  await load()
}

/** 수량 변경. 화면을 먼저 바꾸고 저장한다. 저장하는 동안 여러 번 바꾸면 마지막 수량만 이어서 저장한다 */
export async function changeQuantity(cartItemId, quantity) {
  if (state.source === 'sample') { setSampleQuantity(cartItemId, quantity); return }
  replaceLine(cartItemId, { quantity })
  const saving = wanted.has(cartItemId)
  wanted.set(cartItemId, quantity)
  if (saving) return

  const mine = session
  const dropped = () => mine !== session || !wanted.has(cartItemId) // 로그아웃했거나 그사이 삭제한 항목
  try {
    let target, saved
    do {
      target = wanted.get(cartItemId)
      saved = await changeCartQuantity(cartItemId, target)
      if (dropped()) return
    } while (wanted.get(cartItemId) !== target)
    wanted.delete(cartItemId)
    replaceLine(cartItemId, saved)
  } catch (error) {
    if (dropped()) return
    wanted.delete(cartItemId)
    await load() // 서버에 저장된 수량으로 되돌린다
    throw error
  }
}

/** 여러 항목 삭제 */
export async function removeFromCart(ids) {
  if (state.source === 'sample') { removeSampleItems(ids); return }
  const mine = session
  await deleteCartItems(ids)
  if (mine !== session) return
  ids.forEach((id) => wanted.delete(id))
  set({ items: state.items.filter((i) => !ids.includes(i.cartItemId)) })
}

/** 주문할 수 있는 줄인지 (재고 부족은 수량을 줄이면 살 수 있다) */
export const isBuyable = (i) => !i.soldOut && i.quantity <= i.stock

/** 서버가 알려 준 이유(남은 재고 등)가 있으면 그 말을, 없으면 오류 문구를 보여 준다 */
export const cartErrorMessage = (error) => error.errors?.[0]?.message ?? error.message
