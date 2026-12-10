import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from './AuthContext.jsx'
import { Empty, LinkButton, Page } from '../components/ui.jsx'

/** 회원 전용 화면. 비회원은 A-01 소셜 로그인으로 보내고, 로그인 후 원래 화면으로 돌아온다. */
export function RequireMember() {
  const { isMember, status } = useAuth()
  const location = useLocation()
  if (status === 'loading') return null
  if (!isMember) {
    const from = location.pathname + location.search
    return <Navigate to="/login" replace state={{ from, fromState: location.state }} />
  }
  return <Outlet />
}

/** 관리자 전용 화면 (F-ADM-01). 서버도 403으로 막는다. */
export function RequireAdmin() {
  const { isAdmin, status } = useAuth()
  if (status === 'loading') return null
  if (!isAdmin) {
    return (
      <Page>
        <Empty title="관리자 권한이 필요합니다" desc="관리자 계정으로 로그인해 주세요.">
          <LinkButton to="/">메인으로</LinkButton>
        </Empty>
      </Page>
    )
  }
  return <Outlet />
}
