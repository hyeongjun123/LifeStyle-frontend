import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'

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
