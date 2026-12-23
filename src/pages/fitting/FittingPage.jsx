import { useParams, useSearchParams } from 'react-router-dom'
import { fetchOutfit } from '../../api/fittingApi.js'
import { LoadState } from '../../components/common/LoadState.jsx'
import { FittingWorkspace } from '../../components/fitting/FittingWorkspace.jsx'
import { fittingPath, wearColors } from '../../data/fittingSlots.js'
import { sampleOutfit } from '../../data/sampleFitting.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'

// C-03 피팅 요청 → C-04 피팅 결과 (F-FIT-01 사진 · 04 요청 · 06 상태 · 07 결과 비교 · 08 구매 · 09 오류).
// 한 벌로 시작하고, 왼쪽 목록에서 다른 종류의 옷을 더하거나 바꿔 한 번에 입어 본다 (주소에는 상품 번호를 쉼표로 잇는다).
// 아래에는 고른 옷 전부의 상세 정보를 나란히 보여 준다.
// 사진은 브라우저에만 두고 요청할 때 함께 보낸다. 결과는 한 번만 받으므로 새로고침하면 다시 요청해야 한다.
// API: GET /api/products/{productId} (옷마다) · POST /api/fittings · GET /api/fittings/{requestKey}(/result)

// 다른 옷이나 색상으로 바꾸면 화면 상태를 새로 시작한다 (사진은 유지)
export default function FittingPage() {
  const { productId } = useParams()
  const [params] = useSearchParams()
  const request = useMemberRequest({ ids: productId }, fetchOutfit, sampleOutfit)
  if (!request.data) {
    return (
      <div className="cart-page fit-page">
        <LoadState request={request} loading="입어 볼 옷을 불러오는 중이에요…" title="입어 볼 옷을 불러오지 못했어요" />
      </div>
    )
  }
  const outfit = wearColors(request.data, params.getAll('color'))
  return <FittingWorkspace key={fittingPath(outfit)} outfit={outfit} />
}
