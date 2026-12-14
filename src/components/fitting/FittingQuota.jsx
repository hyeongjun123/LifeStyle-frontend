import { FITTING_DAILY_LIMIT } from '../../data/sampleFitting.js'

// 가상 피팅 횟수 안내. 서버가 남은 횟수를 알려 주지 않으면(null) 하루 한도만 보여 준다
export function FittingQuota({ remaining }) {
  return (
    <p className="fit-quota">
      {remaining === null
        ? <>가상 피팅은 하루 <strong>{FITTING_DAILY_LIMIT}</strong>회까지</>
        : <>오늘 남은 가상 피팅 <strong>{remaining}</strong>/{FITTING_DAILY_LIMIT}회</>}
    </p>
  )
}
