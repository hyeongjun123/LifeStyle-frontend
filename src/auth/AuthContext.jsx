import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchMe, logout as logoutApi } from '../api/auth.js'

const AuthContext = createContext(null)
const RETURN_KEY = 'formroom.returnTo'

/**
 * 로그인 상태(F-MEM-04)를 앱 전체에 제공한다.
 * 소셜 로그인은 SPA 밖(카카오·구글)으로 나갔다 오므로, 돌아갈 화면을 sessionStorage에 적어 두고
 * 로그인된 상태로 앱이 다시 열리면 그 화면으로 보낸다(화면 순서도: 로그인 후 원래 화면으로 복귀).
 */
export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const [me, setMe] = useState({ loggedIn: false })
  const [status, setStatus] = useState('loading') // loading | ready | offline

  const refresh = useCallback(async () => {
    try {
      setMe(await fetchMe())
      setStatus('ready')
    } catch (error) {
      setMe({ loggedIn: false })
      setStatus(error.code === 'NETWORK_ERROR' || error.status >= 500 ? 'offline' : 'ready')
    }
  }, [])

  useEffect(() => { refresh() }, [refresh])

  useEffect(() => {
    if (!me.loggedIn) return
    const target = sessionStorage.getItem(RETURN_KEY)
    if (target) {
      sessionStorage.removeItem(RETURN_KEY)
      navigate(target, { replace: true })
    }
  }, [me.loggedIn, navigate])

  const value = useMemo(() => ({
    me,
    status,
    isMember: me.loggedIn,
    isAdmin: me.loggedIn && me.role === 'ADMIN',
    refresh,
    rememberReturn: (path) => sessionStorage.setItem(RETURN_KEY, path),
    // 로그인이 끝나면 돌아갈 화면 (없으면 null). 실제 이동은 위 effect가 한다.
    peekReturn: () => sessionStorage.getItem(RETURN_KEY),
    async logout() {
      try { await logoutApi() } catch { /* 세션이 이미 끝났어도 화면은 로그아웃 처리 */ }
      setMe({ loggedIn: false })
      navigate('/')
    },
    // 백엔드 없이 화면을 만들 때만 쓰는 개발용 로그인
    devLogin: import.meta.env.DEV
      ? (role = 'USER', nickname = '샘플 회원') => setMe({ loggedIn: true, memberId: 0, nickname, role })
      : undefined,
  }), [me, status, refresh, navigate])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth는 AuthProvider 안에서만 쓸 수 있습니다.')
  return ctx
}
