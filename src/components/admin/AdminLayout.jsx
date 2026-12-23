import { NavLink, Outlet } from 'react-router-dom'

// 관리자 영역 공통 틀: 왼쪽 메뉴 + 오른쪽 내용 (마이페이지와 같은 모양). 맨 위 통계 대시보드가 관리자 첫 화면이다
const groups = [
  { title: '통계', links: [{ to: '/admin/dashboard', label: '통계 대시보드 (추가)' }] },
  { title: '상품', links: [{ to: '/admin/products', label: '상품 관리' }, { to: '/admin/tags', label: '태그 관리' }] },
  { title: '회원·주문', links: [{ to: '/admin/members', label: '회원 관리' }, { to: '/admin/orders', label: '주문 관리' }] },
  { title: 'AI', links: [{ to: '/admin/ai-data', label: 'AI 데이터 관리' }, { to: '/admin/ai-policy', label: 'AI 운영 설정' }] },
]

export function AdminLayout() {
  return (
    <div className="my-layout admin-layout">
      <aside className="my-nav">
        <p className="my-nav-title admin-nav-title">관리자</p>
        <nav aria-label="관리자 메뉴">
          {groups.map((g) => (
            <div key={g.title} className="my-nav-group">
              <p>{g.title}</p>
              <ul>{g.links.map((l) => <li key={l.to}><NavLink to={l.to}>{l.label}</NavLink></li>)}</ul>
            </div>
          ))}
        </nav>
      </aside>
      <div className="my-content"><Outlet /></div>
    </div>
  )
}
