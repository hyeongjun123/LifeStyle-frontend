// 가상 피팅(C-03/C-04) 샘플. 실제로는 서버가 외부 피팅 모델을 비동기로 부른다 (F-FIT-04~07).
// API: GET /api/fitting/products · POST /api/fittings (multipart: 사진 + optionIds, 종류마다 한 벌씩 최대 5벌) → 202 { requestKey }
//      GET /api/fittings/{requestKey} (2~3초마다 상태) · GET /api/fittings/{requestKey}/result (한 번만 전달)
import { canFit, FITTING_MAX_ITEMS, outfitIds, pickOutfit } from './fittingSlots.js'
import resultImage from '../assets/images/theme-e-fitting.jpg'
import { sampleAccountSummary } from './sampleAccount.js'
import { getSampleDetail } from './sampleProductDetail.js'
import { findSampleByNo, sampleProducts } from './sampleProducts.js'

export const FITTING_DAILY_LIMIT = 5
export const FITTING_TIMEOUT_SEC = 120
export const POLL_MS = 2500
export const PHOTO_MAX_BYTES = 10 * 1024 * 1024
export const PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp']

// 피팅용 이미지가 있는 의류. 품절도 체험할 수 있다(구매만 막는다).
export const fittingProducts = () => sampleProducts
  .filter((p) => p.category === 'clothes' && !p.hidden)
  .map((p) => getSampleDetail(p.id))
  .filter(canFit)

// 전신 사진은 서버에 미리 올리지 않고 브라우저에만 둔다. 상품을 바꿔도 같은 사진으로 다시 요청할 수 있게 화면 밖에 보관한다.
// 피팅 화면을 벗어나면 FittingPhotoScope가 지운다.
let photo = null // { file, url }
export const getPhoto = () => photo
export function setPhoto(file) {
  if (photo) URL.revokeObjectURL(photo.url) // 이전 미리보기 해제 (F-FIT-01)
  photo = file ? { file, url: URL.createObjectURL(file) } : null
  return photo
}

// 화면에서 먼저 하는 사진 검사 (서버가 실제 내용까지 다시 검사한다)
export function checkPhoto(file) {
  if (!PHOTO_TYPES.includes(file.type) && !/\.(jpe?g|png|webp)$/i.test(file.name)) return 'JPG·PNG·WEBP 사진만 쓸 수 있어요.'
  if (file.size > PHOTO_MAX_BYTES) return '사진이 10MB를 넘어요. 더 작은 사진을 골라 주세요.'
  return ''
}

export const fittingErrors = {
  INVALID_IMAGE: '사진 파일을 읽을 수 없어요. 다른 사진으로 다시 시도해 주세요.',
  PERSON_NOT_FOUND: '사진에서 사람을 찾지 못했어요. 머리부터 발끝까지 한 사람만 나온 정면 사진으로 다시 시도해 주세요.',
  MODEL_FAILED: '착용 이미지를 만들지 못했어요. 잠시 뒤 다시 시도해 주세요.',
  TIMEOUT: `처리 시간이 ${FITTING_TIMEOUT_SEC}초를 넘어 요청을 멈췄어요. 올린 사진은 바로 지웠어요. 다시 시도해 주세요.`,
  LIMIT: '오늘 가상 피팅 횟수를 모두 썼어요. 자정(한국 시각)에 다시 쓸 수 있어요.',
  TOO_MANY: `옷은 한 번에 ${FITTING_MAX_ITEMS}벌까지만 입어 볼 수 있어요.`,
  BUSY: '이미 진행 중인 가상 체험이 있어요. 끝난 뒤 다시 요청해 주세요.',
  TOO_LARGE: '사진이 10MB를 넘어요. 더 작은 사진을 골라 주세요.',
}

