import { useParams } from 'react-router-dom'
import { FittingWorkspace } from '../../components/fitting/FittingWorkspace.jsx'
import { outfitText, parseOutfit } from '../../data/fittingSlots.js'

// C-03 피팅 요청 → C-04 피팅 결과 (F-FIT-01 사진 · 04 요청 · 06 상태 · 07 결과 비교 · 08 구매 · 09 오류).
// 한 벌로 시작하고, 왼쪽 목록에서 다른 종류의 옷을 더하거나 바꿔 한 번에 입어 본다 (주소에는 상품 id를 쉼표로 잇는다).
// 아래에는 고른 옷 전부의 상세 정보를 나란히 보여 준다.
// 사진은 브라우저에만 두고 요청할 때 함께 보낸다. 결과는 한 번만 받으므로 새로고침하면 다시 요청해야 한다.

// 다른 옷으로 바꾸면 화면 상태를 새로 시작한다 (사진은 유지)
export default function FittingPage() {
  const { productId } = useParams()
  const outfit = parseOutfit(productId)
  return <FittingWorkspace key={outfitText(outfit)} outfit={outfit} />
}
