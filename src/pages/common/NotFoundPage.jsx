import { LinkButton } from '../../components/common/Button.jsx'
import { Empty } from '../../components/common/Empty.jsx'
import { Page } from '../../components/common/Page.jsx'
import { usePageTitle } from '../../hooks/usePageTitle.js'

export default function NotFoundPage() {
  usePageTitle('페이지를 찾을 수 없습니다')
  return (
    <Page>
      <Empty title="페이지를 찾을 수 없습니다" desc="주소를 확인하거나 처음으로 돌아가세요.">
        <LinkButton to="/">메인으로</LinkButton>
      </Empty>
    </Page>
  )
}
