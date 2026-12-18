import { useEffect, useRef, useState } from 'react'
import { FITTING_TIMEOUT_SEC, POLL_MS } from '../../data/sampleFitting.js'

const statusText = { PENDING: '요청을 받았어요. 순서를 기다리고 있어요', PROCESSING: '착용 이미지를 만들고 있어요' }

// readStatus: 서버 또는 샘플의 상태 조회 함수 (useFittingWork().status). 가구 배치도 texts·note를 바꿔 같이 쓴다
export function FittingProgress({ requestKey, readStatus, onDone, texts = statusText, note }) {
  const [status, setStatus] = useState('PENDING')
  const [elapsed, setElapsed] = useState(0)
  const done = useRef(onDone)

  useEffect(() => { done.current = onDone })
  useEffect(() => {
    const started = Date.now()
    const tick = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000)
    let stopped = false
    const stop = (s) => { stopped = true; clearInterval(poll); clearInterval(tick); done.current(s) }
    const poll = setInterval(async () => {
      let s
      try {
        s = await readStatus(requestKey)
      } catch (error) {
        // 잠깐 연결이 끊긴 것(0·502)은 다음 조회에서 다시 확인한다. 그 밖의 오류(없는 요청 등)는 실패로 끝낸다
        if (!stopped && error?.status !== 0 && error?.status !== 502) stop({ status: 'FAILED', errorCode: null })
        return
      }
      if (stopped) return
      setStatus(s.status)
      if (s.status === 'COMPLETED' || s.status === 'FAILED') stop(s)
    }, POLL_MS)
    return () => { stopped = true; clearInterval(poll); clearInterval(tick) }
  }, [requestKey, readStatus])

  return (
    <div className="fit-progress" role="status">
      <span className="ai-spinner" aria-hidden="true" />
      <div>
        <p className="fit-progress-title">{texts[status] ?? '마무리하고 있어요'}</p>
        <p className="muted">{elapsed}초 지났어요 · {note ?? `보통 30초 안팎, 최대 ${FITTING_TIMEOUT_SEC}초까지 걸려요.`} 이 화면을 떠나지 말아 주세요.</p>
      </div>
    </div>
  )
}
