import { useCallback } from 'react'
import { useCart } from '../cart/cartStore.js'
import { useRequest } from './useRequest.js'

const noSample = () => null

/**
 * 회원 전용 데이터를 불러온다. 개발용 샘플 로그인이면 sample을, 실제 로그인이면 load(서버)를 쓴다.
 * load와 sample은 useRequest처럼 파일 맨 바깥에 만든 함수여야 한다.
 * missing은 없거나 남의 것일 때(400·403·404), failed는 서버 문제로 못 불러왔을 때 true다
 */
export function useMemberRequest(query, load, sample) {
  const { source } = useCart() // none(로그인 확인 전) | server | sample
  const loadBySource = useCallback((q, options) => {
    if (source === 'none') return new Promise(() => {}) // 정해지면 이 함수가 바뀌면서 다시 부른다
    return source === 'sample' ? Promise.resolve(sample(q)) : load(q, options)
  }, [source, load, sample])
  const request = useRequest(query, loadBySource, noSample)
  const { data, error, offline, loading } = request
  const missing = !loading && ([400, 403, 404].includes(error?.status) || (!error && !offline && !data))
  return { ...request, missing, failed: !loading && !missing && Boolean(error || offline) }
}
