import { useEffect } from 'react'
import { closeWishMessage, useWishState } from '../../wish/wishStore.js'

// 찜을 저장하지 못했을 때 화면 아래에 잠깐 보이는 안내. 하트는 여러 화면에 있어서 한곳(Layout)에 둔다
export function WishNotice() {
  const { message } = useWishState()
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(closeWishMessage, 4000)
    return () => clearTimeout(timer)
  }, [message])
  return <div className="wish-notice" role="alert">{message && <p>{message}</p>}</div>
}
