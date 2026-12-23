import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  createAdminProduct, fetchAdminProductForEdit, fetchProductForm, productFormErrors, updateAdminProduct,
} from '../../api/adminProductApi.js'
import { useCart } from '../../cart/cartStore.js'
import { PlacementImages } from '../../components/admin/PlacementImages.jsx'
import { ProductImageManager } from '../../components/admin/ProductImageManager.jsx'
import { FormField } from '../../components/common/FormField.jsx'
import { LoadState } from '../../components/common/LoadState.jsx'
import { MyHead } from '../../components/common/MyHead.jsx'
import {
  categoryLabel, findAdminProduct, groupsFor, sampleProductForm, saveAdminProduct, sizesForType, typeOptions,
} from '../../data/sampleAdmin.js'
import { useMemberRequest } from '../../hooks/useMemberRequest.js'
import { isAllowedImage } from '../../utils/imageFile.js'
import { createRowKey } from '../../utils/rowKey.js'
import { particle } from '../../utils/particle.js'

// M-01 상품 등록·수정 (F-ADM-03 등록 · 04 이미지 · 05 수정 · 07 재고).
// 의류는 색상당 피팅 이미지 1장, 가구는 옵션마다 배치 사진 1장(F-FUR-03). 사진이 있어야 가상 체험에 나온다.
// 첫 번째 사진이 대표 사진이다(사용자 결정). 샘플에서는 태그를 필수 분류 없이 고르고,
// 서버에서는 카테고리마다 관리자가 정한 필수 분류에 1개 이상 골라야 한다(서버 규칙).
// API: 등록 POST /api/admin/products · 수정 PUT /api/admin/products/{id} (지금 정보는 GET /api/products/{id})
//      → 사진 POST /api/admin/products/{id}/images (한 장씩) · DELETE .../images/{imageId}
// 수정할 때 이미 있는 옵션의 색상·사이즈·옵션 이름은 바꿀 수 없다(서버 규칙: 장바구니에 담긴 옵션이 다른 상품이 되지 않게).
const blankOption = (category) => (category === 'clothes'
  ? { key: createRowKey(), size: '', extraPrice: 0, stock: 0 }
  : { key: createRowKey(), name: '기본', widthMm: '', depthMm: '', heightMm: '', extraPrice: 0, stock: 0 })
const blank = (category = 'clothes') => ({
  category, type: typeOptions[category][0], name: '', brand: 'FORM & ROOM', price: '', color: '', description: '',
  materials: [{ name: '', ratio: '' }], tagIds: [], options: [blankOption(category)], images: [], fittingImage: null,
})
const copy = (p) => ({
  ...p, materials: p.materials.map((m) => ({ ...m })), tagIds: [...p.tagIds],
  options: p.options.map((o) => ({ ...o })), images: [...p.images],
})
const intOk = (v, min = 0) => v !== '' && Number.isInteger(Number(v)) && Number(v) >= min

