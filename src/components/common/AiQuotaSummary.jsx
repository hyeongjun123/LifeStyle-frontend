import { useAiRemaining } from '../../hooks/useAiRemaining.js'
import { AI_DAILY_LIMIT } from '../../data/sampleAi.js'
import { FITTING_DAILY_LIMIT } from '../../data/sampleFitting.js'

// 계정 메뉴·마이페이지의 AI 횟수 한 줄. 남은 횟수를 모르면(실제 회원) 하루 한도만 보여 준다
export function AiQuotaSummary() {
  const remaining = useAiRemaining()
  return remaining
    ? <>오늘 남은 AI 검색 <b>{remaining.search}회</b> · 가상 피팅 <b>{remaining.fitting}회</b></>
    : <>하루 AI 검색 <b>{AI_DAILY_LIMIT}회</b> · 가상 피팅 <b>{FITTING_DAILY_LIMIT}회</b>까지</>
}
