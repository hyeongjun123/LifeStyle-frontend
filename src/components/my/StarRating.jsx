const ratingWords = ['', '별로예요', '그저 그래요', '괜찮아요', '좋아요', '최고예요']

export function StarRating({ value, onChange, invalid }) {
  return (
    <fieldset className="star-rating" aria-describedby={invalid ? 'rv-rating-error' : undefined}>
      <legend className="form-label">평점 <span className="muted">(필수)</span></legend>
      <div className="stars">
        {[1, 2, 3, 4, 5].map((n) => (
          <label key={n} className={n <= value ? 'on' : ''}>
            <input type="radio" name="rating" value={n} checked={value === n} onChange={() => onChange(n)} className="sr" />
            <span aria-hidden="true">★</span>
            <span className="sr">{n}점 · {ratingWords[n]}</span>
          </label>
        ))}
        <span className="star-word" aria-hidden="true">{value ? `${value}점 · ${ratingWords[value]}` : '별을 눌러 평점을 골라 주세요'}</span>
      </div>
    </fieldset>
  )
}
