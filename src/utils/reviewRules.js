// 리뷰 입력 규칙 (F-REV-02). 서버(ReviewWriteService)와 같다: 평점 1~5, 앞뒤 공백을 뺀 본문 10~1,000자, 사진 3장
export const REVIEW_MIN = 10
export const REVIEW_MAX = 1000
export const REVIEW_PHOTOS = 3

export function validateReview({ rating, content }) {
  const errors = {}
  const text = content.trim()
  // 사진과 함께 보내면 브라우저가 줄바꿈을 두 글자(\r\n)로 바꿔서 서버는 줄바꿈을 2자로 센다
  const sentLength = text.replaceAll('\n', '\r\n').length
  if (!rating) errors.rating = '평점을 골라 주세요.'
  if (text.length < REVIEW_MIN) errors.content = `리뷰는 ${REVIEW_MIN}자 이상 적어 주세요. (지금 ${text.length}자)`
  else if (sentLength > REVIEW_MAX) errors.content = `리뷰는 줄바꿈을 2자로 세어 ${REVIEW_MAX.toLocaleString()}자까지 쓸 수 있어요. (지금 ${sentLength.toLocaleString()}자)`
  return errors
}

// 서버가 알려 준 입력 오류의 이름 → 화면의 입력칸 이름
const fieldNames = { rating: 'rating', content: 'content', images: 'photos', keepImageIds: 'photos' }

/** 저장 실패를 입력칸별 문구로 바꾼다. 특정 칸의 문제가 아니면 form에 담는다 */
export function reviewFailure(error) {
  if (error.status === 0 || error.status >= 500) return { form: '저장 결과를 확인하지 못했어요. 잠시 후 주문 상세에서 확인해 주세요.' }
  if (error.code === 'FILE_TOO_LARGE') return { photos: '사진 용량이 너무 커요. 한 장에 10MB 이하로 올려 주세요.' }
  const errors = {}
  for (const { field, message } of error.errors ?? []) errors[fieldNames[field] ?? 'form'] = message
  return Object.keys(errors).length ? errors : { form: error.message }
}
