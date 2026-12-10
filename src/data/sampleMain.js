// 개발 중 백엔드가 꺼져 있을 때 메인 화면이 쓰는 대역. GET /api/main처럼 신상품과 인기 상품을 8개씩 돌려준다.
import { sampleProductList } from './sampleProductList.js'

const top = (sort) => sampleProductList({ category: 'all', sort, page: 1, size: 8 }).items

export const sampleMain = () => ({ newProducts: top('latest'), popularProducts: top('rating') })
