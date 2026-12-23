import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../auth/AuthContext.jsx'

// 로그아웃 확인 창 (F-MEM-03). 계정 메뉴와 마이페이지 메뉴가 같이 쓴다. 취소 버튼이나 Esc로 닫는다
export function LogoutDialog({ onClose }) {
  const { logout } = useAuth()
  const ref = useRef(null)
  const [submitting, setSubmitting] = useState(false)
  useEffect(() => { ref.current?.showModal() }, [])

  const handleLogout = async () => {
    setSubmitting(true)
    await logout()
    onClose()
  }

  return (
    <dialog ref={ref} className="ai-dialog logout-dialog" aria-labelledby="logout-title" onClose={onClose}>
      <div className="ai-dialog-body">
        <h2 id="logout-title">로그아웃할까요?</h2>
        <p className="muted">장바구니와 찜은 그대로 남아 있어요.</p>
        <div className="actions">
          <button type="button" className="btn secondary" onClick={() => ref.current.close()}>취소</button>
          <button type="button" className="btn" disabled={submitting} onClick={handleLogout}>{submitting ? '로그아웃하는 중…' : '로그아웃'}</button>
        </div>
      </div>
    </dialog>
  )
}
