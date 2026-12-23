import { Component, lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { furnitureShape } from '../../utils/furnitureShape.js'
import { modelProgressSnapshot, subscribeModelProgress } from '../../utils/modelProgress.js'
import { toRoomPoint, visibleFloorArea } from '../../utils/placementPhoto.js'
import { clampToArea, freeSpot, hasSize, nearestFreeSpot, overflowAxes, overlappingPairs, placeableOption, roomArea, startPosition, wallGaps } from '../../utils/placementLayout.js'
import { particle } from '../../utils/particle.js'
import { FurniturePicker } from './FurniturePicker.jsx'

const RoomScene = lazy(() => import('./RoomScene.jsx'))
const PhotoRoomScene = lazy(() => import('./PhotoRoomScene.jsx'))
const mm = (n) => `${n.toLocaleString('ko-KR')}mm`
const STEP = 100 // 버튼 한 번에 옮기는 거리(mm)
const MAX_ITEMS = 8 // 한 방에 놓는 가구 수. 많으면 3D가 느려진다
const moves = [['왼쪽으로', -STEP, 0, '←'], ['안쪽으로', 0, -STEP, '↑'], ['앞으로', 0, STEP, '↓'], ['오른쪽으로', STEP, 0, '→']]
const turn = (deg) => ((deg % 360) + 360) % 360
const sizeOf = (o) => ({ width: o.widthMm, depth: o.depthMm, height: o.heightMm })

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

// 입력한 크기의 방에 가구를 실제 크기로 놓아 본다 (F-FUR-03 옵션 교체, F-FUR-08).
// 이 화면의 가구(main)가 먼저 놓이고, '가구 더 놓기'로 최대 8개까지 함께 놓아 볼 수 있다.
// 옮기기·돌리기는 고른 가구 하나에 적용한다. 가구를 누르거나 아래 목록에서 고른다. 버튼으로도 되게 해서 키보드로 쓸 수 있다.
// 옵션을 바꾸면 위치와 방향은 두고 가구만 바뀐다. room: { width, depth, height } (mm)
// 놓은 상태(layout)는 페이지가 들고 있어서, 방 크기를 고쳐 다시 비교해도 놓은 가구가 남는다.
// layout의 모양은 utils/placementLayout.js의 emptyLayout에 적어 두었다.
// photo(사진으로 만든 방 결과)를 주면 그 방에 놓는다. 방 크기는 요청할 때 보낸 공간 크기이고, 이 가구는 서버가 정한 자리에서 시작한다.
// 사진 방에서 네 점으로 표시한 공간은 크기를 재는 기준이자 이 가구의 첫 자리일 뿐이다. 가구는 사진에 보이는 바닥 어디로든
// 옮길 수 있고(visibleFloorArea), 더 놓는 가구는 이 가구 옆 빈자리부터 놓는다. 표시한 공간보다 큰지는 이 가구만 따진다.

const zeroView = { yaw: 0, pitch: 0 }
const PHOTO_STAGE_MAX_HEIGHT = 640
// 사진 비율을 지켜야 3D와 사진이 겹친다. 세로로 긴 사진은 높이를 줄이면서 폭도 같이 줄인다
const photoStage = ({ width, height }) => ({ aspectRatio: `${width} / ${height}`, width: `min(100%, ${Math.round((PHOTO_STAGE_MAX_HEIGHT * width) / height)}px)` })

export function RoomViewer({ room: sizeRoom, photo = null, option, product, layout, onLayoutChange }) {
  const room = photo ? photo.result.space : sizeRoom
  const { main, extras, selectedKey } = layout
  const setLayout = (change) => onLayoutChange((l) => ({ ...l, ...change(l) }))
  const setSelectedKey = (key) => setLayout(() => ({ selectedKey: key }))
  const [picking, setPicking] = useState(false)
  const [viewKey, setViewKey] = useState(0)
  const [view, setView] = useState(zeroView) // 사진 방의 시점 회전(도)
  const captureRef = useRef(null) // 사진 방 화면 캡처 (PhotoRoomScene이 채운다)
  const [shot, setShot] = useState(null) // 전후 비교: { url } 또는 { error }
  useEffect(() => () => { if (shot?.url) URL.revokeObjectURL(shot.url) }, [shot])
  // 가구를 옮길 수 있는 바닥: 크기로 만든 방은 방 전체, 사진 방은 사진에 보이는 바닥 전체
  const result = photo?.result
  const area = useMemo(() => (result ? visibleFloorArea(result) : roomArea(sizeRoom)), [result, sizeRoom])

  if (!hasSize(option)) return <p className="muted">이 옵션은 규격 정보가 없어 3D로 놓아 볼 수 없어요. 다른 옵션을 골라 주세요.</p>
  if (!hasWebGL()) return <p className="field-error" role="alert">이 브라우저에서는 3D 화면을 볼 수 없어요. 최신 Chrome이나 Edge에서 다시 열어 주세요. 규격 비교 결과는 그대로 쓸 수 있어요.</p>

  // 놓인 가구 전부: 위치는 언제나 벽 안쪽으로 맞춘다 (방 크기·옵션·방향이 바뀌어도)
  const items = [
    { key: 'main', product, option: photo && !option.modelUrl && photo.result.modelUrl ? { ...option, modelUrl: photo.result.modelUrl } : option,
      moved: main.moved, start: photo ? toRoomPoint(photo.result.furniturePosition ?? spaceCenter(photo.result), photo.result) : startPosition(sizeOf(option), room), rotation: main.rotation },
    ...extras.map((e) => ({ ...e, option: e.product.options.find((o) => o.optionId === e.optionId) })),
  ].map((item) => {
    const size = sizeOf(item.option)
    return { ...item, size, position: clampToArea(item.moved ?? item.start, size, item.rotation, area) }
  })
  const pairs = overlappingPairs(items)
  const overlapping = new Set(pairs.flat())
  // 사진 방에서 표시한 공간보다 큰지는 이 화면의 가구만 따진다 (더 놓은 가구는 공간 밖에 놓이는 게 정상)
  const checksSpace = (item) => !photo || item.key === 'main'
  const warnings = items.map((item, i) => [
    checksSpace(item) && overflowAxes(item.size, item.rotation, room).length > 0 && (photo ? '표시한 공간보다 커요' : '방보다 커요'),
    overlapping.has(i) && '다른 가구와 겹쳐요',
  ].filter(Boolean))
  const sceneItems = items.map((item, i) => ({ ...item, selected: item.key === selectedKey, over: warnings[i].length > 0 }))
  const selected = items.find((i) => i.key === selectedKey) ?? items[0]
  const selectedIndex = items.indexOf(selected)

  // 고른 가구 하나만 바꾼다
  const update = (key, change) => {
    if (key === 'main') setLayout((l) => ({ main: { ...l.main, ...change } }))
    else setLayout((l) => ({ extras: l.extras.map((e) => (e.key === key ? { ...e, ...change } : e)) }))
  }
  const move = (key, next) => {
    const item = items.find((i) => i.key === key)
    update(key, { moved: clampToArea(next, item.size, item.rotation, area) })
  }
  const add = (picked) => {
    const pickedOption = placeableOption(picked)
    const start = photo ? nearestFreeSpot(sizeOf(pickedOption), area, items, items[0].position) : freeSpot(sizeOf(pickedOption), room, items)
    const key = `extra-${Date.now()}`
    setLayout((l) => ({ extras: [...l.extras, { key, product: picked, optionId: pickedOption.optionId, start, moved: null, rotation: 0 }], selectedKey: key }))
    setPicking(false)
  }
  const remove = (key) => {
    setLayout((l) => ({ extras: l.extras.filter((e) => e.key !== key), selectedKey: l.selectedKey === key ? 'main' : l.selectedKey }))
  }

  const over = checksSpace(selected) ? overflowAxes(selected.size, selected.rotation, room) : []
  const gaps = wallGaps(selected.position, selected.size, selected.rotation, room)
  const insideSpace = Object.values(gaps).every((g) => g >= 0)
  const crossing = pairs.filter((pair) => pair.includes(selectedIndex)).map(([a, b]) => items[a === selectedIndex ? b : a].product.name)
  const otherCrossing = pairs.some((pair) => !pair.includes(selectedIndex))
  const gapText = `왼쪽 ${mm(gaps.left)} · 오른쪽 ${mm(gaps.right)} · 안쪽 ${mm(gaps.back)} · 앞쪽 ${mm(gaps.front)}`
  const status = over.length
    ? `‘${selected.product.name}’ 가구는 지금 방향으로 ${over.join('·')} 크기가 ${photo ? '표시한 공간' : '방'}보다 커요.`
    : crossing.length
      ? `‘${selected.product.name}’ 가구가 다른 가구와 겹쳐요: ${crossing.map((n) => `‘${n}’`).join(', ')}`
      : !photo
        ? `‘${selected.product.name}’ 벽까지 거리: ${gapText}`
        : insideSpace
          ? `‘${selected.product.name}’ 표시한 공간 가장자리까지: ${gapText}`
          : `‘${selected.product.name}’ 표시한 공간 밖, 사진 속 바닥에 놓여 있어요. 다른 가구와 겹치지 않아요.`
  const takeShot = async () => {
    try {
      const blob = await captureRef.current?.()
      setShot(blob ? { url: URL.createObjectURL(blob) } : { error: true })
    } catch {
      setShot({ error: true })
    }
  }
  const hasModel = (item) => item.option.modelUrl || furnitureShape({ type: item.product.type, name: item.product.name, ...item.size })

  return (
    <div className="pl-3d">
      <div className={`pl-3d-stage${photo ? ' is-photo' : ''}`} style={photo ? photoStage(photo.result.image) : undefined}>
        <SceneBoundary>
          <Suspense fallback={<p className="muted pl-3d-wait" role="status">3D 화면을 준비하는 중이에요…</p>}>
            {photo
              ? <PhotoRoomScene photo={photo} area={area} items={sceneItems} view={view} onView={setView} onMove={move} onSelect={setSelectedKey} captureRef={captureRef}
                  label={`내 방 사진에 가구 ${items.length}개를 놓은 3D 화면. 지금 고른 가구는 ${selected.product.name}${particle(selected.product.name, '이에요/예요')}. 아래 버튼으로 옮기고 돌릴 수 있어요.`} />
              : <RoomScene room={room} items={sceneItems} viewKey={viewKey} onMove={move} onSelect={setSelectedKey}
                  label={`방에 가구 ${items.length}개를 놓은 3D 화면. 지금 고른 가구는 ${selected.product.name}${particle(selected.product.name, '이에요/예요')}. 아래 버튼으로 옮기고 돌릴 수 있어요.`} />}
          </Suspense>
        </SceneBoundary>
        <ModelDownloads />
      </div>
      <p className={`pl-3d-status${over.length || crossing.length ? ' is-over' : ''}`} role="status">
        {status}
        {otherCrossing && <span className="pl-3d-status-more">빨갛게 보이는 다른 가구끼리도 겹쳐 있어요.</span>}
      </p>
      <div className="pl-3d-tools">
        <div role="group" aria-label={`${selected.product.name} 옮기기 (한 번에 ${STEP}mm)`}>
          {moves.map(([label, dx, dz, icon]) => (
            <button key={label} type="button" className="pl-3d-btn" aria-label={label} title={label}
              onClick={() => move(selected.key, { x: selected.position.x + dx, z: selected.position.z + dz })}>{icon}</button>
          ))}
        </div>
        <div role="group" aria-label={`${selected.product.name} 돌리기`} className="pl-3d-turn">
          <label htmlFor="pl-3d-angle">방향</label>
          <input id="pl-3d-angle" type="range" min="0" max="345" step="15" value={selected.rotation}
            aria-valuetext={`${selected.rotation}도`} onChange={(e) => update(selected.key, { rotation: Number(e.target.value) })} />
          <output htmlFor="pl-3d-angle">{selected.rotation}°</output>
          <button type="button" className="pl-3d-btn is-text" onClick={() => update(selected.key, { rotation: turn(selected.rotation + 90) })}>90° 돌리기</button>
        </div>
        <div>
          <button type="button" className="link" onClick={() => { setViewKey((n) => n + 1); setView(zeroView) }}>처음 시점으로</button>
          <button type="button" className="link" onClick={() => update(selected.key, { moved: null, rotation: 0 })}>처음 자리로</button>
          {photo && <button type="button" className="link" onClick={takeShot}>{shot ? '지금 화면으로 다시 비교' : '전후 비교'}</button>}
        </div>
        {photo && <ViewSliders view={view} limits={photo.result.view} onChange={setView} />}
      </div>
      {photo && shot && <BeforeAfter before={photo.imageUrl} shot={shot} productName={product.name} onClose={() => setShot(null)} />}

      <section className="pl-items" aria-labelledby="pl-items-title">
        <div className="pl-items-head">
          <h3 id="pl-items-title">놓인 가구 {items.length}/{MAX_ITEMS}</h3>
          <button type="button" className="btn secondary" disabled={items.length >= MAX_ITEMS} onClick={() => setPicking(true)}>+ 가구 더 놓기</button>
        </div>
        <ul>
          {items.map((item, i) => (
            <li key={item.key} className={`pl-item${item.key === selected.key ? ' is-selected' : ''}${sceneItems[i].over ? ' is-over' : ''}`}>
              <label className="pl-item-pick">
                <input type="radio" name="pl-selected" checked={item.key === selected.key} onChange={() => setSelectedKey(item.key)} />
                <span>
                  <strong>{item.product.name}</strong>
                  <small>{item.key === 'main' ? `${item.option.label} · 이 화면의 가구` : item.option.label} · {mm(item.size.width)} × {mm(item.size.depth)}
                    {warnings[i].length > 0 && <em className="pl-item-warn"> · {warnings[i].join(', ')}</em>}</small>
                </span>
              </label>
              {item.key !== 'main' && (
                <>
                  {item.product.options.filter(hasSize).length > 1 && (
                    <select aria-label={`${item.product.name} 옵션`} value={String(item.optionId)}
                      onChange={(e) => update(item.key, { optionId: item.product.options.find((o) => String(o.optionId) === e.target.value).optionId })}>
                      {item.product.options.filter(hasSize).map((o) => <option key={o.optionId} value={String(o.optionId)}>{o.label}{o.soldOut ? ' (품절)' : ''}</option>)}
                    </select>
                  )}
                  <a className="link" href={item.product.detailPath} target="_blank" rel="noreferrer">상품 보기</a>
                  <button type="button" className="link" onClick={() => remove(item.key)} aria-label={`${item.product.name} 빼기`}>빼기</button>
                </>
              )}
            </li>
          ))}
        </ul>
      </section>

      <p className="pl-result-note">
        가구를 누르면 고를 수 있고, 끌면 옮겨져요. 빈 곳을 끌면 보는 방향이 바뀌어요.
        {photo && ' 네 모서리로 표시한 공간(초록 테두리)은 크기를 재는 기준이에요. 가구는 사진에 보이는 바닥 어디로든 옮길 수 있어요. 사진 한 장으로 만든 입체라 처음 각도 근처에서만 자연스럽고, 화면 속 크기는 참고용이에요. 들어가는지는 위의 규격 비교 결과로 확인해 주세요.'}
        {items.every((item) => item.option.modelUrl)
          ? ''
          : ` 크기는 실제 규격과 같고, 모양과 색은 비슷하게 만든 모형이에요. 자세한 디자인은 상품 사진을 확인해 주세요.${items.some((item) => item.product.type === '침대') ? ' 매트리스와 이불은 상품에 포함되지 않을 수 있어요.' : ''}${items.some((item) => !hasModel(item)) ? ' 모양을 만들 수 없는 가구는 실제 크기의 상자에 사진을 붙여 보여 드려요.' : ''}`}
      </p>

      {picking && <FurniturePicker onPick={add} onClose={() => setPicking(false)} />}
    </div>
  )
}

const spaceCenter = ({ floor, space }) => floor.origin.map((v, i) => v + floor.widthAxis[i] * (space.width / 2) + floor.depthAxis[i] * (space.depth / 2))

const mb = (bytes) => (bytes / 1e6).toFixed(1)

// 가구 3D 모델(12~50MB)을 받는 동안 3D 화면 아래쪽에 받은 양을 보여 준다. 그동안 가구는 기본 모양으로 보인다
function ModelDownloads() {
  const { loaded, total, count } = useSyncExternalStore(subscribeModelProgress, modelProgressSnapshot)
  if (!count) return null
  return (
    <div className="pl-model-progress">
      {/* 숫자는 계속 바뀌므로 화면 낭독은 처음 한 번만 하고, 받은 양은 진행 막대로 읽게 한다 */}
      <span><span role="status">가구 3D 모델을 받는 중이에요{count > 1 ? ` (${count}개)` : ''}</span>
        <span aria-hidden="true"> · {total ? `${mb(loaded)} / ${mb(total)}MB` : `${mb(loaded)}MB`}</span></span>
      <progress max={total || undefined} value={total ? loaded : undefined} aria-label="가구 3D 모델 받기" />
    </div>
  )
}

// 전후 비교 (F-FUR-08). 원본 방 사진과, 가구를 놓은 화면을 찍은 이미지를 나란히 보여 준다. 찍은 이미지는 저장할 수 있다
function BeforeAfter({ before, shot, productName, onClose }) {
  return (
    <section className="pl-compare" aria-labelledby="pl-compare-title">
      <div className="pl-compare-head">
        <h3 id="pl-compare-title">전후 비교</h3>
        <button type="button" className="link" onClick={onClose}>닫기</button>
      </div>
      {shot.error
        ? <p className="field-error" role="alert">화면을 찍지 못했어요. 3D 화면이 다 보인 뒤 다시 눌러 주세요.</p>
        : (
          <>
            <div className="pl-compare-pair">
              <figure>
                <img src={before} alt="가구를 놓기 전 원본 방 사진" />
                <figcaption>전 · 원본 사진</figcaption>
              </figure>
              <figure>
                <img src={shot.url} alt={`${productName} 배치 후 방 화면`} />
                <figcaption>후 · 가구를 놓은 화면</figcaption>
              </figure>
            </div>
            <p className="muted">
              ‘전후 비교’를 누른 순간의 화면이에요. 가구를 옮겼다면 ‘지금 화면으로 다시 비교’를 눌러 주세요.{' '}
              <a className="link" href={shot.url} download="가구배치-비교.jpg">찍은 화면 저장</a>
            </p>
          </>
        )}
    </section>
  )
}

// 사진 방의 보는 방향. 끌기 대신 키보드로도 바꿀 수 있게 한다. 범위는 서버가 정한 값(좌우·위아래 ±도)
function ViewSliders({ view, limits, onChange }) {
  const sliders = [['yaw', '좌우', limits.maxYawDeg], ['pitch', '위아래', limits.maxPitchDeg]]
  return (
    <div role="group" aria-label="보는 방향" className="pl-3d-view">
      {sliders.map(([key, label, max]) => (
        <span key={key} className="pl-3d-turn">
          <label htmlFor={`pl-view-${key}`}>시점 {label}</label>
          <input id={`pl-view-${key}`} type="range" min={-max} max={max} step="1" value={Math.round(view[key])}
            aria-valuetext={`${Math.round(view[key])}도`} onChange={(e) => onChange({ ...view, [key]: Number(e.target.value) })} />
        </span>
      ))}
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
