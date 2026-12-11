import { useEffect, useRef, useState } from 'react'
import { withdrawMember } from '../../api/memberApi.js'
import { useAuth } from '../../auth/AuthContext.jsx'

// 회원 탈퇴 확인 창 (F-MYP-05). 본인 확인으로 닉네임을 그대로 입력해야 탈퇴할 수 있다.
// 자체 비밀번호가 없는 소셜 로그인이라 비밀번호 대신 닉네임을 쓴다
export function WithdrawDialog({ nickname, sample, onClose }) {
  const { leave } = useAuth()
  const ref = useRef(null)
  const [typed, setTyped] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const sending = useRef(false) // 화면이 다시 그려지기 전에 또 눌러도 한 번만 보낸다
  useEffect(() => { ref.current?.showModal() }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (sending.current) return
    if (typed.trim() !== nickname) { setError('닉네임이 달라요. 위에 적힌 닉네임을 그대로 입력해 주세요.'); return }
    setError('')
    sending.current = true
    setSubmitting(true)
    try {
      if (!sample) await withdrawMember()
      leave('탈퇴했어요. 그동안 이용해 주셔서 고마워요.')
    } catch (err) {
      setError(err.status === 0 || err.status >= 500
        ? '탈퇴 결과를 확인하지 못했어요. 잠시 후 화면을 새로고침해서 확인해 주세요.'
        : err.errors?.[0]?.message ?? err.message)
      sending.current = false
      setSubmitting(false)
    }
  }

  return (
    <dialog ref={ref} className="ai-dialog" aria-labelledby="withdraw-title" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate>
        <h2 id="withdraw-title">정말 탈퇴할까요?</h2>
        <ul className="withdraw-list">
          <li>회원 정보, 배송지, 찜, 장바구니가 모두 지워지고 되돌릴 수 없어요.</li>
          <li>같은 계정으로 다시 가입해도 지난 주문과 리뷰는 이어지지 않아요.</li>
          <li>주문 기록과 리뷰는 누구인지 알 수 없게 바꿔서 남겨요.</li>
        </ul>
        <div className={`form-field${error ? ' has-error' : ''}`}>
          <label htmlFor="withdraw-nickname">확인을 위해 닉네임 <strong>{nickname}</strong>을(를) 입력해 주세요</label>
          <input id="withdraw-nickname" value={typed} autoComplete="off" onChange={(e) => { setTyped(e.target.value); setError('') }}
            aria-invalid={Boolean(error)} aria-describedby={error ? 'withdraw-error' : undefined} />
          {error && <p id="withdraw-error" className="field-error" role="alert">{error}</p>}
        </div>
        <div className="actions">
          <button type="button" className="btn secondary" onClick={() => ref.current.close()}>취소</button>
          <button type="submit" className="btn" disabled={submitting}>{submitting ? '탈퇴하는 중…' : '탈퇴하기'}</button>
        </div>
      </form>
    </dialog>
  )
}
