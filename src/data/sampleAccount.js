// 헤더 계정 메뉴·장바구니 배지에 쓰는 샘플 값.
// API가 붙으면 바꿀 곳: 남은 AI 이용 횟수(F-COM-04), 진행 중인 주문 수(F-MYP-03),
// 찜 개수(F-WIS-02). 장바구니 개수는 sampleCart.js에서 계산한다.
export const sampleAccountSummary = {
  aiRemaining: 7,
  fittingRemaining: 3, // 가상 피팅 하루 5회 중 남은 횟수 (F-COM-04)
  activeOrders: 2,
  wishCount: 12,
}
