// 배송지 입력 규칙 (F-MYP-06, F-ORD-02). 서버(AddressService)와 같다. 배송지 관리와 주문서 직접 입력이 같이 쓴다
export const MAX_ADDRESSES = 10
const PHONE = /^0\d{1,2}-?\d{3,4}-?\d{4}$/

export function validateAddress(v) {
  const e = {}
  if (!v.recipient.trim()) e.recipient = '받는 분을 입력해 주세요.'
  if (!v.phone.trim()) e.phone = '연락처를 입력해 주세요.'
  else if (!PHONE.test(v.phone.trim())) e.phone = '연락처 형식을 확인해 주세요. 예) 010-1234-5678'
  if (!v.postalCode.trim()) e.postalCode = '우편번호를 검색해 주세요.'
  else if (!/^\d{5}$/.test(v.postalCode.trim())) e.postalCode = '우편번호 5자리를 입력해 주세요.'
  if (!v.address.trim()) e.address = '주소를 입력해 주세요.'
  return e
}

/** 서버가 알려 준 입력 오류의 이름 → 화면의 입력칸 이름 */
export const addressFieldNames = {
  addressName: 'label', recipientName: 'recipient', recipientPhone: 'phone',
  postalCode: 'postalCode', address: 'address', detailAddress: 'detailAddress',
}

/** 저장 실패를 입력칸별 문구로 바꾼다. 특정 칸의 문제가 아니면 form에 담는다 */
export function addressFailure(error) {
  if (error.status === 0 || error.status >= 500) return { form: '처리 결과를 확인하지 못했어요. 잠시 후 배송지 목록을 확인해 주세요.' }
  const errors = {}
  for (const { field, message } of error.errors ?? []) errors[addressFieldNames[field] ?? 'form'] = message
  return Object.keys(errors).length ? errors : { form: error.message }
}
