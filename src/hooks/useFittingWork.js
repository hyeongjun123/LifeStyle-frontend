import { serverFittingWork } from '../api/fittingApi.js'
import { useCart } from '../cart/cartStore.js'
import { sampleFittingWork } from '../data/sampleFitting.js'

/** 가상 피팅 요청·상태·결과를 서버로 할지 샘플로 할지 고른다 (샘플 로그인이면 샘플) */
export function useFittingWork() {
  return useCart().source === 'sample' ? sampleFittingWork : serverFittingWork
}
