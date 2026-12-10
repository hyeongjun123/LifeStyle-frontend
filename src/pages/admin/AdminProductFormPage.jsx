import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import FormField from '../../components/FormField.jsx'
import MyHead from '../../components/MyHead.jsx'
import {
  categoryLabel, colorOptions, findAdminProduct, groupsFor, MAX_DETAIL_IMAGES, saveAdminProduct, sizesForType, typeOptions,
} from '../../data/sampleAdmin.js'

// M-01 상품 등록·수정 (F-ADM-03 등록 · 04 이미지 · 05 수정 · 07 재고).
// 첫 번째 사진이 대표 사진이다(사용자 결정). 태그는 개수 제한·필수 분류 없이 고른다.
// API: POST /api/admin/products · PUT /api/admin/products/{id} · POST /api/admin/products/{id}/images
let nextKey = 1
const key = () => `k${nextKey++}`
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const IMAGE_MAX = 10 * 1024 * 1024

const blankOption = (category) => (category === 'clothes'
  ? { key: key(), size: '', extraPrice: 0, stock: 0 }
  : { key: key(), name: '기본', widthMm: '', depthMm: '', heightMm: '', extraPrice: 0, stock: 0 })
const blank = (category = 'clothes') => ({
  category, type: typeOptions[category][0], name: '', brand: 'FORM & ROOM', price: '', color: '', description: '',
  materials: [{ name: '', ratio: '' }], tagIds: [], options: [blankOption(category)], images: [], fittingImage: null,
})
const copy = (p) => ({
  ...p, materials: p.materials.map((m) => ({ ...m })), tagIds: [...p.tagIds],
  options: p.options.map((o) => ({ ...o })), images: [...p.images],
})
const intOk = (v, min = 0) => v !== '' && Number.isInteger(Number(v)) && Number(v) >= min

function validate(v) {
  const e = {}
  if (!v.name.trim()) e.name = '상품명을 입력해 주세요.'
  if (!v.brand.trim()) e.brand = '브랜드를 입력해 주세요.'
  if (!intOk(v.price, 1)) e.price = '가격을 1원 이상 숫자로 입력해 주세요.'
  if (!v.color) e.color = '색상을 골라 주세요.'
  if (!v.description.trim()) e.description = '설명을 입력해 주세요. AI 검색이 이 내용을 읽어요.'
  const mats = v.materials.filter((m) => m.name.trim())
  if (!mats.length) e.materials = '소재를 하나 이상 입력해 주세요.'
  else if (v.category === 'clothes') {
    if (mats.some((m) => !intOk(m.ratio, 1))) e.materials = '의류는 소재마다 혼용률(%)을 입력해 주세요.'
    else if (mats.reduce((s, m) => s + Number(m.ratio), 0) !== 100) e.materials = '혼용률 합계가 100%가 되게 맞춰 주세요.'
  }
  if (!v.options.length) e.options = '옵션을 하나 이상 두어 주세요.'
  else if (v.options.some((o) => !intOk(o.stock) || !intOk(o.extraPrice))) e.options = '재고와 추가 금액은 0 이상의 숫자로 입력해 주세요.'
  else if (v.category === 'clothes') {
    if (v.options.some((o) => !o.size)) e.options = '사이즈를 골라 주세요.'
    else if (new Set(v.options.map((o) => o.size)).size !== v.options.length) e.options = '같은 사이즈가 두 번 있어요.'
  } else if (v.options.some((o) => !o.name.trim() || !intOk(o.widthMm, 1) || !intOk(o.depthMm, 1) || !intOk(o.heightMm, 1))) {
    e.options = '가구 옵션마다 이름과 가로·깊이·높이(mm)를 입력해 주세요.'
  }
  if (!v.images.length) e.images = '대표 사진을 한 장 이상 올려 주세요.'
  return e
}

