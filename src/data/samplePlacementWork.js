// 가구 배치 '사진으로 방 만들기'(요청 → 상태 → 결과) 샘플. 샘플 로그인에서 서버 없이 화면을 확인한다.
// 서버처럼 바닥 네 점과 공간 크기로 바닥 위치를 계산하고, 바닥·벽·천장만 있는 상자 방의 깊이 지도를 결과로 준다.
// (사진 속 가구 같은 물체는 깊이에 나오지 않는다.) 화면 확인용으로 사진 파일 이름에 'fail'이 있으면 처리에 실패한다.
import { boxRoomDepth, depthCuts, estimateFloorPose, parsePlacementResult, writeDepth, writeEdges } from '../utils/placementPhoto.js'
import { sampleAccountSummary } from './sampleAccount.js'
import { samplePlacementCatalog } from './samplePlacement.js'

const FLOOR_ERROR = '카메라 위치를 계산할 수 없습니다. 점 위치를 확인하거나 사진을 다시 찍어 주세요.'
const invalid = (field, message) => ({ status: 400, code: 'INVALID_INPUT', message: '입력값이 올바르지 않습니다.', errors: [{ field, message }] })

const jobs = new Map()
let running = null

function makeResult({ optionId, space, pose, image }) {
  const option = samplePlacementCatalog().flatMap((p) => p.options.map((o) => ({ ...o, productName: p.name }))).find((o) => o.optionId === optionId)
  const s = { width: Number(space.width), depth: Number(space.depth), height: Number(space.height) }
  const depth = boxRoomDepth({ floor: pose.floor, space: s, horizontalFovDeg: pose.horizontalFovDeg, image })
  const { origin, widthAxis, depthAxis } = pose.floor
  const center = origin.map((v, i) => v + widthAxis[i] * (s.width / 2) + depthAxis[i] * (s.depth / 2))
  const vFov = (2 * Math.atan(Math.tan((pose.horizontalFovDeg * Math.PI) / 360) * (image.height / image.width)) * 180) / Math.PI
  return {
    image,
    camera: { horizontalFovDeg: pose.horizontalFovDeg, verticalFovDeg: vFov, fovFromExif: false },
    floor: pose.floor,
    space: { widthMm: s.width, depthMm: s.depth, heightMm: s.height },
    furniture: { optionId, productName: option?.productName, widthMm: option?.widthMm, depthMm: option?.depthMm, heightMm: option?.heightMm, position: center, modelUrl: null },
    depth: { width: depth.width, height: depth.height, encoding: 'uint16-le-mm', data: writeDepth(depth.values) },
    edges: { encoding: '2bit-right-down', data: writeEdges(depthCuts(depth.values, depth.width, depth.height)), jumpRatio: 1.08, cutCount: 0 },
    view: { maxYawDeg: 15, maxPitchDeg: 8 },
    restoration: { restored: false, depth: null, image: null },
  }
}

function request({ file, optionId, space, points, image }) {
  if (running && compute(running).status !== 'COMPLETED' && compute(running).status !== 'FAILED') return Promise.reject({ status: 409, code: 'AI_REQUEST_IN_PROGRESS' })
  if (sampleAccountSummary.placementRemaining <= 0) return Promise.reject({ status: 429, code: 'AI_USAGE_LIMIT_EXCEEDED' })
  if (points.length !== 4) return Promise.reject(invalid('floorPoints', '바닥 네 점을 모두 찍어 주세요.'))
  if (points.some(({ x, y }) => x < 0 || x > 1 || y < 0 || y > 1)) return Promise.reject(invalid('floorPoints', '바닥 점은 사진 안에 있어야 합니다.'))
  const pose = estimateFloorPose(points, Number(space.width), Number(space.depth), image.height / image.width)
  if (!pose) return Promise.reject(invalid('floorPoints', FLOOR_ERROR)) // 요청할 때 바로 알려 주고 횟수는 쓰지 않는다
  const requestKey = `pl-${Date.now()}`
  jobs.set(requestKey, { startedAt: Date.now(), fail: /fail/i.test(file.name), result: makeResult({ optionId, space, pose, image }), delivered: false })
  running = requestKey
  return new Promise((resolve) => setTimeout(() => resolve({ requestKey }), 300))
}

// PENDING(2초) → PROCESSING → 6초에 COMPLETED(실패 흉내면 FAILED). 성공만 횟수를 쓴다
function compute(requestKey) {
  const job = jobs.get(requestKey)
  const sec = (Date.now() - job.startedAt) / 1000
  if (sec < 2) return { status: 'PENDING', message: null }
  if (sec < 6) return { status: 'PROCESSING', message: null }
  if (job.fail) return { status: 'FAILED', message: '배치 결과를 만들지 못했습니다. 다시 시도해 주세요.' }
  if (!job.counted) { job.counted = true; sampleAccountSummary.placementRemaining -= 1 }
  return { status: 'COMPLETED', message: null }
}

export const samplePlacementWork = {
  request,
  status: (requestKey) => (jobs.has(requestKey) ? Promise.resolve(compute(requestKey)) : Promise.reject({ status: 404, code: 'NOT_FOUND' })),
  result: (requestKey) => {
    const job = jobs.get(requestKey)
    if (!job || job.delivered) return Promise.reject({ status: 410, code: 'AI_RESULT_GONE' })
    job.delivered = true
    return Promise.resolve(parsePlacementResult(job.result))
  },
  errorOf: null, // 서버와 같은 모양의 오류를 내므로 serverPlacementWork.errorOf를 쓴다
}
