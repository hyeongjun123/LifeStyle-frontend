import { serverPlacementWork } from '../api/placementApi.js'
import { useCart } from '../cart/cartStore.js'
import { samplePlacementWork } from '../data/samplePlacementWork.js'

/** 가구 배치 '사진으로 방 만들기' 요청·상태·결과를 서버로 할지 샘플로 할지 고른다 (샘플 로그인이면 샘플) */
export function usePlacementWork() {
  const sample = useCart().source === 'sample'
  return sample ? { ...samplePlacementWork, errorOf: serverPlacementWork.errorOf } : serverPlacementWork
}
