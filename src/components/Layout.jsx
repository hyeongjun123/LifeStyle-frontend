import { useState } from 'react'
import { Link, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'

function Header() {
  const { isMember, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')

  // 일반 키워드 검색(S-02). AI 검색은 메인 화면의 AI 검색창에서 한다.
  const search = (e) => {
    e.preventDefault()
    const q = keyword.trim()
    navigate(q ? `/list/all?keyword=${encodeURIComponent(q)}` : '/list/all')
  }

  return (
    <header className="header">
      <div className="wrap bar">
        <nav className="main-nav" aria-label="주요 메뉴">
          <Link to="/list/clothes">의류</Link>
          <Link to="/list/furniture">가구</Link>
          <Link to="/fitting">가상 체험</Link>
        </nav>
        <Link className="brand" to="/">FORM &amp; ROOM</Link>
        <div className="header-tools">
          <form className="quick" onSubmit={search} role="search">
            <label className="sr" htmlFor="quick-q">상품 검색</label>
            <input id="quick-q" value={keyword} onChange={(e) => setKeyword(e.target.value)} placeholder="상품명으로 검색" />
            <button type="submit">검색</button>
          </form>
          <div className="account">
            {isAdmin && <Link to="/admin/products">관리자</Link>}
            <Link to="/my">마이페이지</Link>
            <Link to="/wishlist">찜</Link>
            <Link to="/cart">장바구니</Link>
            {isMember
              ? <button className="link" onClick={logout}>로그아웃</button>
              : <Link className="login-link" to="/login">로그인</Link>}
          </div>
        </div>
      </div>
    </header>
  )
}

function Footer() {
  return (
    <footer className="footer">
      <div className="wrap">
        <div className="footer-top">
          <Link className="brand" to="/">FORM &amp; ROOM</Link>
          <nav aria-label="쇼핑 안내">
            <Link to="/list/clothes">의류</Link>
            <Link to="/list/furniture">가구</Link>
            <Link to="/ai">AI 상품 검색</Link>
            <Link to="/orders">주문 내역</Link>
          </nav>
        </div>
        <div className="footer-info">
          <p>이용약관 · <span className="policy">개인정보처리방침</span> · 고객센터 0000-0000 (평일 10:00–17:00)</p>
          <p>상호 (주)폼앤룸 · 대표 ○○○ · 사업자등록번호 000-00-00000 · 통신판매업 신고 제0000-서울○○-0000호 · 주소 ○○시 ○○구 ○○로 00</p>
          <p className="copyright">© FORM &amp; ROOM. 학습용 프로젝트이며 결제와 배송은 모의로 처리됩니다. 위 사업자 정보는 자리 표시입니다.</p>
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
