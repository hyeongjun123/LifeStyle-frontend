import { useRef, useState } from 'react'
import { MAX_DETAIL_IMAGES } from '../../data/sampleAdmin.js'
import { IMAGE_MAX, IMAGE_TYPES } from '../../utils/imageFile.js'
import { createRowKey } from '../../utils/rowKey.js'

export function ProductImageManager({ images, onChange, onPreview, onRelease, error }) {
  const inputRef = useRef(null)
  const [note, setNote] = useState('')
  const handleAddImages = (e) => {
    const files = [...e.target.files]
    e.target.value = ''
    const ok = files.filter((f) => IMAGE_TYPES.includes(f.type) && f.size <= IMAGE_MAX)
    const room = MAX_DETAIL_IMAGES + 1 - images.length
    setNote(ok.length < files.length ? 'JPG·PNG·WEBP, 10MB 이하 사진만 올렸어요.' : ok.length > room ? `사진은 대표 1장 + 상세 ${MAX_DETAIL_IMAGES}장까지예요.` : '')
    onChange([...images, ...ok.slice(0, room).map((f) => ({ key: createRowKey(), url: onPreview(f), isNew: true }))])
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
      <input ref={inputRef} type="file" className="sr" multiple accept="image/jpeg,image/png,image/webp" onChange={handleAddImages} tabIndex={-1} />
      <p className={error ? 'field-error' : 'field-hint'}>{error || note || `첫 번째 사진이 대표 사진으로 상품 카드에 나와요. 상세 사진은 ${MAX_DETAIL_IMAGES}장까지, 화살표로 순서를 바꿔요.`}</p>
    </div>
  )
}