function ImageManager({ images, onChange, onPreview, onRelease, error }) {
  const inputRef = useRef(null)
  const [note, setNote] = useState('')
  const add = (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    const ok = files.filter((f) => IMAGE_TYPES.includes(f.type) && f.size <= IMAGE_MAX)
    const room = MAX_DETAIL_IMAGES + 1 - images.length
    setNote(ok.length < files.length ? 'JPG·PNG·WEBP, 10MB 이하 사진만 올렸어요.' : ok.length > room ? `사진은 대표 1장 + 상세 ${MAX_DETAIL_IMAGES}장까지예요.` : '')
    onChange([...images, ...ok.slice(0, room).map((f) => ({ key: key(), url: onPreview(f), isNew: true }))])
  }
  const move = (i, d) => { const next = [...images]; [next[i], next[i + d]] = [next[i + d], next[i]]; onChange(next) }
  return (
    <div className="admin-images">
      <ol className="admin-image-list">
        {images.map((img, i) => (
          <li key={img.key} className={i === 0 ? 'is-main' : ''}>
            <img src={img.url} alt={i === 0 ? '대표 사진' : `상세 사진 ${i}`} />
            <span className="admin-image-badge">{i === 0 ? '대표' : `상세 ${i}`}</span>
            <div className="admin-image-tools">
              <button type="button" aria-label="앞으로" disabled={i === 0} onClick={() => move(i, -1)}>←</button>
              {i > 0 && <button type="button" className="admin-image-main" onClick={() => onChange([img, ...images.filter((x) => x !== img)])}>대표로</button>}
              <button type="button" aria-label="뒤로" disabled={i === images.length - 1} onClick={() => move(i, 1)}>→</button>
              <button type="button" aria-label="삭제" onClick={() => { onRelease(img); onChange(images.filter((x) => x !== img)) }}>×</button>
            </div>
          </li>
        ))}
        {images.length <= MAX_DETAIL_IMAGES && (
          <li className="admin-image-add">
            <button type="button" onClick={() => inputRef.current.click()}><strong>+</strong>사진 추가</button>
          </li>
        )}
      </ol>
      <input ref={inputRef} type="file" className="sr" multiple accept="image/jpeg,image/png,image/webp" onChange={add} tabIndex={-1} />
      <p className={error ? 'field-error' : 'field-hint'}>{error || note || `첫 번째 사진이 대표 사진으로 상품 카드에 나와요. 상세 사진은 ${MAX_DETAIL_IMAGES}장까지, 화살표로 순서를 바꿔요.`}</p>
    </div>
  )
}

