import { Component, lazy, Suspense, useMemo, useState } from 'react'
import { furnitureColors, furnitureShape } from '../../utils/furnitureShape.js'
import { clampToRoom, overflowAxes, startPosition, wallGaps } from '../../utils/placementLayout.js'

const RoomScene = lazy(() => import('./RoomScene.jsx'))
const mm = (n) => `${n.toLocaleString('ko-KR')}mm`
const STEP = 100 // 버튼 한 번에 옮기는 거리(mm)
const moves = [['왼쪽으로', -STEP, 0, '←'], ['안쪽으로', 0, -STEP, '↑'], ['앞으로', 0, STEP, '↓'], ['오른쪽으로', STEP, 0, '→']]
const turn = (deg) => ((deg % 360) + 360) % 360

// three는 WebGL2가 있어야 그릴 수 있다. 한 번만 확인하고, 확인에 쓴 자리는 바로 돌려준다
let webgl = null
function hasWebGL() {
  if (webgl === null) {
    const gl = document.createElement('canvas').getContext('webgl2')
    webgl = Boolean(gl)
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }
  return webgl
}

// 입력한 크기의 방에 고른 가구를 실제 크기로 놓아 본다 (F-FUR-03 옵션 교체, F-FUR-08).
// 끌기·돌리기는 버튼으로도 되게 해서 키보드로 쓸 수 있다. 옵션을 바꾸면 위치와 방향은 두고 가구만 바뀐다.
// room: { width, depth, height } (mm)
export function RoomViewer({ room, option, product }) {
  const size = { width: option.widthMm, depth: option.depthMm, height: option.heightMm }
  const [moved, setMoved] = useState(null) // 아직 옮기지 않았으면 null → 안쪽 벽 가운데
  const [rotation, setRotation] = useState(0)
  const [viewKey, setViewKey] = useState(0)
  const { type, name } = product
  const shape = useMemo(() => furnitureShape({ type, name, width: size.width, depth: size.depth, height: size.height }), [type, name, size.width, size.depth, size.height])
  const colors = useMemo(() => furnitureColors({ type, name, label: option.label }), [type, name, option.label])

  if (!size.width || !size.depth || !size.height) return <p className="muted">이 옵션은 규격 정보가 없어 3D로 놓아 볼 수 없어요. 다른 옵션을 골라 주세요.</p>
  if (!hasWebGL()) return <p className="field-error" role="alert">이 브라우저에서는 3D 화면을 볼 수 없어요. 최신 Chrome이나 Edge에서 다시 열어 주세요. 규격 비교 결과는 그대로 쓸 수 있어요.</p>

  const position = clampToRoom(moved ?? startPosition(size, room), size, rotation, room)
  const over = overflowAxes(size, rotation, room)
  const gaps = wallGaps(position, size, rotation, room)
  const move = (next) => setMoved(clampToRoom(next, size, rotation, room))
  const status = over.length
    ? `지금 방향으로는 ${over.join('·')} 크기가 방보다 커요.`
    : `벽까지 거리: 왼쪽 ${mm(gaps.left)} · 오른쪽 ${mm(gaps.right)} · 안쪽 ${mm(gaps.back)} · 앞쪽 ${mm(gaps.front)}`

  return (
    <div className="pl-3d">
      <div className="pl-3d-stage">
        <SceneBoundary>
          <Suspense fallback={<p className="muted pl-3d-wait" role="status">3D 화면을 준비하는 중이에요…</p>}>
            <RoomScene room={room} option={option} shape={shape} colors={colors} imageUrl={option.imageUrl ?? product.imageUrl} position={position} rotation={rotation}
              over={over.length > 0} viewKey={viewKey} onMove={move} label={`${product.name} ${option.label}을(를) 방에 놓은 3D 화면. 아래 버튼으로 옮기고 돌릴 수 있어요.`} />
          </Suspense>
        </SceneBoundary>
      </div>
      <p className={`pl-3d-status${over.length ? ' is-over' : ''}`} role="status">{status}</p>
      <div className="pl-3d-tools">
        <div role="group" aria-label={`가구 옮기기 (한 번에 ${STEP}mm)`}>
          {moves.map(([label, dx, dz, icon]) => (
            <button key={label} type="button" className="pl-3d-btn" aria-label={label} title={label}
              onClick={() => move({ x: position.x + dx, z: position.z + dz })}>{icon}</button>
          ))}
        </div>
        <div role="group" aria-label="가구 돌리기" className="pl-3d-turn">
          <label htmlFor="pl-3d-angle">방향</label>
          <input id="pl-3d-angle" type="range" min="0" max="345" step="15" value={rotation}
            aria-valuetext={`${rotation}도`} onChange={(e) => setRotation(Number(e.target.value))} />
          <output htmlFor="pl-3d-angle">{rotation}°</output>
          <button type="button" className="pl-3d-btn is-text" onClick={() => setRotation(turn(rotation + 90))}>90° 돌리기</button>
        </div>
        <div>
          <button type="button" className="link" onClick={() => setViewKey((n) => n + 1)}>처음 시점으로</button>
          <button type="button" className="link" onClick={() => { setMoved(null); setRotation(0) }}>가구 처음 자리로</button>
        </div>
      </div>
      <p className="pl-result-note">
        가구를 끌면 옮겨지고, 빈 곳을 끌면 보는 방향이 바뀌어요.
        {!option.modelUrl && (shape
          ? ` 크기는 실제 규격과 같고, 모양과 색은 비슷하게 만든 모형이에요. 자세한 디자인은 상품 사진을 확인해 주세요.${type === '침대' ? ' 매트리스와 이불은 상품에 포함되지 않을 수 있어요.' : ''}`
          : ' 이 가구는 아직 3D 모델이 없어서 실제 크기의 상자에 사진을 붙여 보여 드려요.')}
      </p>
    </div>
  )
}

// 3D 파일을 받지 못했거나 그리다 실패해도 규격 비교와 구매는 계속 쓸 수 있게 이 칸만 안내로 바꾼다
class SceneBoundary extends Component {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() {
    if (!this.state.failed) return this.props.children
    return <p className="field-error pl-3d-wait" role="alert">3D 화면을 열지 못했어요. 새로고침한 뒤 다시 시도해 주세요.</p>
  }
}
