import { useParams } from 'react-router-dom'
import { ProductDetailLoader } from '../../components/product/ProductDetailLoader.jsx'

// C-02 의류 상세 / F-02 가구 상세 (F-PRD-07 상세 · F-PRD-08 옵션 · F-REV-01 리뷰 · F-WIS-01·03 찜 · F-CRT-01 담기).
// 옵션·수량을 고른 뒤 장바구니 담기 → S-04, 바로 구매 → S-05 주문서. 비회원은 로그인(A-01) 후 이 화면으로 돌아온다.
// API: GET /api/products/{productId}. 담기·바로 구매·찜은 실제 API, 가상 피팅은 상품 번호로 바로 이어 주고, 가구 배치는 아직 샘플이라 같은 샘플 상품(sampleId)으로 이어 준다.
// 품절 상품·옵션은 구매와 담기를 막는다. 의류는 가상 피팅, 가구는 가구 배치(추가 기능) 진입 버튼.

// 다른 상품으로 바꾸면 고른 옵션·수량을 새로 시작한다
export default function ProductDetailPage() {
  const { productId } = useParams()
  return <ProductDetailLoader key={productId} productId={productId} />
}
