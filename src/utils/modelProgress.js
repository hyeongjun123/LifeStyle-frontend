// 가구 3D 모델(GLB, 12~50MB)을 받는 진행 상황. 3D 화면(Canvas) 안의 가구가 알리고, 화면 위 안내가 읽는다.
// 받기 시작한 가구가 화면에 있는 동안만 센다(같은 주소를 여러 가구가 받으면 한 번만). 이미 받은 모델은 다시 받지 않으므로 알리지 않는다.
const downloads = new Map() // url → { count, loaded, total }
const listeners = new Set()
let snapshot = { loaded: 0, total: 0, count: 0 }

function emit() {
  let loaded = 0
  let total = 0
  let known = true
  for (const d of downloads.values()) {
    loaded += d.loaded
    total += d.total
    if (!d.total) known = false
  }
  snapshot = { loaded, total: known ? total : 0, count: downloads.size }
  listeners.forEach((l) => l())
}

/** 이 주소의 모델을 기다리기 시작 → 끝낼 함수를 돌려준다 */
export function waitForModel(url) {
  const d = downloads.get(url)
  if (d) d.count += 1
  else downloads.set(url, { count: 1, loaded: 0, total: 0 })
  emit()
  return () => {
    const cur = downloads.get(url)
    if (!cur) return
    cur.count -= 1
    if (cur.count <= 0) downloads.delete(url)
    emit()
  }
}

/** 로더의 진행 이벤트. 기다리는 가구가 없으면 무시한다 */
export function reportModelProgress(url, event) {
  const d = downloads.get(url)
  if (!d) return
  d.loaded = event.loaded
  d.total = event.lengthComputable ? event.total : 0
  emit()
}

export const subscribeModelProgress = (listener) => { listeners.add(listener); return () => listeners.delete(listener) }
export const modelProgressSnapshot = () => snapshot
