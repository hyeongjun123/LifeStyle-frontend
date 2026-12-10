import { useEffect, useState } from 'react'
import { isBackendOff } from '../api/client.js'
import { fetchProducts } from '../api/productApi.js'
import { sampleProductList } from '../data/sampleProductList.js'

// 주소에 담긴 조건으로 목록을 불러온다. 조건이 바뀌면 새 결과가 올 때까지 이전 목록을 흐리게 남겨 둔다.
export function useProductList(query) {
  const key = JSON.stringify(query)
  const [state, setState] = useState({ key: null })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const conditions = JSON.parse(key)
    fetchProducts(conditions, { signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) setState({ key, data }) })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (isBackendOff(error)) setState({ key, data: sampleProductList(conditions), offline: true })
        else setState({ key, error })
      })
    return () => controller.abort()
  }, [key, attempt])
  return { ...state, loading: state.key !== key, retry: () => { setState({ key: null }); setAttempt((n) => n + 1) } }
}
