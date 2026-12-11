// 주문서 입력 규칙 (F-ORD-02). 배송지 규칙은 서버(AddressService)와 같다
const PHONE = /^0\d{1,2}-?\d{3,4}-?\d{4}$/

export function validateCheckout({ mode, selected, direct, requestChoice, requestText, payment }) {
  const e = {}
  if (mode === 'saved' && !selected) e.saved = '배송지를 골라 주세요.'
  if (mode === 'direct') {
    if (!direct.recipient.trim()) e.recipient = '받는 분을 입력해 주세요.'
    if (!direct.phone.trim()) e.phone = '연락처를 입력해 주세요.'
    else if (!PHONE.test(direct.phone.trim())) e.phone = '연락처 형식을 확인해 주세요. 예) 010-1234-5678'
    if (!/^\d{5}$/.test(direct.postalCode.trim())) e.postalCode = '우편번호 5자리를 입력해 주세요.'
    if (!direct.address.trim()) e.address = '주소를 입력해 주세요.'
  }
  if (requestChoice === 'CUSTOM' && !requestText.trim()) e.request = '요청사항을 입력하거나 다른 항목을 골라 주세요.'
  if (!payment) e.payment = '결제 수단을 골라 주세요.'
  return e
}

// 서버가 알려 준 입력 오류의 이름 → 화면의 입력칸 이름
const fieldNames = {
  recipientName: 'recipient', recipientPhone: 'phone', postalCode: 'postalCode', address: 'address',
  detailAddress: 'detailAddress', deliveryRequest: 'request', paymentMethod: 'payment',
}

/** 결제 실패를 { errors: 입력칸별 문구, failure: 화면 위쪽 문구 }로 바꾼다 */
export function checkoutFailure(error, lines) {
  if (error.status === 0 || error.status >= 500) {
    return { errors: {}, failure: '결제 결과를 확인하지 못했어요. 다시 눌러도 주문은 한 번만 만들어져요.' }
  }
  const errors = {}
  const others = []
  for (const { field, message } of error.errors ?? []) {
    const line = lines[/^items\[(\d+)\]/.exec(field)?.[1]]
    if (fieldNames[field]) errors[fieldNames[field]] = message
    else others.push(line && !message.includes(line.product.name) ? `‘${line.product.name}’ ${message}` : message)
  }
  const failure = others.join(' ') || (Object.keys(errors).length ? '입력한 내용을 확인해 주세요.' : error.message)
  return { errors, failure }
}
