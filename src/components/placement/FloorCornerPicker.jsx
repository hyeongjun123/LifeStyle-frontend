import { useRef } from 'react'

// 방 사진 위에서 배치 공간의 바닥 네 모서리를 찍는다. 순서: 뒤 왼쪽 → 뒤 오른쪽 → 앞 오른쪽 → 앞 왼쪽.
// 점은 사진 크기 대비 비율(0~1)로, 브라우저에 보이는 방향(사진의 회전 정보를 적용한 뒤) 기준이다.
// 찍은 점은 끌어서 고칠 수 있고, 키보드로는 점을 골라(Tab) 화살표로 옮긴다(Shift를 누르면 크게).
const CORNERS = ['뒤 왼쪽', '뒤 오른쪽', '앞 오른쪽', '앞 왼쪽']
const pct = (n) => `${Math.round(n * 1000) / 10}%`
const clamp01 = (n) => Math.min(1, Math.max(0, n))

export function FloorCornerPicker({ photoUrl, points, onChange, error, disabled }) {
  const frame = useRef(null)
  const dragging = useRef(null)
  const next = points.length < 4 ? CORNERS[points.length] : null

  const toRatio = (e) => {
    const box = frame.current.getBoundingClientRect()
    return { x: clamp01((e.clientX - box.left) / box.width), y: clamp01((e.clientY - box.top) / box.height) }
  }
  const setPoint = (i, p) => onChange(points.map((q, j) => (j === i ? p : q)))

  const handleFrameDown = (e) => {
    if (disabled || !next || e.button !== 0) return
    onChange([...points, toRatio(e)])
  }
  const startDrag = (i) => (e) => {
    if (disabled) return
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    dragging.current = i
  }
  const drag = (e) => { if (dragging.current !== null) setPoint(dragging.current, toRatio(e)) }
  const endDrag = () => { dragging.current = null }
  const handleKey = (i) => (e) => {
    const step = e.shiftKey ? 0.02 : 0.005
    const move = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[e.key]
    if (!move || disabled) return
    e.preventDefault()
    setPoint(i, { x: clamp01(points[i].x + move[0]), y: clamp01(points[i].y + move[1]) })
  }

  return (
    <div className="pl-corners">
      <p className={error ? 'field-error' : 'pl-corners-guide'} role={error ? 'alert' : 'status'} id="pl-corners-help">
        {error || (next
          ? <>사진에서 가구를 놓을 바닥의 네 모서리를 차례로 눌러 주세요. 다음 점: <strong>{points.length + 1}. {next}</strong></>
          : '네 모서리를 다 찍었어요. 점을 끌거나, 점을 고른 뒤 화살표 키로 고칠 수 있어요.')}
      </p>
      <div ref={frame} className={`pl-corners-frame${next && !disabled ? ' is-picking' : ''}`}
        onPointerDown={handleFrameDown} onPointerMove={drag} onPointerUp={endDrag} onPointerCancel={endDrag}>
        <img src={photoUrl} alt="바닥 모서리를 찍을 방 사진" draggable={false} />
        <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
          {points.length > 1 && (
            <polygon points={points.map((p) => `${p.x},${p.y}`).join(' ')} vectorEffect="non-scaling-stroke"
              className={points.length === 4 ? 'is-closed' : ''} />
          )}
        </svg>
        {points.map((p, i) => (
          <button key={CORNERS[i]} type="button" className="pl-corner" style={{ left: pct(p.x), top: pct(p.y) }}
            aria-label={`${i + 1}. ${CORNERS[i]} 모서리 (가로 ${pct(p.x)}, 세로 ${pct(p.y)}). 화살표 키로 옮겨요`}
            aria-describedby="pl-corners-help" disabled={disabled}
            onPointerDown={startDrag(i)} onPointerMove={drag} onPointerUp={endDrag} onKeyDown={handleKey(i)}>
            {i + 1}
          </button>
        ))}
      </div>
      <div className="pl-corners-tools">
        <ol className="pl-corners-order" aria-label="찍는 순서">
          {CORNERS.map((c, i) => <li key={c} className={i < points.length ? 'is-done' : i === points.length ? 'is-next' : ''}>{c}</li>)}
        </ol>
        <button type="button" className="link" disabled={disabled || !points.length} onClick={() => onChange(points.slice(0, -1))}>마지막 점 지우기</button>
        <button type="button" className="link" disabled={disabled || !points.length} onClick={() => onChange([])}>처음부터 다시 찍기</button>
      </div>
    </div>
  )
}
