import { addressFieldNames, validateAddress } from './addressRules.js'

// 주문서 입력 규칙 (F-ORD-02)

export function validateCheckout({ mode, selected, direct, requestChoice, requestText, payment }) {
  const e = {}
  if (mode === 'saved' && !selected) e.saved = '배송지를 골라 주세요.'
  if (mode === 'direct') Object.assign(e, validateAddress(direct))
  if (requestChoice === 'CUSTOM' && !requestText.trim()) e.request = '요청사항을 입력하거나 다른 항목을 골라 주세요.'
  if (!payment) e.payment = '결제 수단을 골라 주세요.'
  return e
}

// 서버가 알려 준 입력 오류의 이름 → 화면의 입력칸 이름
const fieldNames = { ...addressFieldNames, deliveryRequest: 'request', paymentMethod: 'payment' }

/** 결제 실패를 { errors: 입력칸별 문구, failure: 화면 위쪽 문구 }로 바꾼다 */
export function checkoutFailure(error, lines) {
  if (error.status === 0 || error.status >= 500) {
    return { errors: {}, failure: '결제 결과를 확인하지 못했어요. 다시 눌러도 주문은 한 번만 만들어져요.' }
  }
  if (error.code === 'PRICE_CHANGED') {
    return { errors: {}, failure: `${error.errors?.[0]?.message ?? '상품 가격이 바뀌었습니다.'} 금액을 확인하고 다시 결제해 주세요.` }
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
