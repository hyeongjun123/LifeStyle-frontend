import { Page } from '../../components/common/Page.jsx'
import { PageHeader } from '../../components/common/PageHeader.jsx'

// 아직 만들지 않은 화면. 화면 순서도의 화면 ID와 기능명세서의 기능 ID를 함께 표시한다.
export default function PlaceholderPage({ screen, title, features = [] }) {
  return (
    <Page>
      <PageHeader title={title} desc={`${screen} · 준비 중인 화면`} />
      {features.length > 0 && (
        <div className="panel">
          <h2>이 화면의 기능</h2>
          <div className="tags">{features.map((f) => <span key={f} className="tag">{f}</span>)}</div>
        </div>
      )}
    </Page>
  )
}
