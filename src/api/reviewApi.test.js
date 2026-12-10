import { afterEach, expect, it, vi } from 'vitest'
import { fetchReviews } from './reviewApi.js'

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
