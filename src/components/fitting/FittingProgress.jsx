import { useEffect, useRef, useState } from 'react'
import { FITTING_TIMEOUT_SEC, fittingStatus, POLL_MS } from '../../data/sampleFitting.js'

const statusText = { PENDING: '요청을 받았어요. 순서를 기다리고 있어요', PROCESSING: '착용 이미지를 만들고 있어요' }

export function FittingProgress({ requestKey, onDone }) {
  const [status, setStatus] = useState('PENDING')
  const [elapsed, setElapsed] = useState(0)
  const done = useRef(onDone)

  useEffect(() => { done.current = onDone })
  useEffect(() => {
    const started = Date.now()
    const tick = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 1000)
    const poll = setInterval(async () => {
      const s = await fittingStatus(requestKey)
      setStatus(s.status)
      if (s.status === 'COMPLETED' || s.status === 'FAILED') { clearInterval(poll); clearInterval(tick); done.current(s) }
    }, POLL_MS)
    return () => { clearInterval(poll); clearInterval(tick) }
  }, [requestKey])

  return (
    <div className="fit-progress" role="status">
      <span className="ai-spinner" aria-hidden="true" />
      <div>
        <p className="fit-progress-title">{statusText[status] ?? '마무리하고 있어요'}</p>
        <p className="muted">{elapsed}초 지났어요 · 보통 30초 안팎, 최대 {FITTING_TIMEOUT_SEC}초까지 걸려요. 이 화면을 떠나지 말아 주세요.</p>
      </div>
    </div>
  )
}