export default function AdminProductFormPage() {
  const { productId } = useParams()
  const navigate = useNavigate()
  const original = productId ? findAdminProduct(productId) : null
  const [v, setV] = useState(() => (original ? copy(original) : blank()))
  const [errors, setErrors] = useState({})
  const fittingRef = useRef(null)
  const clothes = v.category === 'clothes'

  // 올린 사진의 미리보기 주소. 사진을 빼거나 바꾸거나, 저장하지 않고 화면을 떠나면 해제한다.
  const previews = useRef(new Set())
  useEffect(() => {
    const urls = previews.current
    return () => urls.forEach((url) => URL.revokeObjectURL(url))
  }, [])
  const preview = (file) => { const url = URL.createObjectURL(file); previews.current.add(url); return url }
  const release = (image) => { if (image && previews.current.delete(image.url)) URL.revokeObjectURL(image.url) }

  if (productId && !original) {
    return (
      <div className="my-sub"><div className="empty"><h2>상품을 찾을 수 없어요</h2>
        <Link className="btn secondary" to="/admin/products">상품 목록으로</Link></div></div>
    )
  }

  const set = (k, val) => { setV((x) => ({ ...x, [k]: val })); setErrors((x) => ({ ...x, [k]: undefined })) }
  const field = (k) => ({ id: `ap-${k}`, value: v[k], onChange: (e) => set(k, e.target.value), 'aria-invalid': Boolean(errors[k]) })
  const changeCategory = (category) => setV((x) => ({ ...blank(category), name: x.name, brand: x.brand, price: x.price, description: x.description, images: x.images }))
  const setOption = (i, k, val) => set('options', v.options.map((o, j) => (j === i ? { ...o, [k]: val } : o)))
  const setMaterial = (i, k, val) => set('materials', v.materials.map((m, j) => (j === i ? { ...m, [k]: val } : m)))
  const toggleTag = (tagId) => set('tagIds', v.tagIds.includes(tagId) ? v.tagIds.filter((t) => t !== tagId) : [...v.tagIds, tagId])
  const sizes = sizesForType(v.type)

  const submit = (e) => {
    e.preventDefault()
    const found = validate(v)
    setErrors(found)
    const first = Object.keys(found)[0]
    if (first) { document.getElementById(`ap-${first}`)?.scrollIntoView({ block: 'center' }); document.getElementById(`ap-${first}`)?.focus?.(); return }
    const saved = saveAdminProduct({
      ...v, price: Number(v.price),
      materials: v.materials.filter((m) => m.name.trim()),
      options: v.options.map((o) => ({ ...o, stock: Number(o.stock), extraPrice: Number(o.extraPrice) })),
    })
    // 샘플 저장소가 미리보기 주소를 그대로 쓰므로 저장한 사진은 해제하지 않는다 (API가 붙으면 서버 주소로 바뀌니 이 줄을 지운다)
    previews.current.clear()
    navigate('/admin/products', { state: { message: `‘${saved.name}’을 ${original ? '수정' : '등록'}했어요. AI 검색 데이터도 다시 맞춰요(벡터 동기화).` } })
  }

  return (
    <form className="my-sub admin-page admin-form" onSubmit={submit} noValidate>
      <MyHead eyebrow="Products" title={original ? '상품 수정' : '상품 등록'} desc={original ? original.name : '쇼핑 화면과 AI 검색에 쓰이는 정보예요.'}>
        <Link className="link" to="/admin/products">← 상품 목록</Link>
      </MyHead>

      <section className="admin-section" aria-labelledby="ap-basic">
        <h2 id="ap-basic">기본 정보</h2>
        <div className="form-row">
          <div className="form-field">
            <span className="form-label">카테고리</span>
            <div className="segmented" role="group" aria-label="카테고리">
              {['clothes', 'furniture'].map((c) => (
                <button key={c} type="button" aria-pressed={v.category === c} disabled={Boolean(original)} onClick={() => changeCategory(c)}>{categoryLabel[c]}</button>
              ))}
            </div>
            {original && <p className="field-hint">등록한 뒤에는 카테고리를 바꿀 수 없어요.</p>}
          </div>
          <FormField id="ap-type" label="종류">
            <select {...field('type')} onChange={(e) => setV((x) => ({ ...x, type: e.target.value, options: x.category === 'clothes' ? x.options.map((o) => ({ ...o, size: '' })) : x.options }))}>
              {typeOptions[v.category].map((t) => <option key={t}>{t}</option>)}
            </select>
          </FormField>
        </div>
        <FormField id="ap-name" label="상품명" error={errors.name}><input {...field('name')} maxLength={60} /></FormField>
        <div className="form-row">
          <FormField id="ap-brand" label="브랜드" error={errors.brand}><input {...field('brand')} /></FormField>
          <FormField id="ap-price" label="판매가 (원)" error={errors.price}><input {...field('price')} type="number" min="1" inputMode="numeric" /></FormField>
        </div>
        <FormField id="ap-color" label="색상" error={errors.color} hint={clothes ? '같은 색상의 모든 사이즈가 사진과 피팅 이미지를 함께 써요.' : undefined}>
          <select {...field('color')}><option value="">색상 선택</option>{colorOptions.map((c) => <option key={c}>{c}</option>)}</select>
        </FormField>
        <FormField id="ap-description" label="설명" error={errors.description} hint="특징까지 함께 적어 주세요. AI 검색이 이 설명을 읽고 추천해요.">
          <textarea {...field('description')} rows={4} maxLength={2000} />
        </FormField>
      </section>

      <section className="admin-section" aria-labelledby="ap-mat">
        <h2 id="ap-mat">소재</h2>
        <div id="ap-materials" tabIndex={-1} className="admin-rows">
          {v.materials.map((m, i) => (
            <div key={i} className="admin-row">
              <input aria-label={`소재 ${i + 1} 이름`} placeholder="예) 울" value={m.name} onChange={(e) => setMaterial(i, 'name', e.target.value)} />
              {clothes && <label className="admin-unit"><input aria-label={`소재 ${i + 1} 혼용률`} type="number" min="1" max="100" value={m.ratio} onChange={(e) => setMaterial(i, 'ratio', e.target.value)} />%</label>}
              <button type="button" className="link admin-danger" disabled={v.materials.length === 1} onClick={() => set('materials', v.materials.filter((_, j) => j !== i))}>삭제</button>
            </div>
          ))}
          <button type="button" className="link" onClick={() => set('materials', [...v.materials, { name: '', ratio: '' }])}>+ 소재 추가</button>
        </div>
        <p className={errors.materials ? 'field-error' : 'field-hint'}>{errors.materials || (clothes ? '의류는 혼용률 합계가 100%여야 해요. 소재 태그와 맞는지 함께 확인해 주세요.' : '가구는 혼용률 없이 소재 이름만 적어요.')}</p>
      </section>

      <section className="admin-section" aria-labelledby="ap-tags">
        <h2 id="ap-tags">태그 <span className="muted">· {categoryLabel[v.category]}·공용 분류에서 원하는 만큼</span></h2>
        <div className="admin-tag-groups">
          {groupsFor(v.category).map((g) => (
            <fieldset key={g.groupId} className="filter-group">
              <legend>{g.name}{g.scope === 'common' && <span className="muted"> · 공용</span>}</legend>
              <div className="filter-chips">
                {g.tags.filter((t) => t.enabled || v.tagIds.includes(t.tagId)).map((t) => (
                  <label key={t.tagId} className="filter-chip">
                    <input type="checkbox" className="sr" checked={v.tagIds.includes(t.tagId)} onChange={() => toggleTag(t.tagId)} />
                    <span>{t.name}{!t.enabled && ' (사용 중지)'}</span>
                  </label>
                ))}
                {!g.tags.length && <span className="muted">태그 없음</span>}
              </div>
            </fieldset>
          ))}
        </div>
        <p className="field-hint">태그는 상품 카드에 #태그로 보여요. 분류와 태그는 <Link className="link" to="/admin/tags">태그 관리</Link>에서 바꿔요.</p>
      </section>

      <section className="admin-section" aria-labelledby="ap-opt">
        <h2 id="ap-opt">옵션·재고</h2>
        <table id="ap-options" tabIndex={-1} className="admin-table admin-option-table">
          <thead>
            <tr>
              {clothes ? <th scope="col">사이즈</th> : <><th scope="col">옵션 이름</th><th scope="col">가로</th><th scope="col">깊이</th><th scope="col">높이 (mm)</th></>}
              <th scope="col">추가 금액 (원)</th><th scope="col">재고</th><th scope="col"><span className="sr">삭제</span></th>
            </tr>
          </thead>
          <tbody>
            {v.options.map((o, i) => (
              <tr key={o.key}>
                {clothes ? (
                  <td><select aria-label={`옵션 ${i + 1} 사이즈`} value={o.size} onChange={(e) => setOption(i, 'size', e.target.value)}>
                    <option value="">선택</option>{sizes.map((s) => <option key={s}>{s}</option>)}</select></td>
                ) : (
                  <>
                    <td><input aria-label={`옵션 ${i + 1} 이름`} value={o.name} onChange={(e) => setOption(i, 'name', e.target.value)} /></td>
                    {['widthMm', 'depthMm', 'heightMm'].map((k) => (
                      <td key={k}><input aria-label={`옵션 ${i + 1} ${{ widthMm: '가로', depthMm: '깊이', heightMm: '높이' }[k]}`} type="number" min="1" value={o[k]} onChange={(e) => setOption(i, k, e.target.value)} /></td>
                    ))}
                  </>
                )}
                <td><input aria-label={`옵션 ${i + 1} 추가 금액`} type="number" min="0" step="1000" value={o.extraPrice} onChange={(e) => setOption(i, 'extraPrice', e.target.value)} /></td>
                <td className={Number(o.stock) === 0 ? 'admin-zero' : ''}>
                  <input aria-label={`옵션 ${i + 1} 재고`} type="number" min="0" value={o.stock} onChange={(e) => setOption(i, 'stock', e.target.value)} />
                  {Number(o.stock) === 0 && <span className="admin-hint"> 품절</span>}
                </td>
                <td><button type="button" className="link admin-danger" disabled={v.options.length === 1} onClick={() => set('options', v.options.filter((_, j) => j !== i))}>삭제</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" className="link" onClick={() => set('options', [...v.options, blankOption(v.category)])}>+ 옵션 추가</button>
        <p className={errors.options ? 'field-error' : 'field-hint'}>{errors.options || (clothes ? '사이즈마다 재고를 따로 관리해요. 모든 재고가 0이면 자동으로 품절이 돼요.' : '선택지가 없는 가구도 기본 옵션 하나에 가로·깊이·높이를 적어 주세요.')}</p>
      </section>

      <section className="admin-section" aria-labelledby="ap-img">
        <h2 id="ap-img">상품 사진</h2>
        <div id="ap-images" tabIndex={-1}><ImageManager images={v.images} onPreview={preview} onRelease={release} error={errors.images} onChange={(imgs) => set('images', imgs)} /></div>
        {clothes && (
          <div className="admin-fitting">
            <h3>가상 피팅용 이미지 <span className="muted">· 정면·단색 배경, 색상당 1장</span></h3>
            <div className="admin-fitting-row">
              {v.fittingImage ? <img src={v.fittingImage.url} alt="가상 피팅용 이미지" /> : <span className="admin-noimg">없음</span>}
              <div>
                <p className="field-hint">{v.fittingImage ? '이 이미지가 있어 가상 피팅에 나와요.' : '이미지를 올리면 가상 피팅을 자동으로 켜요.'}</p>
                <button type="button" className="btn secondary" onClick={() => fittingRef.current.click()}>{v.fittingImage ? '바꾸기' : '올리기'}</button>
                {v.fittingImage && <button type="button" className="link admin-danger" onClick={() => { release(v.fittingImage); set('fittingImage', null) }}>삭제(피팅 끄기)</button>}
              </div>
            </div>
            <input ref={fittingRef} type="file" className="sr" tabIndex={-1} accept="image/jpeg,image/png,image/webp"
              onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f && IMAGE_TYPES.includes(f.type) && f.size <= IMAGE_MAX) { release(v.fittingImage); set('fittingImage', { key: key(), url: preview(f) }) } }} />
          </div>
        )}
      </section>

      <div className="admin-submit">
        <Link className="btn secondary" to="/admin/products">취소</Link>
        <button type="submit" className="btn">{original ? '수정 저장' : '상품 등록'}</button>
      </div>
    </form>
  )
}
