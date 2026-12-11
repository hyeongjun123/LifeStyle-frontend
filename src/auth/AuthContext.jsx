import { createContext, startTransition, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { fetchMe, logout as logoutApi } from '../api/authApi.js'
import { onSessionExpired } from '../api/client.js'

const AuthContext = createContext(null)
const RETURN_KEY = 'formroom.returnTo'

/** 로그인 뒤 돌아갈 화면 { path, state }. 없으면 null */
function readReturn() {
  try { return JSON.parse(sessionStorage.getItem(RETURN_KEY)) } catch { return null }
}

/**
 * 로그인 상태(F-MEM-04)를 앱 전체에 제공한다.
 * 소셜 로그인은 SPA 밖(카카오·구글)으로 나갔다 오므로, 돌아갈 화면을 sessionStorage에 적어 두고
 * 로그인된 상태로 앱이 다시 열리면 그 화면으로 보낸다(화면 순서도: 로그인 후 원래 화면으로 복귀).
 */
export function AuthProvider({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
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
    const target = readReturn()
    if (target) {
      sessionStorage.removeItem(RETURN_KEY)
      navigate(target.path, { replace: true, state: target.state })
    }
  }, [me.loggedIn, navigate])

  // 로그인 중에 세션이 끝나면 회원 정보를 비우고 로그인 화면으로 보낸다. 로그인하면 보던 화면으로 돌아온다.
  useEffect(() => {
    if (!me.loggedIn) return
    return onSessionExpired(() => {
      setMe({ loggedIn: false, expired: true })
      navigate('/login', { replace: true, state: { from: location.pathname + location.search, fromState: location.state } })
    })
  }, [me.loggedIn, location, navigate])

  // 로그아웃·탈퇴: 로그인 상태와 화면을 한 번에 바꾼다. 따로 바뀌면 회원 전용 화면이 먼저 로그인 화면으로 보내 버린다
  // (라우터가 화면 이동을 startTransition으로 처리해서 같은 묶음에 넣는다)
  const exit = useCallback((options) => startTransition(() => {
    setMe({ loggedIn: false })
    navigate('/', options)
  }), [navigate])

  const value = useMemo(() => ({
    me,
    status,
    isMember: me.loggedIn,
    isAdmin: me.loggedIn && me.role === 'ADMIN',
    sessionExpired: Boolean(me.expired),
    refresh,
    rememberReturn: (path, state = null) => sessionStorage.setItem(RETURN_KEY, JSON.stringify({ path, state })),
    // 로그인이 끝나면 돌아갈 화면 (없으면 null). 실제 이동은 위 effect가 한다.
    peekReturn: readReturn,
    async logout() {
      try { await logoutApi() } catch { /* 세션이 이미 끝났어도 화면은 로그아웃 처리 */ }
      exit()
    },
    // 회원 정보에서 닉네임을 바꾸면 헤더에도 바로 보여 준다
    updateNickname: (nickname) => setMe((m) => ({ ...m, nickname })),
    // 탈퇴가 끝난 뒤: 서버는 이미 로그아웃했으므로 화면만 비우고 메인에서 안내한다
    leave: (message) => exit({ replace: true, state: { message } }),
    // 백엔드 없이 화면을 만들 때만 쓰는 개발용 로그인
    devLogin: import.meta.env.DEV
      ? (role = 'USER', nickname = '샘플 회원') => setMe({ loggedIn: true, memberId: 0, nickname, role })
      : undefined,
  }), [me, status, refresh, exit])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth는 AuthProvider 안에서만 쓸 수 있습니다.')
  return ctx
}
