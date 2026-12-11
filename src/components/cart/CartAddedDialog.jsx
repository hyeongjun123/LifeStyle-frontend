import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'

// 장바구니에 담은 뒤 뜨는 알림 창 (F-CRT-01). 보던 화면에 남을지 장바구니로 갈지 고른다.
// lines는 담은 상품 [{ name, detail, imageUrl }]. 창 닫기 버튼이나 Esc로 닫는다
export function CartAddedDialog({ lines, onClose }) {
  const ref = useRef(null)
  useEffect(() => { ref.current?.showModal() }, [])

  return (
    <dialog ref={ref} className="ai-dialog" aria-labelledby="cart-added-title" onClose={onClose}>
      <div className="ai-dialog-body">
        <h2 id="cart-added-title">장바구니에 담았어요</h2>
        {lines.map((l) => (
          <div className="ai-dialog-product" key={l.name + l.detail}>
            {l.imageUrl && <img src={l.imageUrl} alt="" />}
            <div><p className="ai-dialog-name">{l.name}</p><p className="muted">{l.detail}</p></div>
          </div>
        ))}
        <div className="actions">
          <button type="button" className="btn secondary" onClick={() => ref.current.close()}>창 닫기</button>
          <Link className="btn" to="/cart">장바구니 가기</Link>
        </div>
      </div>
    </dialog>
  )
}
