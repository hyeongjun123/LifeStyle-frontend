import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { oauthUrl } from '../../api/authApi.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import { Button } from '../../components/common/Button.jsx'
import { Page } from '../../components/common/Page.jsx'
import { PageHeader } from '../../components/common/PageHeader.jsx'

// A-01 소셜 로그인 (F-MEM-01). 자체 비밀번호는 받지 않는다.
export default function LoginPage() {
  const { state, search } = useLocation()
  const { isMember, rememberReturn, peekReturn, devLogin, status, sessionExpired } = useAuth()
  const [remembered] = useState(peekReturn) // 로그인에 실패해 돌아왔을 때, 처음에 적어 둔 화면
  const params = new URLSearchParams(search)
  const suspended = params.get('reason')
  const failed = params.has('error') // 소셜 로그인에 실패하면 서버가 /login?error로 보낸다
  const keepReturn = () => {
    if (failed && !state?.from) return // 다시 시도할 때는 처음에 적어 둔 화면을 그대로 쓴다
    rememberReturn(state?.from || '/', state?.fromState)
  }

  const handleLogin = (provider) => {
    keepReturn()
    window.location.href = oauthUrl(provider)
  }

  // 이미 로그인했으면 보던 화면이나 메인으로 보낸다
  if (isMember) {
    const back = failed && !state?.from && remembered ? remembered : { path: state?.from || '/', state: state?.fromState }
    return <Navigate to={back.path} replace state={back.state} />
  }

  return (
    <Page>
      <section className="narrow">
        {/* 회원가입도 같은 소셜 로그인으로 시작한다. 처음 로그인하면 추가 정보 입력(A-02)으로 이동한다. */}
        {state?.signup
          ? <PageHeader title="회원가입" desc="카카오 또는 구글 계정으로 가입합니다. 가입 후 추가 정보를 입력합니다." crumb="회원" />
          : <PageHeader title="소셜 로그인" desc="카카오 또는 구글 계정으로 로그인합니다. 처음이면 추가 정보를 입력합니다." crumb="회원" />}
        {sessionExpired && <div className="notice warn" role="alert">로그인이 만료됐어요. 다시 로그인하면 보던 화면으로 돌아가요.</div>}
        {suspended && <div className="notice warn">이용이 정지된 계정입니다. 사유: {suspended}</div>}
        {failed && !suspended && <div className="notice warn" role="alert">로그인하지 못했어요. 다시 시도해 주세요. 계속 안 되면 이용이 정지되거나 탈퇴한 계정일 수 있어요.</div>}
        <div className="panel stack">
          <Button onClick={() => handleLogin('kakao')}>카카오로 계속하기</Button>
          <Button variant="secondary" onClick={() => handleLogin('google')}>구글로 계속하기</Button>
        </div>
        {devLogin && (
          <div className="notice">
            <p>개발용 · {status === 'offline' ? '백엔드에 연결되지 않았습니다. ' : ''}서버 없이 화면을 확인할 때만 보입니다.</p>
            <div className="actions">
              <Button variant="subtle" onClick={() => { devLogin('USER'); keepReturn() }}>샘플 회원으로 로그인</Button>
              <Button variant="subtle" onClick={() => { devLogin('ADMIN'); keepReturn() }}>샘플 관리자로 로그인</Button>
              <Link className="link" to="/signup" onClick={() => keepReturn()}>처음 가입하는 회원으로 보기(추가 정보 입력)</Link>
            </div>
          </div>
        )}
      </section>
    </Page>
  )
}
