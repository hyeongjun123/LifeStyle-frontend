import { useCart } from '../cart/cartStore.js'
import { sampleAccountSummary } from '../data/sampleAccount.js'

/**
 * 오늘 남은 AI 이용 횟수 { search, fitting } (F-COM-04).
 * 서버에 남은 횟수 API가 아직 없어서 실제 회원은 null이다. 이때 화면은 하루 한도만 안내한다.
 * 개발용 샘플 로그인일 때만 샘플 숫자를 쓴다.
 */
export function useAiRemaining() {
  const sample = useCart().source === 'sample'
  return sample ? { search: sampleAccountSummary.aiRemaining, fitting: sampleAccountSummary.fittingRemaining } : null
}