function validate(v, lookups) {
  const e = {}
  if (!v.name.trim()) e.name = '상품명을 입력해 주세요.'
  if (!lookups.brands && !v.brand.trim()) e.brand = '브랜드를 입력해 주세요.'
  if (!intOk(v.price, 1)) e.price = '가격을 1원 이상 숫자로 입력해 주세요.'
  if (!v.color && v.colors?.length !== 0) e.color = '색상을 골라 주세요.' // 색상 없이 등록된 가구를 고칠 때는 비워도 된다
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

// 수정할 상품의 지금 정보 (샘플은 샘플 저장소에서)
const sampleOriginal = ({ productId }) => {
  const found = productId ? findAdminProduct(productId) : null
  return found ? copy(found) : null
}

export default function AdminProductFormPage() {
  const { productId } = useParams()
  const server = useCart().source === 'server'
  const form = useMemberRequest({}, fetchProductForm, sampleProductForm) // 브랜드·소재·색상·태그 선택지
  const loaded = useMemberRequest({ productId }, fetchAdminProductForEdit, sampleOriginal)

  if (productId && loaded.missing) {
    return (
      <div className="my-sub"><div className="empty"><h2>상품을 찾을 수 없어요</h2>
        <p className="muted">삭제됐거나 없는 상품이에요.</p>
        <Link className="btn secondary" to="/admin/products">상품 목록으로</Link></div></div>
    )
  }
  if (!form.data || (productId && !loaded.data)) {
    const failed = !form.data ? form : loaded
    return <div className="my-sub"><LoadState request={failed} loading="화면을 준비하는 중이에요…" title="상품 정보를 불러오지 못했어요" /></div>
  }
  return <ProductForm key={productId ?? 'new'} productId={productId} original={productId ? loaded.data : null} formData={form.data} server={server} />
}

function ProductForm({ productId, original, formData, server }) {
  const navigate = useNavigate()
  const [saving, setSaving] = useState(false)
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
  const handlePreview = (file) => { const url = URL.createObjectURL(file); previews.current.add(url); return url }
  const handleRelease = (image) => { if (image && previews.current.delete(image.url)) URL.revokeObjectURL(image.url) }

  const lookups = formData[v.category]
  const tagGroups = formData.tagGroups?.filter((g) => g.scope === v.category || g.scope === 'common') ?? groupsFor(v.category)
  const required = formData.subs?.[v.type]?.required ?? []
  const locked = server && Boolean(original) // 서버에서 수정할 때 이미 있는 옵션의 색상·사이즈·이름은 잠근다

  const set = (k, val) => { setV((x) => ({ ...x, [k]: val })); setErrors((x) => ({ ...x, [k]: undefined })) }
  const field = (k) => ({ id: `ap-${k}`, value: v[k], onChange: (e) => set(k, e.target.value), 'aria-invalid': Boolean(errors[k]) })
  const changeCategory = (category) => setV((x) => ({ ...blank(category), name: x.name, brand: x.brand, price: x.price, description: x.description, images: x.images }))
  const setOption = (i, k, val) => set('options', v.options.map((o, j) => (j === i ? { ...o, [k]: val } : o)))
  const setMaterial = (i, k, val) => set('materials', v.materials.map((m, j) => (j === i ? { ...m, [k]: val } : m)))
  const toggleTag = (tagId) => set('tagIds', v.tagIds.includes(tagId) ? v.tagIds.filter((t) => t !== tagId) : [...v.tagIds, tagId])
  const sizes = sizesForType(v.type)

  const showErrors = (found) => {
    setErrors(found)
    const first = document.getElementById(`ap-${Object.keys(found)[0]}`)
    first?.scrollIntoView({ block: 'center' })
    first?.focus?.()
  }
  const handleSubmit = async (e) => {
    e.preventDefault()
    if (saving) return
    const found = validate(v, lookups)
    if (Object.keys(found).length) { showErrors(found); return }
    setErrors({})
    if (server) {
      setSaving(true)
      try {
        const done = original ? await updateAdminProduct(productId, v, formData) : await createAdminProduct(v, formData)
        const notes = [`‘${v.name.trim()}’${particle(v.name, '을/를')} ${original ? '수정' : '등록'}했어요.`]
        if (done.saleStatus === 'SOLD_OUT') notes.push(original ? '살 수 있는 옵션이 없어 품절로 바뀌었어요.' : '재고가 모두 0이라 품절로 등록됐어요.')
        if (done.failedImages) notes.push(`사진 ${done.failedImages}장은 올리지 못했어요.`)
        navigate('/admin/products', { state: { message: notes.join(' ') } })
      } catch (error) {
        setSaving(false)
        showErrors(productFormErrors(error))
      }
      return
    }
    const saved = saveAdminProduct({
      ...v, price: Number(v.price),
      materials: v.materials.filter((m) => m.name.trim()),
      options: v.options.map((o) => ({ ...o, stock: Number(o.stock), extraPrice: Number(o.extraPrice) })),
    })
    // 샘플 저장소가 미리보기 주소를 그대로 쓰므로 저장한 사진은 해제하지 않는다 (API가 붙으면 서버 주소로 바뀌니 이 줄을 지운다)
    previews.current.clear()
    navigate('/admin/products', { state: { message: `‘${saved.name}’${particle(saved.name, '을/를')} ${original ? '수정' : '등록'}했어요. AI 검색 데이터도 다시 맞춰요(벡터 동기화).` } })
  }

  return (
    <form className="my-sub admin-page admin-form" onSubmit={handleSubmit} noValidate>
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
          <FormField id="ap-brand" label="브랜드" error={errors.brand}>
            {lookups.brands ? (
              <select {...field('brand')} value={lookups.brands.some((b) => String(b.brandId) === v.brand) ? v.brand : ''}>
                <option value="">브랜드 없음</option>
                {lookups.brands.map((b) => <option key={b.brandId} value={b.brandId}>{b.brandName}</option>)}
              </select>
            ) : <input {...field('brand')} />}
          </FormField>
          <FormField id="ap-price" label="판매가 (원)" error={errors.price}><input {...field('price')} type="number" min="1" inputMode="numeric" /></FormField>
        </div>
        <FormField id="ap-color" label="색상" error={errors.color}
          hint={locked ? `등록한 색상(${v.colors.join(', ') || '없음'})은 수정에서 바꿀 수 없어요. 새 옵션은 이 색상으로 추가돼요.`
            : clothes ? '같은 색상의 모든 사이즈가 사진과 피팅 이미지를 함께 써요.' : undefined}>
          <select {...field('color')} disabled={locked}>
            <option value="">색상 선택</option>
            {[...new Set([...lookups.colors, ...(v.colors ?? [])])].map((c) => <option key={c}>{c}</option>)}
          </select>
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
              {lookups.materials ? (
                <select aria-label={`소재 ${i + 1} 이름`} value={m.name} onChange={(e) => setMaterial(i, 'name', e.target.value)}>
                  <option value="">소재 선택</option>
                  {lookups.materials.map((x) => <option key={x.materialId}>{x.materialName}</option>)}
                </select>
              ) : <input aria-label={`소재 ${i + 1} 이름`} placeholder="예) 울" value={m.name} onChange={(e) => setMaterial(i, 'name', e.target.value)} />}
              {clothes && <label className="admin-unit"><input aria-label={`소재 ${i + 1} 혼용률`} type="number" min="1" max="100" value={m.ratio} onChange={(e) => setMaterial(i, 'ratio', e.target.value)} />%</label>}
              <button type="button" className="link admin-danger" disabled={v.materials.length === 1} onClick={() => set('materials', v.materials.filter((_, j) => j !== i))}>삭제</button>
            </div>
          ))}
          <button type="button" className="link" onClick={() => set('materials', [...v.materials, { name: '', ratio: '' }])}>+ 소재 추가</button>
        </div>
        <p className={errors.materials ? 'field-error' : 'field-hint'}>{errors.materials || (clothes ? '의류는 혼용률 합계가 100%여야 해요. 소재 태그와 맞는지 함께 확인해 주세요.' : '가구는 혼용률 없이 소재 이름만 적어요.')}</p>
      </section>

      <section className="admin-section" aria-labelledby="ap-tags">
        <h2 id="ap-tags">태그 <span className="muted">· {required.length ? '필수 분류마다 1개 이상, 나머지는 원하는 만큼' : `${categoryLabel[v.category]}·공용 분류에서 원하는 만큼`}</span></h2>
        <div id="ap-tagIds" tabIndex={-1} className="admin-tag-groups">
          {tagGroups.map((g) => (
            <fieldset key={g.groupId} className="filter-group">
              <legend>{g.name}{g.scope === 'common' && <span className="muted"> · 공용</span>}{required.includes(g.groupId) && <span className="muted"> · 필수</span>}</legend>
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
        {errors.tagIds && <p className="field-error">{errors.tagIds}</p>}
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
                  <td><select aria-label={`옵션 ${i + 1} 사이즈`} value={o.size} disabled={locked && Boolean(o.optionId)} onChange={(e) => setOption(i, 'size', e.target.value)}>
                    <option value="">선택</option>{sizes.map((s) => <option key={s}>{s}</option>)}</select></td>
                ) : (
                  <>
                    <td><input aria-label={`옵션 ${i + 1} 이름`} value={o.name} disabled={locked && Boolean(o.optionId)} onChange={(e) => setOption(i, 'name', e.target.value)} /></td>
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
                <td><button type="button" className="link admin-danger" disabled={v.options.length === 1} onClick={() => {
                  if (!v.options.some((x, j) => j !== i && x.placementImage?.url === o.placementImage?.url)) handleRelease(o.placementImage)
                  set('options', v.options.filter((_, j) => j !== i))
                }}>삭제</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" className="link" onClick={() => set('options', [...v.options, blankOption(v.category)])}>+ 옵션 추가</button>
        <p className={errors.options ? 'field-error' : 'field-hint'}>{errors.options || (clothes ? '사이즈마다 재고를 따로 관리해요. 모든 재고가 0이면 자동으로 품절이 돼요.' : '선택지가 없는 가구도 기본 옵션 하나에 가로·깊이·높이를 적어 주세요.')}</p>
      </section>

      <section className="admin-section" aria-labelledby="ap-img">
        <h2 id="ap-img">상품 사진</h2>
        <div id="ap-images" tabIndex={-1}><ProductImageManager images={v.images} onPreview={handlePreview} onRelease={handleRelease} error={errors.images} onChange={(imgs) => set('images', imgs)} /></div>
        {clothes && (
          <div className="admin-fitting">
            <h3>가상 피팅용 이미지 <span className="muted">· 정면·단색 배경, 색상당 1장</span></h3>
            <div className="admin-fitting-row">
              {v.fittingImage ? <img src={v.fittingImage.url} alt="가상 피팅용 이미지" /> : <span className="admin-noimg">없음</span>}
              <div>
                <p className="field-hint">{v.fittingImage ? '이 이미지가 있어 가상 피팅에 나와요.' : '이미지를 올리면 가상 피팅을 자동으로 켜요.'}</p>
                <button type="button" className="btn secondary" onClick={() => fittingRef.current.click()}>{v.fittingImage ? '바꾸기' : '올리기'}</button>
                {v.fittingImage && <button type="button" className="link admin-danger" onClick={() => { handleRelease(v.fittingImage); set('fittingImage', null) }}>삭제(피팅 끄기)</button>}
              </div>
            </div>
            <input ref={fittingRef} type="file" className="sr" tabIndex={-1} accept="image/jpeg,image/png,image/webp"
              onChange={(e) => { const f = e.target.files[0]; e.target.value = ''; if (f && isAllowedImage(f)) { handleRelease(v.fittingImage); set('fittingImage', { key: createRowKey(), url: handlePreview(f), file: f }) } }} />
          </div>
        )}
        {!clothes && (
          <PlacementImages options={v.options} onPreview={handlePreview} onRelease={handleRelease}
            onChange={(i, image) => setOption(i, 'placementImage', image)} />
        )}
      </section>

      {errors.form && <p className="field-error" role="alert">{errors.form}</p>}
      <div className="admin-submit">
        <Link className="btn secondary" to="/admin/products">취소</Link>
        <button type="submit" className="btn" disabled={saving}>{saving ? '등록하는 중…' : original ? '수정 저장' : '상품 등록'}</button>
      </div>
    </form>
  )
}
