import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import ProductCard from '../components/ProductCard.jsx'
import { Button, LinkButton } from '../components/ui.jsx'
import { categoryName, findSample } from '../data/sampleProducts.js'
import imgClothes from '../assets/images/clothes.jpg'
import imgEditorialInterior from '../assets/images/editorial-interior.jpg'
import imgEditorialMenswear from '../assets/images/editorial-menswear.jpg'
import imgFurniture from '../assets/images/furniture.jpg'
import imgHero from '../assets/images/hero.jpg'
import imgShirt from '../assets/images/shirt.jpg'
import imgChair from '../assets/images/chair.jpg'
import imgFitting from '../assets/images/theme-e-fitting.jpg'
import imgPlacement from '../assets/images/theme-e-placement.jpg'

// S-01 메인 (F-PRD-01). 인기·신상품은 API(/api/main) 연결 전까지 샘플 데이터.
const photos = {
  menswear: [imgEditorialMenswear, '벽돌 건물 앞에 선 올리브 재킷 차림의 남성'],
  street: [imgClothes, '올리브 재킷의 칼라를 정리하는 남성'],
  knit: [imgHero, '햇살이 드는 창가에 앉은 크림색 니트 차림의 남성'],
  interior: [imgEditorialInterior, '오후 햇살이 드는 가죽 라운지 체어와 원목 테이블'],
  dining: [imgFurniture, '창가의 오크 테이블과 원목 의자'],
}
const editions = [['menswear', 'interior'], ['street', 'interior'], ['menswear', 'dining']]
const popularIds = ['shirt', 'chair', 'jacket', 'table', 'knit', 'lounge', 'denim', 'shelf']
const newArrivalIds = ['jacket', 'table', 'lounge']
const searchExamples = ['10만 원 이하 하객룩 셔츠', '원룸에 둘 브라운 의자', '네이비 데님']
const experiences = {
  clothes: {
    title: '사기 전에, 입어보세요', label: '가상 피팅', path: '/fitting',
    detail: '전신 사진 한 장으로 착용 모습을 미리 확인해 보세요.',
    image: imgFitting, alt: '같은 인물이 재킷을 입기 전과 입은 후를 비교한 예시',
  },
  furniture: {
    title: '내 방에, 먼저 놓아보세요', label: '가구 배치', path: '/placement',
    detail: '방 사진과 공간 치수로 어울리는지 미리 확인해 보세요.',
    image: imgPlacement, alt: '같은 공간에 라운지 체어를 배치하기 전과 후를 비교한 예시',
  },
}

// 방문할 때마다 메인 커버 사진 조합을 바꾼다 (직전 조합은 피함)
function pickEdition() {
  const key = 'formroom.homeEdition'
  try {
    const last = sessionStorage.getItem(key)
    const candidates = editions.map((_, i) => i).filter((i) => String(i) !== last)
    const next = last === null ? 0 : candidates[Math.floor(Math.random() * candidates.length)]
    sessionStorage.setItem(key, String(next))
    return editions[next]
  } catch {
    return editions[0]
  }
}

function Photo({ id }) {
  const [src, alt] = photos[id]
  return <img src={src} alt={alt} fetchPriority="high" />
}

function Cover({ photo, label, to, kind, action = '보러 가기' }) {
  return (
    <Link className={`home-cover home-cover--${kind}`} to={to} aria-label={`${label} ${action}`}>
      <Photo id={photo} />
      <span className="cover-label"><span>{label}</span><span>{action}</span></span>
    </Link>
  )
}

function Category({ cat, image, summary }) {
  return (
    <Link className="home-category" to={`/list/${cat}`}>
      <img src={image} alt="" width="200" height="200" />
      <div><h2>{categoryName[cat]}</h2><p>{summary}</p><span>{categoryName[cat]} 보러 가기</span></div>
    </Link>
  )
}

export function ExperiencePhoto({ cat }) {
  const entry = experiences[cat]
  return (
    <figure className="experience-photo">
      <img src={entry.image} alt={entry.alt} width="1200" height="800" />
      <figcaption><span>적용 전</span><span>적용 후 예시</span></figcaption>
    </figure>
  )
}

