// 보고 있는 사진(current)은 부모가 정한다. 색상을 고르면 그 색상 사진으로 바뀐다
export function ProductGallery({ images, current, onSelect, name, badge }) {
  return (
    <div className="pd-gallery">
      <div className="pd-main-image">
        <img src={current} alt={`${name} 사진 ${images.indexOf(current) + 1}`} />
        {badge && <span className="sold-out">{badge}</span>}
      </div>
      {images.length > 1 && (
        <ul className="pd-thumbs" aria-label="상품 사진 고르기">
          {images.map((src, i) => (
            <li key={src}>
              <button type="button" aria-pressed={current === src} aria-label={`사진 ${i + 1} 보기`} onClick={() => onSelect(src)}>
                <img src={src} alt="" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
