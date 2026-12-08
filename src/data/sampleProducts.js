// 백엔드 API(/api/products, /api/main)가 준비되기 전까지 화면에서 쓰는 샘플 데이터.
// 샘플 HTML의 상품 8개를 그대로 옮겼다. API가 붙으면 이 파일 대신 응답을 쓴다.
import chair from '../assets/images/chair.jpg'
import denim from '../assets/images/denim.jpg'
import jacket from '../assets/images/jacket.jpg'
import knit from '../assets/images/knit.jpg'
import lounge from '../assets/images/lounge.jpg'
import shelf from '../assets/images/shelf.jpg'
import shirt from '../assets/images/shirt.jpg'
import table from '../assets/images/table.jpg'

export const sampleProducts = [
  { id: 'jacket', name: '울 테일러드 재킷', category: 'clothes', price: 179000, color: '블랙', type: '아우터', imageUrl: jacket },
  { id: 'shirt', name: '코튼 레귤러 셔츠', category: 'clothes', price: 79000, color: '아이보리', type: '상의', imageUrl: shirt },
  { id: 'knit', name: '리브드 크루넥 니트', category: 'clothes', price: 99000, color: '아이보리', type: '상의', imageUrl: knit },
  { id: 'denim', name: '인디고 데님 팬츠', category: 'clothes', price: 89000, color: '네이비', type: '하의', imageUrl: denim },
  { id: 'chair', name: '캔버스 라운지 체어', category: 'furniture', price: 249000, color: '브라운', type: '의자', imageUrl: chair },
  { id: 'table', name: '오크 다이닝 테이블', category: 'furniture', price: 389000, color: '브라운', type: '테이블', imageUrl: table },
  { id: 'shelf', name: '월넛 오픈 선반', category: 'furniture', price: 289000, color: '브라운', type: '수납', imageUrl: shelf },
  { id: 'lounge', name: '린넨 라운지 암체어', category: 'furniture', price: 349000, color: '아이보리', type: '의자', imageUrl: lounge },
]

export const findSample = (id) => sampleProducts.find((p) => p.id === id)
export const categoryName = { clothes: '의류', furniture: '가구', all: '전체 상품' }