function Experience({ cat }) {
  const entry = experiences[cat]
  return (
    <section className={`home-experience home-experience--${cat}`} aria-labelledby={`experience-${cat}`}>
      <div className="experience-copy">
        <p className="experience-label">{entry.label}{cat === 'furniture' && ' · 추가 기능'}</p>
        <h2 id={`experience-${cat}`}>{entry.title}</h2>
        <p>{entry.detail}</p>
        <LinkButton to={entry.path} variant="">{entry.label}</LinkButton>
      </div>
      <ExperiencePhoto cat={cat} />
    </section>
  )
}

export default function HomePage() {
  const navigate = useNavigate()
  const { isMember } = useAuth()
  const [edition] = useState(pickEdition)
  const [query, setQuery] = useState('')

  // AI 검색은 활성 회원 전용. 비회원은 로그인 후 같은 검색으로 돌아온다.
  const submitAi = (e) => {
    e.preventDefault()
    const q = query.trim()
    if (!q) return
    const target = `/ai?q=${encodeURIComponent(q)}`
    if (isMember) navigate(target)
    else navigate('/login', { state: { from: target } })
  }

  return (
    <div className="home">
      <div className="shell">
        <section className="home-hero" aria-labelledby="home-title">
          <h1 id="home-title">입는 것도, 머무는 곳도<br />원하는 대로</h1>
          <div className="home-covers">
            <Cover photo={edition[0]} label="의류" to="/list/clothes" kind="clothes" />
            <Cover photo={edition[1]} label="가구" to="/list/furniture" kind="furniture" />
            <Cover photo="knit" label="AI 검색" to="/ai" kind="ai" action="시작하기" />
          </div>
        </section>

        <section className="home-search" id="ai-search" aria-labelledby="home-search-title" tabIndex={-1}>
          <div><h2 id="home-search-title">어떤 상품을<br />찾으세요?</h2><p>AI 자연어 검색</p></div>
          <div>
            <form onSubmit={submitAi}>
              <label htmlFor="home-query">원하는 스타일, 예산, 치수를 한 문장으로 입력해 보세요.</label>
              <div className="home-search-row">
                <input id="home-query" value={query} onChange={(e) => setQuery(e.target.value)}
                  placeholder="하객룩으로 입을 10만 원 이하 셔츠" required maxLength={300} />
                <Button type="submit">AI로 찾기</Button>
              </div>
            </form>
            <div className="home-search-examples">
              {searchExamples.map((phrase) => (
                <button key={phrase} className="link" type="button"
                  onClick={() => { setQuery(phrase); document.getElementById('home-query')?.focus() }}>
                  {phrase}
                </button>
              ))}
            </div>
          </div>
        </section>

        <section className="home-categories" aria-label="카테고리 바로가기">
          <Category cat="clothes" image={imgShirt} summary="아우터 · 셔츠 · 니트 · 티셔츠 · 팬츠" />
          <Category cat="furniture" image={imgChair} summary="의자 · 테이블 · 수납" />
        </section>

        <div className="home-experiences">
          <Experience cat="clothes" />
          <Experience cat="furniture" />
        </div>

        <section className="home-popular" id="popular" aria-labelledby="popular-title">
          <h2 id="popular-title">가장 많이 담긴<br />이번 주 인기 상품</h2>
          <div className="grid home-product-grid">
            {popularIds.map(findSample).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </section>
      </div>

      <section className="home-arrivals" id="new-arrivals" aria-labelledby="arrivals-title">
        <div className="shell">
          <div className="arrivals-heading">
            <h2 id="arrivals-title">이번 주 신상품</h2>
            <LinkButton to="/list/all?sort=latest">전체 보기</LinkButton>
          </div>
          <div className="grid home-product-grid">
            {newArrivalIds.map(findSample).map((p) => <ProductCard key={p.id} product={p} />)}
          </div>
        </div>
      </section>
    </div>
  )
}
