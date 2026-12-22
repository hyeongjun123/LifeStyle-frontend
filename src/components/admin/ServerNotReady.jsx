import { useCart } from '../../cart/cartStore.js'

// 서버 API가 아직 없는 관리자 화면. 실제 로그인이면 안내를 띄우고 화면 안의 입력·버튼을 모두 막는다(fieldset disabled).
// 화면 모양은 예시 데이터로 그대로 보여 준다. 개발용 샘플 로그인이면 지금처럼 샘플로 동작한다.
// apis: 기다리는 API 목록(안내에 보여 줌)
export function ServerNotReady({ apis, children }) {
  const ready = useCart().source === 'sample'
  if (ready) return children
  return (
    <>
      <div className="notice warn admin-not-ready" role="note">
        <strong>서버 기능 준비 중이에요.</strong> 아래는 예시 데이터로 보여 주는 화면이라 실행·저장할 수 없어요.
        <span className="muted"> 필요한 API: {apis.join(' · ')}</span>
      </div>
      <fieldset className="admin-not-ready-body" disabled aria-label="예시 화면 (사용할 수 없음)">{children}</fieldset>
    </>
  )
}
