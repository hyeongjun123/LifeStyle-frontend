// 백엔드 API(/api/products, /api/main)가 준비되기 전까지 화면에서 쓰는 샘플 데이터.
// API가 붙으면 이 파일 대신 응답을 쓴다. 평점·리뷰 수·품절·태그는 화면 확인용 예시 값이다.
// imageUrl은 대표 이미지(관리자 상품 관리에서 첫 번째로 둔 사진)에 해당한다.
import chair from '../assets/images/chair.jpg'
import denim from '../assets/images/denim.jpg'
import jacket from '../assets/images/jacket.jpg'
import knit from '../assets/images/knit.jpg'
import lounge from '../assets/images/lounge.jpg'
import shelf from '../assets/images/shelf.jpg'
import shirt from '../assets/images/shirt.jpg'
import table from '../assets/images/table.jpg'

export const sampleProducts = [
  { id: 'jacket', name: '울 테일러드 재킷', category: 'clothes', price: 179000, color: '블랙', type: '아우터', imageUrl: jacket,
    rating: null, reviewCount: 0, soldOut: false, tags: ['레귤러핏', '울', '출근'] },
  { id: 'shirt', name: '코튼 레귤러 셔츠', category: 'clothes', price: 79000, color: '아이보리', type: '상의', imageUrl: shirt,
    rating: 4.6, reviewCount: 48, soldOut: false, tags: ['레귤러핏', '면', '출근'] },
  { id: 'knit', name: '리브드 크루넥 니트', category: 'clothes', price: 99000, color: '아이보리', type: '상의', imageUrl: knit,
    rating: 4.7, reviewCount: 21, soldOut: true, tags: ['슬림핏', '부드러움', '가을'] },
  { id: 'denim', name: '인디고 데님 팬츠', category: 'clothes', price: 89000, color: '네이비', type: '하의', imageUrl: denim,
    rating: 4.4, reviewCount: 57, soldOut: false, tags: ['레귤러핏', '데님', '데일리'] },
  { id: 'chair', name: '캔버스 라운지 체어', category: 'furniture', price: 249000, color: '브라운', type: '의자', imageUrl: chair,
    rating: 4.8, reviewCount: 12, soldOut: false, tags: ['거실', '패브릭', '내추럴'] },
  { id: 'table', name: '오크 다이닝 테이블', category: 'furniture', price: 389000, color: '브라운', type: '테이블', imageUrl: table,
    rating: 4.5, reviewCount: 6, soldOut: false, tags: ['식사 공간', '원목', '오일 마감'] },
  { id: 'shelf', name: '월넛 오픈 선반', category: 'furniture', price: 289000, color: '브라운', type: '수납', imageUrl: shelf,
    rating: 4.9, reviewCount: 33, soldOut: false, tags: ['오픈형', '원목', '미니멀'] },
  { id: 'lounge', name: '린넨 라운지 암체어', category: 'furniture', price: 349000, color: '아이보리', type: '의자', imageUrl: lounge,
    rating: 4.8, reviewCount: 19, soldOut: false, tags: ['휴식', '패브릭', '웜톤'] },
]

export const findSample = (id) => sampleProducts.find((p) => p.id === id)
export const categoryName = { clothes: '의류', furniture: '가구', all: '전체 상품' }
