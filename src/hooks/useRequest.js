import { useEffect, useState } from 'react'
import { isBackendOff } from '../api/client.js'

/**
 * 조건(query)으로 서버 데이터를 불러온다. 조건이 바뀌면 새 결과가 올 때까지 이전 결과를 남겨 둔다(loading으로 구분).
 * @param {object} query 조건
 * @param {(query: object, options: { signal: AbortSignal }) => Promise} load 서버에서 불러오는 함수 (파일 맨 바깥에 만든 함수)
 * @param {(query: object) => any} sample 개발 중 백엔드가 꺼져 있을 때 대신 쓸 샘플. 이때 offline이 true다
 */
export function useRequest(query, load, sample) {
  const key = JSON.stringify(query)
  const [state, setState] = useState({ key: null })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    const conditions = JSON.parse(key)
    load(conditions, { signal: controller.signal })
      .then((data) => { if (!controller.signal.aborted) setState({ key, data }) })
      .catch((error) => {
        if (controller.signal.aborted) return
        if (isBackendOff(error)) setState({ key, data: sample(conditions), offline: true })
        else setState({ key, error })
      })
    return () => controller.abort()
  }, [key, attempt, load, sample])
  return { ...state, loading: state.key !== key, retry: () => { setState({ key: null }); setAttempt((n) => n + 1) } }
}
