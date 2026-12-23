import { FITTING_DAILY_LIMIT } from '../../data/sampleFitting.js'

// 가상 피팅 횟수 안내. quota는 useAiQuota()의 fitting. 아직 모르면(없음) 하루 한도만 보여 준다
export function FittingQuota({ quota }) {
  return (
    <p className="fit-quota">
      {quota
        ? <>오늘 남은 가상 피팅 <strong>{quota.remaining}</strong>/{quota.limit}회</>
        : <>가상 피팅은 하루 <strong>{FITTING_DAILY_LIMIT}</strong>회까지</>}
    </p>
  )
}
