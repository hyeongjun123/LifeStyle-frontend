import { useState } from 'react'

export function ProductGallery({ images, name, badge }) {
  const [current, setCurrent] = useState(0)
  return (
    <div className="pd-gallery">
      <div className="pd-main-image">
        <img src={images[current]} alt={`${name} 사진 ${current + 1}`} />
        {badge && <span className="sold-out">{badge}</span>}
      </div>
      {images.length > 1 && (
        <ul className="pd-thumbs" aria-label="상품 사진 고르기">
          {images.map((src, i) => (
            <li key={src}>
              <button type="button" aria-pressed={current === i} aria-label={`사진 ${i + 1} 보기`} onClick={() => setCurrent(i)}>
                <img src={src} alt="" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
