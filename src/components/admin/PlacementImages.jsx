import { useRef } from 'react'
import { isAllowedImage } from '../../utils/imageFile.js'
import { createRowKey } from '../../utils/rowKey.js'

// 가구 배치용 사진 (옵션당 1장, F-FUR-03). 사진이 있는 옵션만 가구 배치에 나온다.
// 크기만 다른 옵션은 첫 옵션 사진을 같이 쓸 수 있다 (저장할 때 같은 파일을 옵션마다 올린다)
// image: { key, url, file? (새로 고름), imageId? (이미 저장됨) }
export function PlacementImages({ options, onChange, onPreview, onRelease }) {
  const fileRef = useRef(null)
  const target = useRef(0)
  const first = options[0]?.placementImage

  const pick = (i) => { target.current = i; fileRef.current.click() }
  // 미리보기 주소는 같이 쓰는 옵션이 없을 때만 해제한다
  const replace = (i, image) => {
    const old = options[i].placementImage
    if (old && !options.some((o, j) => j !== i && o.placementImage?.url === old.url)) onRelease(old)
    onChange(i, image)
  }
  const handleFile = (e) => {
    const f = e.target.files[0]
    e.target.value = '' // 같은 파일을 다시 골라도 반응하게
    if (f && isAllowedImage(f)) replace(target.current, { key: createRowKey(), url: onPreview(f), file: f })
  }
  // 첫 옵션 사진 같이 쓰기: 저장된 사진이면 주소만 가져가서 저장할 때 다시 올린다
  const shareFirst = (i) => replace(i, { key: createRowKey(), url: first.url, file: first.file })

  return (
    <div className="admin-fitting admin-placement">
      <h3>가구 배치용 사진 <span className="muted">· 옵션당 1장, 배경이 깔끔한 가구 단독 사진</span></h3>
      <ul className="admin-placement-list">
        {options.map((o, i) => {
          const img = o.placementImage
          const sameAsFirst = i > 0 && img && first && img.url === first.url
          return (
            <li key={o.key} className="admin-fitting-row">
              {img ? <img src={img.url} alt={`${o.name || `옵션 ${i + 1}`} 배치용 사진`} /> : <span className="admin-noimg">없음</span>}
              <div>
                <p className="admin-placement-name">{o.name.trim() || `옵션 ${i + 1}`}</p>
                <p className="field-hint">{img ? (sameAsFirst ? '첫 옵션과 같은 사진이에요. 가구 배치에 나와요.' : '이 사진이 있어 가구 배치에 나와요.') : '사진을 올리면 이 옵션을 가구 배치에 보여 줘요.'}</p>
                <div className="admin-placement-actions">
                  <button type="button" className="btn secondary" onClick={() => pick(i)} aria-label={`${o.name.trim() || `옵션 ${i + 1}`} 배치용 사진 ${img ? '바꾸기' : '올리기'}`}>{img ? '바꾸기' : '올리기'}</button>
                  {i > 0 && first && !sameAsFirst && <button type="button" className="link" onClick={() => shareFirst(i)}>첫 옵션 사진 같이 쓰기</button>}
                  {img && <button type="button" className="link admin-danger" onClick={() => replace(i, null)}>삭제(배치 끄기)</button>}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
      <p className="field-hint">크기만 다른 옵션은 같은 사진을 써도 돼요. 배치 화면이 옵션의 가로·깊이·높이에 맞춰 크기를 바꿔요.</p>
      <input ref={fileRef} type="file" className="sr" tabIndex={-1} accept="image/jpeg,image/png,image/webp" onChange={handleFile} />
    </div>
  )
}
