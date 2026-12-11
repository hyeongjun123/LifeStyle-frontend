import { afterEach, expect, it, vi } from 'vitest'
import { createReview, fetchReviews, fetchReviewTarget, updateReview } from './reviewApi.js'

afterEach(() => vi.unstubAllGlobals())

it('리뷰 목록을 10개씩 부르고 화면이 쓰는 모양으로 바꾼다', async () => {
  let requested = ''
  const item = {
    reviewId: 1, rating: 5, content: '잘 입고 있어요.', writerNickname: '도시남자', optionName: '블루 / L',
    images: [{ reviewImageId: 9, imageUrl: '/images/reviews/1.jpg' }], createdAt: '2026-11-18T02:08:06.031548', edited: true, mine: false,
  }
  vi.stubGlobal('fetch', async (url) => {
    requested = url
    return new Response(JSON.stringify({ items: [item], totalPages: 3 }), { headers: { 'Content-Type': 'application/json' } })
  })

  const result = await fetchReviews({ productId: 1, sort: 'rating', page: 2 })

  expect(requested).toBe('/api/products/1/reviews?sort=rating&page=2&size=10')
  expect(result).toEqual({
    items: [{
      reviewId: 1, rating: 5, content: '잘 입고 있어요.', author: '도시남자', option: '블루 / L',
      date: '2026-11-18', edited: true, images: [{ id: 9, url: '/images/reviews/1.jpg' }],
    }],
    totalPages: 3,
  })
})

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
const orderWith = (item) => ({
  orderId: 2, createdAt: '2026-11-21T00:00:00', orderStatus: 'DELIVERED', totalAmount: 1, cancelable: false, shipping: {}, payment: null, cancel: null,
  items: [{ orderItemId: 7, productId: 27, productName: '셔츠', optionName: 'L', unitPrice: 1, quantity: 1, imageUrl: null, reviewable: false, reviewId: null, reviewRating: null, ...item }],
})
const serverReview = (reviewId) => ({ reviewId, rating: 4, content: '첫 줄\r\n둘째 줄', writerNickname: 'a', optionName: 'L', images: [], createdAt: '2026-11-22T00:00:00', edited: false })

it('이미 쓴 리뷰는 상품 리뷰 목록을 넘겨 가며 찾는다', async () => {
  vi.stubGlobal('fetch', async (url) => {
    if (url === '/api/orders/2') return json(orderWith({ reviewId: 150, reviewRating: 4 }))
    return json({ items: [serverReview(url.includes('page=2') ? 150 : 1)], totalPages: 2 })
  })
  const target = await fetchReviewTarget({ orderId: '2', orderItemId: '7' })
  expect(target).toMatchObject({ item: { product: { id: 27 } }, review: { reviewId: 150, content: '첫 줄\n둘째 줄' } })
  expect(await fetchReviewTarget({ orderId: '2', orderItemId: '99' })).toBeNull()
})

it('삭제된 상품의 리뷰는 없는 것으로 다룬다', async () => {
  vi.stubGlobal('fetch', async (url) => (url === '/api/orders/2' ? json(orderWith({ reviewId: 150, reviewRating: 4 })) : json({ code: 'PRODUCT_NOT_FOUND' }, 404)))
  expect((await fetchReviewTarget({ orderId: '2', orderItemId: '7' })).review).toBeNull()
})

it('사진과 남길 사진 번호는 같은 이름으로 여러 번 보낸다', async () => {
  let sent
  vi.stubGlobal('document', { cookie: '' })
  vi.stubGlobal('fetch', async (url, { method, body }) => { sent = { method, url, body }; return json({}) })
  const photo = new File(['x'], 'a.png', { type: 'image/png' })
  await createReview(27, { orderItemId: 7, rating: 5, content: '좋아요', images: [photo, photo] })
  expect(sent).toMatchObject({ method: 'POST', url: '/api/products/27/reviews' })
  expect(sent.body.get('orderItemId')).toBe('7')
  expect(sent.body.getAll('images')).toHaveLength(2)
  await updateReview(150, { rating: 3, content: '보통', keepImageIds: [8, 9], images: [] })
  expect(sent).toMatchObject({ method: 'PATCH', url: '/api/reviews/150' })
  expect(sent.body.getAll('keepImageIds')).toEqual(['8', '9'])
})
