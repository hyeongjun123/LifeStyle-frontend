// 가구 배치 이용 순서. step은 지금 단계(1~3). 3D 배치는 서버 API가 나오면 연다
const steps = ['가구 고르기', '방 사진·크기 넣기', '3D로 배치해 보기']

export function PlacementFlow({ step }) {
  return (
    <ol className="fit-flow" aria-label="이용 순서">
      {steps.map((s, i) => (
        <li key={s} className={i + 1 === step ? 'is-now' : i + 1 < step ? 'is-done' : undefined} aria-current={i + 1 === step ? 'step' : undefined}>
          <span>{i + 1}</span>{s}{i === 2 && <small className="pl-soon">준비 중</small>}
        </li>
      ))}
    </ol>
  )
}