// 작업: 대기 → 처리 중 → 완료/실패. 화면 확인용으로 파일 이름에 따라 실패를 흉내 낸다.
//   이름에 'noperson' → 인물 미검출, 'fail' → 모델 실패, 'slow' → 시간 초과
const jobs = new Map()
let running = null
export function requestFitting({ optionIds }) {
  if (optionIds.length > FITTING_MAX_ITEMS) return Promise.reject({ code: 'TOO_MANY' }) // 400
  if (running) compute(running) // 화면을 떠난 사이 끝났으면 잠금이 풀린다
  if (running) return Promise.reject({ code: 'BUSY' }) // 피팅·배치 합쳐 회원당 동시 1건 (409)
  if (sampleAccountSummary.fittingRemaining <= 0) return Promise.reject({ code: 'LIMIT' }) // 429
  const name = photo?.file.name.toLowerCase() ?? ''
  const requestKey = `fit-${Date.now()}`
  const outcome = name.includes('noperson') ? 'PERSON_NOT_FOUND' : name.includes('fail') ? 'MODEL_FAILED' : name.includes('slow') ? 'TIMEOUT' : 'OK'
  jobs.set(requestKey, { optionIds, startedAt: Date.now(), outcome, delivered: false })
  running = requestKey
  return new Promise((resolve) => setTimeout(() => resolve({ requestKey }), 300))
}

// 상태 계산: PENDING / PROCESSING / COMPLETED / FAILED. 끝난 작업은 동시 1건 잠금을 풀고, 성공만 횟수를 쓴다.
function compute(requestKey) {
  const job = jobs.get(requestKey)
  const sec = (Date.now() - job.startedAt) / 1000
  let status = sec < 2 ? 'PENDING' : 'PROCESSING'
  let errorCode = null
  if (job.outcome === 'TIMEOUT') { if (sec >= 12) { status = 'FAILED'; errorCode = 'TIMEOUT' } } // 화면 확인용으로 120초 대신 12초
  else if (job.outcome !== 'OK') { if (sec >= 5) { status = 'FAILED'; errorCode = job.outcome } }
  else if (sec >= 7) status = 'COMPLETED'
  if (status === 'FAILED' || status === 'COMPLETED') {
    if (running === requestKey) running = null
    if (status === 'COMPLETED' && !job.counted) { job.counted = true; sampleAccountSummary.fittingRemaining -= 1 }
  }
  return { status, errorCode }
}
export function fittingStatus(requestKey) {
  if (!jobs.has(requestKey)) return Promise.reject({ code: 'NOT_FOUND' })
  return Promise.resolve(compute(requestKey))
}

// 결과는 한 번만 전달하고 서버 파일을 지운다 (F-FIT-07). 다시 열면 404.
export function fittingResult(requestKey) {
  const job = jobs.get(requestKey)
  if (!job || job.delivered) return Promise.reject({ code: 'GONE' })
  job.delivered = true
  return Promise.resolve({ imageUrl: resultImage, position: 'right' }) // 예시 사진은 입기 전·후가 나란히 있어 오른쪽(입은 후)만 보여 준다
}

// 피팅 화면이 쓰는 샘플 작업 묶음 (실제 로그인이면 api/fittingApi.js의 serverFittingWork)
export const sampleFittingWork = {
  request: ({ optionIds }) => requestFitting({ optionIds }),
  status: fittingStatus,
  result: fittingResult,
  errorOf: (error) => ({ code: error?.code }),
  remaining: () => sampleAccountSummary.fittingRemaining,
}

// 주소의 상품 번호로 샘플 옷을 찾는다. 실제 상품 번호(숫자)는 같은 번호의 샘플로 바꾼다
const sampleIdOf = (id) => (/^\d+$/.test(id) ? findSampleByNo(id)?.id : id)
export const sampleOutfit = ({ ids }) => pickOutfit(outfitIds(ids).map((id) => getSampleDetail(sampleIdOf(id))).filter(Boolean))
export const sampleCatalog = () => fittingProducts()
