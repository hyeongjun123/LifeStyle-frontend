import { Outlet } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { LinkButton } from '../components/common/Button.jsx'
import { Empty } from '../components/common/Empty.jsx'
import { Page } from '../components/common/Page.jsx'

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
