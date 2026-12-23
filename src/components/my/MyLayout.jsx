import { useEffect, useRef, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import { LogoutDialog } from '../common/LogoutDialog.jsx'

// 마이페이지 영역 공통 틀: 왼쪽 탭 메뉴 + 오른쪽 내용.
// 주문 내역·찜·회원 정보 수정·배송지 화면도 이 틀 안에서 열려 메뉴가 유지된다.
const groups = [
  { title: '쇼핑', links: [
    { to: '/orders', label: '주문·배송 조회' },
    { to: '/wishlist', label: '찜 목록' },
  ] },
  { title: '내 정보', links: [
    { to: '/my/edit', label: '회원 정보 수정' },
    { to: '/my/addresses', label: '배송지 관리' },
  ] },
]

export function MyLayout() {
  const [leaving, setLeaving] = useState(false) // 로그아웃 확인 창
  const { pathname } = useLocation()
  const navRef = useRef(null)
  // 좁은 화면의 가로 탭에서 지금 메뉴가 화면 밖에 있으면 보이게 옮긴다.
  useEffect(() => {
    const nav = navRef.current
    const active = nav?.querySelector('a.active')
    if (nav && active && nav.scrollWidth > nav.clientWidth) {
      nav.scrollLeft = active.offsetLeft - nav.offsetLeft - 16
    }
  }, [pathname])
  return (
    <div className="my-layout">
      <aside className="my-nav" ref={navRef}>
        <NavLink to="/my" end className="my-nav-title">마이페이지</NavLink>
        <nav aria-label="마이페이지 메뉴">
          {groups.map((g) => (
            <div key={g.title} className="my-nav-group">
              <p>{g.title}</p>
              <ul>
                {g.links.map((l) => (
                  <li key={l.to}><NavLink to={l.to}>{l.label}</NavLink></li>
                ))}
              </ul>
            </div>
          ))}
        </nav>
        <button type="button" className="my-nav-logout" onClick={() => setLeaving(true)}>로그아웃</button>
      </aside>
      {leaving && <LogoutDialog onClose={() => setLeaving(false)} />}
      <div className="my-content"><Outlet /></div>
    </div>
  )
}
