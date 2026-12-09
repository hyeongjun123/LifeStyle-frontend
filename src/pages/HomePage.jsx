import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { LinkButton } from '../components/ui.jsx'
import { findSample } from '../data/sampleProducts.js'
import imgHero from '../assets/images/editorial-interior.jpg'
import imgMenswear from '../assets/images/editorial-menswear.jpg'
import imgFurniture from '../assets/images/furniture-collection.jpg'
import imgFitting from '../assets/images/theme-e-fitting.jpg'
import imgPlacement from '../assets/images/theme-e-placement.jpg'

// S-01 메인 (F-PRD-01). 디자인 시안 B-1 웜 아이보리.
// 신상품·인기 상품은 API(/api/main) 연결 전까지 샘플 데이터.
const newArrivalIds = ['chair', 'jacket', 'table', 'knit']
const popularIds = ['shirt', 'shelf', 'denim', 'lounge']

const collections = [
  { to: '/list/clothes', image: imgMenswear, alt: '벽돌 건물 앞에 선 올리브 재킷 차림의 남성', title: '의류 컬렉션', desc: '셔츠 · 니트 · 아우터 · 팬츠, 실측 사이즈로' },
  { to: '/list/furniture', image: imgFurniture, alt: '햇살 드는 거실에 놓인 캔버스 라운지 체어', title: '가구 컬렉션', desc: '소파 · 테이블 · 수납장 · 의자, 치수(mm)로' },
]

// 가구 배치는 추가 기능이라 빠질 수 있다. 빠지면 이 배열에서 placement만 지우면 된다.
const tryouts = [
  { key: 'fitting', label: '가상 피팅', to: '/fitting', image: imgFitting, alt: '같은 인물이 재킷을 입기 전과 입은 후를 비교한 예시' },
  { key: 'placement', label: '가구 배치', to: '/placement', image: imgPlacement, alt: '같은 공간에 라운지 체어를 배치하기 전과 후를 비교한 예시' },
]

function ProductSection({ id, eyebrow, title, moreTo, moreLabel, ids, wished, isMember, onToggleWish }) {
  return (
    <section aria-labelledby={id}>
      <div className="section-head">
        <div>
          <p className="eyebrow">{eyebrow}</p>
          <h2 id={id} className="section-title">{title}</h2>
        </div>
        <Link className="more" to={moreTo}>{moreLabel} →</Link>
      </div>
      <div className="product-grid">
        {ids.map(findSample).filter((p) => p && !p.hidden).map((p) => (
          <ProductCard key={p.id} product={p} wished={isMember && wished.has(p.id)} onToggleWish={onToggleWish} />
        ))}
      </div>
    </section>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const location = useLocation()
  const { isMember } = useAuth()
  const [query, setQuery] = useState('')
  // 찜 API(F-WIS-01·03) 연결 전까지 화면 안에서만 표시를 바꾼다.
  const [wished, setWished] = useState(() => new Set(['table', 'shirt']))

  // AI 검색은 활성 회원 전용. 비회원은 로그인 후 같은 검색으로 돌아온다.
  const submitAi = (e) => {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    const target = `/ai?q=${encodeURIComponent(q)}`
    if (isMember) navigate(target)
    else navigate('/login', { state: { from: target } })
  }

  const toggleWish = (product) => {
    if (!isMember) {
      navigate('/login', { state: { from: location.pathname } })
      return
    }
    setWished((prev) => {
      const next = new Set(prev)
      if (next.has(product.id)) next.delete(product.id)
      else next.add(product.id)
      return next
    })
  }

  return (
    <div className="home">
      <section className="home-hero" aria-labelledby="home-title">
        <img src={imgHero} alt="오후 햇살이 드는 거실의 가죽 라운지 체어" fetchPriority="high" />
        <div className="wrap hero-inner">
          <p className="eyebrow">The Showroom</p>
          <h1 id="home-title">당신의 하루를 채우는<br />옷과 공간</h1>
          <div className="ai-box">
            <form className="ai-form" onSubmit={submitAi}>
              <label className="sr" htmlFor="home-query">AI 검색어</label>
              <input id="home-query" value={query} onChange={(e) => setQuery(e.target.value)}
                placeholder="AI에게 말해 보세요 — 따뜻한 우드 톤 거실에 어울리는 니트"
                aria-describedby={isMember ? undefined : 'ai-note'} required maxLength={300} />
              <button type="submit">AI 검색</button>
            </form>
            {!isMember && (
              <p id="ai-note" className="ai-note">
                AI 검색은 회원 전용이에요. <Link to="/login" state={{ from: '/' }}>로그인하고 이용하기</Link>
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="wrap home-collections" aria-labelledby="collections-title">
        <header>
          <p className="eyebrow">Look &amp; Room</p>
          <h2 id="collections-title" className="section-title">한 벌의 옷, 한 칸의 방</h2>
        </header>
        <div className="collection-grid">
          {collections.map((c) => (
            <Link key={c.to} className="collection-card" to={c.to}>
              <img src={c.image} alt={c.alt} />
              <div><strong>{c.title}</strong><span>{c.desc}</span></div>
            </Link>
          ))}
        </div>
      </section>

      <div className="home-products">
        <div className="wrap">
          <ProductSection id="new-title" eyebrow="New Arrivals" title="새로 들어온 상품"
            moreTo="/list/all?sort=latest" moreLabel="신상품 전체 보기" ids={newArrivalIds}
            wished={wished} isMember={isMember} onToggleWish={toggleWish} />
          <ProductSection id="best-title" eyebrow="Best" title="많이 찾는 상품"
            moreTo="/list/all?sort=popular" moreLabel="인기 상품 전체 보기" ids={popularIds}
            wished={wished} isMember={isMember} onToggleWish={toggleWish} />
        </div>
      </div>

      <section className="home-try" aria-labelledby="try-title">
        <div className="wrap">
          <div className="try-head">
            <div>
              <p className="eyebrow">Try Before You Buy</p>
              <h2 id="try-title">입어 보고, 놓아 보고.</h2>
              <p>내 사진에 옷을 입혀 보고, 방 사진에 가구를 놓아 본 뒤에 고르세요.</p>
            </div>
            <div className="try-actions">
              {tryouts.map((t, i) => (
                <LinkButton key={t.key} to={t.to} variant={i === 0 ? '' : 'secondary'}>{t.label}</LinkButton>
              ))}
            </div>
          </div>
          <div className="try-grid">
            {tryouts.map((t) => (
              <figure key={t.key} className="try-photo">
                <img src={t.image} alt={t.alt} width="1536" height="1024" loading="lazy" />
                <figcaption>{t.label}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>
    </div>
  )
}
