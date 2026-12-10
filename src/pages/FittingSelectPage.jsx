import { Link, useSearchParams } from 'react-router-dom'
import { FITTING_MAX_ITEMS, fittingSlots, outfitText, parseOutfit, slotOf } from '../data/fittingSlots.js'
import { sampleAccountSummary } from '../data/sampleAccount.js'
import { FITTING_DAILY_LIMIT, fittingProducts, getPhoto } from '../data/sampleFitting.js'
import { won } from '../utils/format.js'

// C-03 가상 피팅 상품 선택 (F-FIT-02). 피팅용 이미지가 있는 의류만 나온다. 품절도 입어 볼 수 있다.
// 종류(상의·아우터·하의)마다 한 벌씩 골라 한 번에 입어 본다. 종류는 data/fittingSlots.js에서 정한다.
// 고른 옷과 필터는 주소(?items=a048,a030&type=셔츠)에 남겨서 새로고침·뒤로 가기로 돌아와도 유지된다.
// API: GET /api/fitting/products

export default function FittingSelectPage() {
  const [params, setParams] = useSearchParams()
  const outfit = parseOutfit(params.get('items'))
  const wanted = params.get('type')
  const slot = fittingSlots.find((s) => s.label === wanted || s.types.includes(wanted)) ?? null
  const type = slot ? wanted : ''
  const products = fittingProducts().filter((p) => !slot || (type === slot.label ? slot.types.includes(p.type) : p.type === type))
  const photo = getPhoto()
  const full = outfit.length >= FITTING_MAX_ITEMS

  const update = (nextOutfit, nextType) => {
    const next = {}
    if (nextOutfit.length) next.items = outfitText(nextOutfit)
    if (nextType) next.type = nextType
    setParams(next, { replace: true, preventScrollReset: true })
  }
  const pick = (t) => update(outfit, t)
  const inSlot = (s) => outfit.find((p) => slotOf(p.type).key === s.key)
  const remove = (p) => update(outfit.filter((x) => x.id !== p.id), type)
  // 같은 자리에 이미 고른 옷이 있으면 새로 고른 옷으로 바꾼다
  const toggle = (p) => {
    if (outfit.some((x) => x.id === p.id)) { remove(p); return }
    update(parseOutfit(outfitText([...outfit, p])), type)
  }

  return (
    <div className="cart-page fit-page">
      <header className="cart-head">
        <div>
          <p className="eyebrow">Virtual Fitting</p>
          <h1>가상 피팅</h1>
          <p className="muted">{fittingSlots.map((s) => s.label).join(' · ')}를 한 벌씩 골라 한 번에 입어 볼 수 있어요. 한 벌만 골라도 돼요.</p>
        </div>
        <p className="fit-quota">오늘 남은 가상 피팅 <strong>{sampleAccountSummary.fittingRemaining}</strong>/{FITTING_DAILY_LIMIT}회</p>
      </header>

      <ol className="fit-flow" aria-label="이용 순서">
        <li className="is-now"><span>1</span>옷 고르기</li>
        <li><span>2</span>전신 사진 올리기</li>
        <li><span>3</span>착용 모습 확인</li>
      </ol>

      {photo && (
        <p className="notice fit-photo-kept">
          <img src={photo.url} alt="" /> 앞에서 고른 사진이 있어요. 옷을 고르면 같은 사진으로 바로 입어 볼 수 있어요.
        </p>
      )}

      <div className="fit-filter">
        <div className="fit-filter-rows">
          <div className="chip-row" role="group" aria-label="옷 종류">
            <button type="button" className="chip" aria-pressed={!slot} onClick={() => pick('')}>전체</button>
            {fittingSlots.map((s) => (
              <button key={s.key} type="button" className="chip" aria-pressed={slot === s} onClick={() => pick(s.label)}>{s.label}</button>
            ))}
          </div>
          {slot && slot.types.length > 1 && (
            <div className="chip-row fit-subtypes" role="group" aria-label={`${slot.label} 세부 종류`}>
              <button type="button" className="chip" aria-pressed={type === slot.label} onClick={() => pick(slot.label)}>{slot.label} 전체</button>
              {slot.types.map((t) => (
                <button key={t} type="button" className="chip" aria-pressed={type === t} onClick={() => pick(t)}>{t}</button>
              ))}
            </div>
          )}
        </div>
        <p className="muted" role="status">상품 {products.length}개</p>
      </div>

      {products.length === 0 && (
        <div className="empty"><h2>입어 볼 수 있는 {type} 상품이 없어요</h2><p className="muted">다른 종류를 골라 보세요.</p></div>
      )}
      <div className="fit-grid">
        {products.map((p) => {
          const chosen = outfit.some((x) => x.id === p.id)
          const swaps = !chosen && inSlot(slotOf(p.type))
          return (
            <button key={p.id} type="button" className="fit-pick" aria-pressed={chosen} disabled={full && !chosen && !swaps} onClick={() => toggle(p)}>
              <span className="product-thumb">
                <img src={p.imageUrl} alt="" loading="lazy" />
                {p.soldOut && <span className="sold-out">품절</span>}
              </span>
              <span className="product-type">{p.type} · {p.color}</span>
              <span className="product-name">{p.name}</span>
              <span className="product-price">{won(p.price)}</span>
              <span className="fit-pick-cta">{chosen ? '✓ 고른 옷' : swaps ? `이 ${slotOf(p.type).label}로 바꾸기` : '+ 고르기'}</span>
            </button>
          )
        })}
      </div>
      <p className="muted fit-foot-note">피팅용 이미지가 준비된 상품만 보여요. 품절 상품도 입어 볼 수 있지만 구매는 할 수 없어요.</p>

      <section className="fit-tray" aria-label="입어 볼 옷">
        <ul>
          {fittingSlots.map((s) => {
            const p = inSlot(s)
            return (
              <li key={s.key} className={p ? 'is-filled' : ''}>
                {p ? (
                  <>
                    <img src={p.imageUrl} alt="" />
                    <span><b>{s.label}</b>{p.name}</span>
                    <button type="button" className="fit-tray-remove" aria-label={`${p.name} 빼기`} onClick={() => remove(p)}>×</button>
                  </>
                ) : (
                  <button type="button" className="fit-tray-empty" onClick={() => pick(s.label)}><b>{s.label}</b>+ 고르기</button>
                )}
              </li>
            )
          })}
        </ul>
        {outfit.length > 0
          ? <Link className="btn" to={`/fitting/${outfitText(outfit)}`} state={{ fittingType: type }}>{outfit.length}벌 입어 보기</Link>
          : <button type="button" className="btn" disabled>옷을 골라 주세요</button>}
      </section>
    </div>
  )
}
