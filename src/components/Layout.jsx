import { useEffect, useRef, useState } from 'react'
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { BagIcon, CloseIcon, HeartIcon, SearchIcon, UserIcon } from './Icons.jsx'

// 계정 메뉴: 사람 아이콘을 누르면 열린다. 바깥을 누르거나 Esc를 누르면 닫힌다.
// 비회원은 로그인·회원가입, 회원은 마이페이지·로그아웃(관리자는 관리자 메뉴 추가).
// 회원가입도 소셜 로그인으로 시작한다. 처음 로그인한 회원은 추가 정보 입력(/signup)으로 이동한다.
function AccountMenu({ isMember, isAdmin, logout }) {
  const location = useLocation()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  const done = () => setOpen(false)
  return (
    <div className="account-menu" ref={ref} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}>
      <button type="button" className="icon-button" aria-label={isMember ? '내 계정 메뉴' : '로그인·회원가입 메뉴'} aria-expanded={open}
        aria-controls="account-menu-list" onClick={() => setOpen((v) => !v)}>
        <UserIcon />
      </button>
      {open && (
        <ul id="account-menu-list" className="account-menu-list">
          {isMember ? (
            <>
              <li><Link to="/my" onClick={done}>마이페이지</Link></li>
              {isAdmin && <li><Link to="/admin/products" onClick={done}>관리자</Link></li>}
              <li><button type="button" onClick={() => { done(); logout() }}>로그아웃</button></li>
            </>
          ) : (
            <>
              <li><Link to="/login" state={{ from: location.pathname + location.search }} onClick={done}>로그인</Link></li>
              <li><Link to="/login" state={{ from: location.pathname + location.search, signup: true }} onClick={done}>회원가입</Link></li>
            </>
          )}
        </ul>
      )}
    </div>
  )
}

function Header() {
  const { isMember, isAdmin, logout } = useAuth()
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)

  // 일반 키워드 검색(S-02). AI 검색은 메인 화면의 AI 검색창에서 한다.
  const search = (e) => {
    e.preventDefault()
    const q = keyword.trim()
    setSearchOpen(false)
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
          <button type="button" className="icon-button" aria-label={searchOpen ? '검색 닫기' : '상품 검색'}
            aria-expanded={searchOpen} aria-controls="header-search" onClick={() => setSearchOpen((v) => !v)}>
            {searchOpen ? <CloseIcon /> : <SearchIcon />}
          </button>
          <Link className="icon-button" to="/wishlist" aria-label="찜 목록"><HeartIcon /></Link>
          <Link className="icon-button" to="/cart" aria-label="장바구니"><BagIcon /></Link>
          <AccountMenu isMember={isMember} isAdmin={isAdmin} logout={logout} />
        </div>
      </div>
      {searchOpen && (
        <div id="header-search" className="header-search" onKeyDown={(e) => { if (e.key === 'Escape') setSearchOpen(false) }}>
          <form className="wrap" onSubmit={search} role="search">
            <label className="sr" htmlFor="quick-q">상품 검색</label>
            <SearchIcon size={20} />
            <input id="quick-q" value={keyword} onChange={(e) => setKeyword(e.target.value)}
              placeholder="상품명으로 검색" autoFocus />
            <button type="submit">검색</button>
          </form>
        </div>
      )}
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
