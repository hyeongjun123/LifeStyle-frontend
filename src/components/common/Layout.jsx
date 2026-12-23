import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { fetchOrderCounts } from '../../api/orderApi.js'
import { useAuth } from '../../auth/AuthContext.jsx'
import { openCart, useCart } from '../../cart/cartStore.js'
import { useScrollPosition } from '../../hooks/useScrollPosition.js'
import { ErrorBoundary } from './ErrorBoundary.jsx'
import { LogoutDialog } from './LogoutDialog.jsx'
import { WishNotice } from './WishNotice.jsx'
import { BagIcon, CloseIcon, HeartIcon, SearchIcon, UserIcon } from './Icons.jsx'
import { AiQuotaSummary } from './AiQuotaSummary.jsx'
import { totalQuantity } from '../../data/sampleCart.js'
import { activeOrderStatuses, sampleOrderCounts } from '../../data/sampleMyPage.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { openWish, useWishState } from '../../wish/wishStore.js'

// 진행 중인 주문 수. 메뉴를 열 때만 나와서 그때 불러온다
function ActiveOrderCount() {
  const { data } = useMemberRequest({}, fetchOrderCounts, sampleOrderCounts)
  const count = data ? activeOrderStatuses.reduce((sum, status) => sum + data[status], 0) : 0
  return count > 0 && <span className="count"><span className="sr">진행 중 </span>{count}<span className="sr">건</span></span>
}

// 계정 메뉴: 사람 아이콘을 누르면 열린다. 바깥을 누르거나 Esc를 누르면 닫힌다.
// 비회원은 안내 + 로그인/회원가입 버튼 하나(소셜 로그인이라 가입도 같은 버튼으로 시작), 회원은 이름·AI 남은 횟수·주문·찜·로그아웃. 관리자 페이지 버튼은 헤더에 따로 둔다.
// 회원가입도 소셜 로그인으로 시작한다. 처음 로그인한 회원은 추가 정보 입력(/signup)으로 이동한다.
function AccountMenu({ me, isMember }) {
  const location = useLocation()
  const wish = useWishState()
  const [open, setOpen] = useState(false)
  const [leaving, setLeaving] = useState(false) // 로그아웃 확인 창
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const close = (e) => { if (!ref.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', close)
    return () => document.removeEventListener('pointerdown', close)
  }, [open])

  const handleClose = () => setOpen(false)
  const from = location.pathname + location.search
  return (
    <div className="account-menu" ref={ref} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false) }}>
      <button type="button" className="icon-button" aria-label={isMember ? '내 계정 메뉴' : '로그인·회원가입 메뉴'}
        aria-expanded={open} aria-controls="account-menu-panel" onClick={() => setOpen((v) => !v)}>
        <UserIcon />
      </button>
      {open && (
        <div id="account-menu-panel" className="account-panel">
          {isMember ? (
            <>
              <div className="account-panel-head">
                <strong>{me.nickname || '회원'} 님</strong>
                <span><AiQuotaSummary /></span>
              </div>
              <ul>
                <li><Link to="/my" onClick={handleClose}>마이페이지</Link></li>
                <li><Link to="/orders" onClick={handleClose}>주문·배송 조회
                  <ActiveOrderCount /></Link></li>
                <li><Link to="/wishlist" onClick={handleClose}>찜 목록
                  {wish.status === 'ready' && <span className="count muted-count"><span className="sr">, </span>{wish.ids.size}<span className="sr">개</span></span>}</Link></li>
              </ul>
              <ul>
                <li><button type="button" onClick={() => { handleClose(); setLeaving(true) }}>로그아웃</button></li>
              </ul>
            </>
          ) : (
            <>
              <p className="account-panel-head">로그인하고 AI 검색과<br />가상 피팅을 이용해 보세요</p>
              <div className="account-panel-actions">
                <Link className="btn" to="/login" state={{ from }} onClick={handleClose}>로그인/회원가입</Link>
              </div>
            </>
          )}
        </div>
      )}
      {leaving && <LogoutDialog onClose={() => setLeaving(false)} />}
    </div>
  )
}

