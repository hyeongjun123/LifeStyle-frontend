export const MAX_STOCK = 1000000 // 서버와 같은 한도 (0을 하나 더 치는 실수 방지)

/** 재고 칸 검사. 문제가 없으면 null */
export function stockError(text) {
  if (!/^\d+$/.test(text.trim())) return '0 이상의 정수로 입력해 주세요.'
  if (Number(text) > MAX_STOCK) return `${MAX_STOCK.toLocaleString('ko-KR')}개까지 입력할 수 있어요.`
  return null
}
