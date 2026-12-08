import { useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'

function Header() {
  const { isMember, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')

  const search = (e) => {
    e.preventDefault()
    const q = keyword.trim()
    navigate(q ? `/list/all?keyword=${encodeURIComponent(q)}` : '/list/all')
  }

  return (
    <header className="header">
      <div className="shell bar">
        <Link className="brand" to="/">FORM &amp; ROOM</Link>
        <div className="header-tools">
          <form className="quick" onSubmit={search} role="search">
            <label className="sr" htmlFor="quick-q">상품 검색</label>
            <input id="quick-q" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="상품 검색" />
            <button aria-label="검색">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7">
                <circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" />
              </svg>
            </button>
          </form>
          <div className="account">
            {isAdmin && <Link to="/admin/products">관리자</Link>}
            <Link to="/my">마이페이지</Link>
            <Link to="/wishlist">찜</Link>
            <Link to="/cart">장바구니</Link>
            {isMember
              ? <button className="link" onClick={logout}>로그아웃</button>
              : <Link to="/login">로그인</Link>}
          </div>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="shell foot">
        <Link className="brand" to="/">FORM &amp; ROOM</Link>
        <p>결제와 배송은 모의로 처리됩니다.</p>
      </div>
      <div className="shell editorial-footer">
        <div className="footer-intro">
          <Link className="brand" to="/">FORM &amp; ROOM</Link>
          <p>남성 의류와 가구를 한곳에서.</p>
        </div>
        <nav aria-label="쇼핑 안내">
          <h2>쇼핑</h2>
          <Link to="/list/clothes">의류</Link><Link to="/list/furniture">가구</Link><Link to="/ai">AI 상품 검색</Link>
        </nav>
        <nav aria-label="회원 서비스">
          <h2>회원 서비스</h2>
          <Link to="/my">마이페이지</Link><Link to="/wishlist">찜 목록</Link><Link to="/orders">주문 내역</Link>
        </nav>
        <div className="footer-info">
          <h2>서비스 안내</h2>
          <p>결제와 배송은 시연용으로 처리됩니다.</p>
        </div>
      </div>
    </footer>
  )
}

export default function Layout() {
  return (
    <>
      <Header />
      <main id="app" className="shell"><Outlet /></main>
      <Footer />
    </>
  )
}
