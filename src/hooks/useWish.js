import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext.jsx'
import { toggleWish, useWishState, wishId } from '../wish/wishStore.js'

/** 하트 버튼이 쓰는 값. 비회원이 누르면 로그인 화면으로 보내고, 로그인하면 보던 화면으로 돌아온다 */
export function useWish() {
  const { isMember } = useAuth()
  const { ids } = useWishState()
  const navigate = useNavigate()
  const { pathname, search, state } = useLocation()
  return {
    isWished: (product) => isMember && ids.has(wishId(product)),
    toggleWish: (product) => {
      if (isMember) return toggleWish(product)
      navigate('/login', { state: { from: pathname + search, fromState: state } })
      return Promise.resolve(false)
    },
  }
}