function Header() {
  const { me, isMember, isAdmin } = useAuth()
  const navigate = useNavigate()
  const [keyword, setKeyword] = useState('')
  const cartCount = totalQuantity(useCart().items) // 장바구니 배지: 담긴 상품의 총수량
  const [searchOpen, setSearchOpen] = useState(false)
  // 다른 화면으로 옮기면 검색창을 닫는다. 목록의 필터·정렬처럼 같은 화면에서 주소 뒤쪽만 바뀔 때는 그대로 둔다
  const { pathname } = useLocation()
  const [searchPath, setSearchPath] = useState(pathname)
  if (searchPath !== pathname) {
    setSearchPath(pathname)
    setSearchOpen(false)
  }

  // 일반 키워드 검색(S-02). AI 검색은 메인 화면의 AI 검색창에서 한다.
  const handleSearch = (e) => {
    e.preventDefault()
    const q = keyword.trim()
    setSearchOpen(false)
    navigate(q ? `/list/all?keyword=${encodeURIComponent(q)}` : '/list/all')
  }

  return (
    <header className="header">
      <div className="wrap bar">
        {/* NavLink는 지금 화면의 메뉴에 aria-current="page"를 붙인다 (화면 낭독기가 "현재 페이지"로 읽는다).
            가구 배치는 추가 기능이라 빠지면 그 줄만 지운다 */}
        <nav className="main-nav" aria-label="주요 메뉴">
          <NavLink to="/list/clothes">의류</NavLink>
          <NavLink to="/list/furniture">가구</NavLink>
          <NavLink to="/fitting">가상 피팅</NavLink>
          <NavLink to="/placement">가구 배치</NavLink>
        </nav>
        <Link className="brand" to="/">FORM &amp; ROOM</Link>
        <div className="header-tools">
          {/* 관리자 계정에만 보인다 */}
          {isAdmin && <Link className="admin-link" to="/admin/dashboard">관리자 페이지</Link>}
          <button type="button" className="icon-button" aria-label={searchOpen ? '검색 닫기' : '상품 검색'}
            aria-expanded={searchOpen} aria-controls="header-search" onClick={() => setSearchOpen((v) => !v)}>
            {searchOpen ? <CloseIcon /> : <SearchIcon />}
          </button>
          <Link className="icon-button" to="/wishlist" aria-label="찜 목록"><HeartIcon /></Link>
          <Link className="icon-button cart-button" to="/cart"
            aria-label={isMember && cartCount > 0 ? `장바구니, ${cartCount}개 담김` : '장바구니'}>
            <BagIcon />
            {isMember && cartCount > 0 && <span className="cart-badge" aria-hidden="true">{cartCount > 99 ? '99+' : cartCount}</span>}
          </Link>
          <AccountMenu me={me} isMember={isMember} />
        </div>
      </div>
      {searchOpen && (
        <div id="header-search" className="header-search" onKeyDown={(e) => { if (e.key === 'Escape') setSearchOpen(false) }}>
          <form className="wrap" onSubmit={handleSearch} role="search">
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
          <p><Link to="/terms">이용약관</Link> · <Link className="policy" to="/privacy">개인정보처리방침</Link> · 고객센터 0000-0000 (평일 10:00–17:00)</p>
          <p>상호 (주)폼앤룸 · 대표 ○○○ · 사업자등록번호 000-00-00000 · 통신판매업 신고 제0000-서울○○-0000호 · 주소 ○○시 ○○구 ○○로 00</p>
          <p className="copyright">© FORM &amp; ROOM. 학습용 프로젝트이며 결제와 배송은 모의로 처리됩니다. 위 사업자 정보는 자리 표시입니다.</p>
        </div>
      </div>
    </footer>
  )
}

export function Layout() {
  const { key } = useLocation()
  const { loggedIn, memberId } = useAuth().me
  useScrollPosition()
  useEffect(() => { openCart({ loggedIn, memberId }); openWish({ loggedIn, memberId }) }, [loggedIn, memberId])
  return (
    <>
      <Header />
      <main id="app" className="shell"><ErrorBoundary resetKey={key}><Outlet /></ErrorBoundary></main>
      <Footer />
      <WishNotice />
    </>
  )
}
